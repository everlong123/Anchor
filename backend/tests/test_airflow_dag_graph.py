"""Exercise the DAG definition offline, substituting only Airflow/Docker constructors."""
import runpy
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest

DAG = Path(__file__).resolve().parents[2] / "orchestration" / "dags" / "lakehouse_daily.py"


def test_launcher_requires_current_dag_imports_but_respects_pause(monkeypatch, capsys):
    daily = SimpleNamespace(is_active=True, is_paused=True, has_import_errors=False)
    db = SimpleNamespace(get_current=lambda name: daily)
    bag = SimpleNamespace(dags={"lakehouse_daily": object()}, import_errors={})
    monkeypatch.setitem(sys.modules, "airflow.models", SimpleNamespace(
        DagBag=lambda **kwargs: bag, DagModel=db,
    ))
    check = runpy.run_path(str(DAG.parents[1] / "check_dags.py"))["main"]
    assert check() == 0
    assert "paused" in capsys.readouterr().out
    daily.is_active = False
    assert check() == 1
    daily.is_active = True
    bag.import_errors["/opt/airflow/dags/lakehouse_daily.py"] = "Traceback\nTypeError: labels"
    assert check() == 2
    assert "lakehouse_daily.py: TypeError: labels" in capsys.readouterr().out
    bag.import_errors.clear()
    bag.dags.clear()
    assert check() == 2


# Bài kiểm thử yêu cầu tasks['walk_forward']['trigger_rule'] bằng 'all_success'.
@pytest.mark.parametrize("supports_labels", [False, True])
def test_dag_file_orders_batch_jobs(monkeypatch, supports_labels):
    dag = MagicMock()
    tasks = {}
    edges = set()

    # class tạo kiểu đối tượng Task với các thuộc tính và thao tác được khai báo bên dưới.
    class Task:
        # Khi tạo đối tượng, __init__ gắn các giá trị ban đầu vào self.id.
        def __init__(self, **kwargs):
            if not supports_labels and "labels" in kwargs:
                raise TypeError("Docker provider 3.14.1 rejects labels")
            self.id = kwargs["task_id"]
            tasks[self.id] = kwargs

        # Biến other giữ kết quả được chuyển về nơi gọi.
        def __rshift__(self, other):
            edges.add((self.id, other.id))
            return other

    class LabeledTask(Task):
        def __init__(self, *, labels=None, **kwargs):
            super().__init__(labels=labels, **kwargs)

    monkeypatch.setitem(sys.modules, "airflow", SimpleNamespace(DAG=dag))
    monkeypatch.setitem(sys.modules, "airflow.providers.docker.operators.docker",
                        SimpleNamespace(DockerOperator=LabeledTask if supports_labels else Task))
    monkeypatch.setitem(sys.modules, "docker.types", SimpleNamespace(Mount=dict))
    monkeypatch.setenv("AUTO_PREDICT_ENABLED", "true")
    monkeypatch.delenv("MINIO_HOST_IP", raising=False)
    monkeypatch.setenv("HOST_MODELS_DIR", "/project/backend/data/models")
    monkeypatch.setenv("HOST_LOGS_DIR", "/project/backend/logs")
    runpy.run_path(str(DAG))
    # Trong biểu thức tạo schedules, call lần lượt nhận từng phần tử của dag.call_args_list.
    schedules = {call.kwargs["dag_id"]: call.kwargs for call in dag.call_args_list}
    assert schedules["lakehouse_daily"]["schedule"] == "30 8,21 * * *"
    assert schedules["lakehouse_global_retrain"]["schedule"] == "0 2 * * 6#1"
    assert schedules["anchor_agent_quality"]["schedule"] == "15 19 * * *"
    quality = tasks["evaluate_agent"]
    assert quality["entrypoint"] == "python"
    assert quality["command"] == ["-m", "scripts.agent_quality"]
    assert quality["environment"]["LLM_PROVIDER"] == "local"
    assert quality["environment"]["DATABASE_URL"] == "" and quality["private_environment"]["MYSQL_HOST"] == "mysql"
    assert not quality["environment"]["GEMINI_API_KEY"] and not quality["do_xcom_push"]
    assert all(mount["read_only"] for mount in quality["mounts"])
    assert {m["target"] for m in quality["mounts"]} == {"/app/app", "/app/scripts", "/app/tests/fixtures"}
    assert all(config["max_active_runs"] == 1 for config in schedules.values())
    ownership = {"stock-lakehouse.project": "stock-lakehouse-ai", "stock-lakehouse.role": "batch"}
    assert all(task.get("labels") == (ownership if supports_labels else None) for task in tasks.values())
    groups = {f"ingest_{g}" for g in ("vn", "us", "international", "crypto")}
    chain = ["silver", "reconcile", "freeze", "gold", "quality_gate", "commit_snapshot"]
    consumers = {"universe_forecast", "global_forecast", "settle", "serving", "walk_forward"}
    assert all(tasks["universe_forecast"]["priority_weight"] > tasks[name]["priority_weight"]
               for name in consumers - {"universe_forecast"})
    assert edges == ({("initialize", g) for g in groups} | {(g, "silver") for g in groups}
                     | set(zip(chain, chain[1:])) | {("commit_snapshot", t) for t in consumers})
    for name in consumers:
        assert tasks[name]["environment"]["ANCHOR_PIN_RUN"] == "{{ run_id }}"
        assert tasks[name]["trigger_rule"] == "all_success"
    assert tasks["global_forecast"]["command"][-1] == "global-forecast"
    assert tasks["train_and_activate"]["command"][-1] == "global-retrain"
    assert tasks["initialize"]["environment"]["AUTO_PREDICT_ENABLED"] == "false"
    assert tasks["quality_gate"]["environment"]["BATCH_RUN_ID"] == "{{ run_id }}"
    assert "--no-train" in tasks["universe_forecast"]["command"]
    assert tasks["universe_forecast"]["trigger_rule"] == "all_success"
    assert tasks["quality_gate"]["trigger_rule"] == "all_success"
    assert tasks["walk_forward"]["trigger_rule"] == "all_success"
    assert tasks["initialize"]["extra_hosts"] == {"minio": "host-gateway"}
    models = [m for m in tasks["initialize"]["mounts"] if m["target"] == "/app/data/models"]
    assert models == [{"source": "/project/backend/data/models", "target": "/app/data/models", "type": "bind"}]

    # Both replay DAGs reuse the same task IDs. Keep their definitions separate
    # so a correct full run cannot hide a broken sample or vice versa.
    replay_graphs = {}

    def capture_graph(**kwargs):
        nonlocal tasks, edges
        tasks, edges = {}, set()
        replay_graphs[kwargs["dag_id"]] = (tasks, edges)
        assert kwargs["schedule"] is None
        return MagicMock()

    dag.side_effect = capture_graph
    runpy.run_path(str(DAG.with_name("lakehouse_replay.py")))
    assert set(replay_graphs) == {"lakehouse_replay_sample", "lakehouse_replay_966"}
    for dag_id, (definitions, dependencies) in replay_graphs.items():
        assert dependencies == ({("initialize", g) for g in groups} | {(g, "silver") for g in groups}
                                | set(zip(chain, chain[1:])) | {("commit_snapshot", "serving")})
        extra = ["--sample"] if dag_id == "lakehouse_replay_sample" else []
        for name, task in definitions.items():
            assert task.get("labels") == (ownership if supports_labels else None)
            assert task["entrypoint"] == "python"
            assert task["command"] == ["-m", "scripts.rehearse_daily", "--stage", name, *extra]
            assert task["environment"]["REPLAY_RUN_ID"] == "{{ run_id }}"
            assert task["environment"]["STORAGE_BACKEND"] == "local"
            assert task["extra_hosts"] == {"minio": "host-gateway"}
            assert [m["target"] for m in task["mounts"] if not m.get("read_only")] == ["/app/logs", "/app/data"]
            assert task["mounts"][-1]["source"] == "stock_lakehouse_replay_data"

"""Offline lifecycle regression tests: no real processes, Docker or WSL are stopped."""
import importlib.util
import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location("stop_project_containers", ROOT / "scripts/stop-project-containers.py")
CONTAINERS = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CONTAINERS)


def container(identifier, command, *, labels=None, network="project_net", source="/project/backend/logs"):
    return {
        "Id": identifier,
        "Config": {"Labels": labels or {}, "Entrypoint": ["python"], "Cmd": command},
        "NetworkSettings": {"Networks": {network: {}}},
        "Mounts": [{"Source": source}],
    }


def test_batches_require_explicit_ownership_or_legacy_command_network_and_mount(monkeypatch):
    fixtures = [
        container("labeled", [], labels={"stock-lakehouse.project": "project", "stock-lakehouse.role": "batch"}),
        container("old-stage", ["scripts/run_scheduled_job.py", "stage"]),
        container("old-replay", ["-m", "scripts.rehearse_daily"]),
        container("old-quality", ["-m", "scripts.agent_quality"]),
        container("other-network", ["scripts/run_scheduled_job.py"], network="other"),
        container("other-mount", ["scripts/run_scheduled_job.py"], source="/other/backend/logs"),
        container("other-command", ["-m", "uvicorn"]),
        container("compose", ["scripts/run_scheduled_job.py"], labels={"com.docker.compose.project": "project"}),
        container("other-label", [], labels={"stock-lakehouse.project": "other", "stock-lakehouse.role": "batch"}),
    ]

    def docker(*args):
        if args[0] == "ps":
            assert args == ("ps", "-q", "--no-trunc")  # Exited jobs retain their logs.
            return " ".join(item["Id"] for item in fixtures)
        return json.dumps(fixtures)

    monkeypatch.setattr(CONTAINERS, "docker", docker)
    assert CONTAINERS.batches("project", {"project_net"}, "/project/backend") == [
        "labeled", "old-stage", "old-replay", "old-quality"]


def test_container_shutdown_quiesces_schedulers_before_removing_jobs(monkeypatch):
    calls = []

    def docker(*args):
        calls.append(args)
        if args[-3:] == ("config", "--format", "json"):
            return json.dumps({"name": "project", "networks": {"app": {"name": "project_net"}}})
        if args == ("ps", "-aq", "--no-trunc"):
            return "batch-id"
        return ""

    def batches(*args):
        calls.append(("enumerate-jobs",))
        return ["batch-id"]

    monkeypatch.setattr(CONTAINERS, "docker", docker)
    monkeypatch.setattr(CONTAINERS, "batches", batches)
    CONTAINERS.main()
    quiesce = next(i for i, call in enumerate(calls) if call[-2:] == ("airflow", "scheduler"))
    enumerate_jobs = calls.index(("enumerate-jobs",))
    stop_job = calls.index(("stop", "--time", "15", "batch-id"))
    remove_job = calls.index(("rm", "batch-id"))
    stop_all = next(i for i, call in enumerate(calls) if call[-3:] == ("stop", "--timeout", "20"))
    assert quiesce < enumerate_jobs < stop_job < remove_job < stop_all
    assert all("-v" not in call and "--volumes" not in call for call in calls)
    assert all("--profile" not in call or "*" in call for call in calls)


@pytest.mark.parametrize("vanished,error", [(True, False), (False, True)])
def test_batch_exit_races_or_errors_do_not_skip_dependency_stop(monkeypatch, vanished, error):
    calls = []

    def docker(*args):
        calls.append(args)
        if args[-3:] == ("config", "--format", "json"):
            return json.dumps({"name": "project", "networks": {"app": {"name": "project_net"}}})
        if error and args == ("stop", "--time", "15", "batch-id"):
            raise subprocess.CalledProcessError(1, args, stderr="batch stop failed")
        if args == ("ps", "-aq", "--no-trunc"):
            return "" if vanished else "batch-id"
        return ""

    monkeypatch.setattr(CONTAINERS, "docker", docker)
    monkeypatch.setattr(CONTAINERS, "batches", lambda *args: ["batch-id"])
    if error:
        with pytest.raises(subprocess.CalledProcessError):
            CONTAINERS.main()
    else:
        CONTAINERS.main()
    assert any(call[-3:] == ("stop", "--timeout", "20") for call in calls)
    if vanished:
        assert ("rm", "batch-id") not in calls


POWERSHELL = shutil.which("powershell.exe")


def run_powershell(script):
    if not POWERSHELL:
        pytest.skip("Windows PowerShell required")
    result = subprocess.run([POWERSHELL, "-NoProfile", "-NonInteractive", "-Command", script],
                            cwd=ROOT, text=True, capture_output=True, timeout=30)
    assert result.returncode == 0, result.stdout + result.stderr
    return result.stdout


def test_powershell_files_parse():
    assert "PASS" in run_powershell(r'''
$ErrorActionPreference = 'Stop'
foreach ($path in @('start-all.ps1','stop-all.ps1','scripts/dev-stack.ps1','scripts/wsl-command.ps1')) {
    $tokens = $null; $errors = $null
    [void][Management.Automation.Language.Parser]::ParseFile((Join-Path $PWD $path), [ref]$tokens, [ref]$errors)
    if ($errors) { throw ($errors -join '; ') }
}
'PASS'
''')


def test_warm_start_preserves_airflow_and_does_not_recover_by_killing_wsl(tmp_path):
    monitor = tmp_path / "logs" / "monitor"
    monitor.mkdir(parents=True)
    (monitor / "airflow.json").write_text('{"state":"running","run_id":"current"}')
    output = run_powershell("$backend = '" + str(tmp_path).replace("'", "''") + "'\n" + r'''
$ErrorActionPreference = 'Stop'
$tokens = $null; $errors = $null
$ast = [Management.Automation.Language.Parser]::ParseFile((Join-Path $PWD 'start-all.ps1'), [ref]$tokens, [ref]$errors)
$start = $ast.Find({param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Start-ComposeInfra'}, $false)
. ([scriptblock]::Create($start.Extent.Text))
$root = $backend
$startedInfra = $false
function Invoke-ProjectWsl {
    param($Command)
    if ($Command -eq 'true') { return @{ Ok=(-not $timeout); TimedOut=$timeout } }
    $script:compose = $Command
    return @{ Ok=$true; Output=@('172.20.1.5') }
}
function Invoke-WebRequest { @{StatusCode=200} }
$timeout = $true
try { Start-ComposeInfra; throw 'Expected WSL timeout' } catch {
    if ($_ -notmatch 'WSL is not responding') { throw }
}
$timeout = $false
$RebuildBatch = $true
try { Start-ComposeInfra; throw 'Expected rebuild rejection' } catch {
    if ($_ -notmatch 'current is active') { throw }
}
if ($compose) { throw 'Attempted Compose changes before a safe start' }
$RebuildBatch = $false
if ((Start-ComposeInfra) -ne '172.20.1.5') { throw 'Missing WSL address' }
if ($compose -notmatch 'up -d --no-recreate airflow airflow-status') { throw 'Active scheduler can be replaced' }
'PASS'
''')
    assert "PASS" in output


def test_native_process_selection_includes_workers_but_not_other_projects():
    output = run_powershell(r'''
$ErrorActionPreference = 'Stop'
. ./scripts/dev-stack.ps1
$fixtures = @(
    @{ ProcessId=100; ParentProcessId=1; CreationDate=10; Name='python.exe'; ExecutablePath='D:\repo\backend\.venv\Scripts\python.exe'; CommandLine='python -m uvicorn app.main:app' },
    @{ ProcessId=101; ParentProcessId=100; CreationDate=11; Name='python.exe'; ExecutablePath='C:\Python\python.exe'; CommandLine='python -c multiprocessing.spawn' },
    @{ ProcessId=208; ParentProcessId=100; CreationDate=9; Name='python.exe'; CommandLine='python other.py' },
    @{ ProcessId=102; ParentProcessId=1; Name='python.exe'; ExecutablePath='C:\Python\python.exe'; CommandLine='python D:/repo/backend/scripts/count_layer_objects.py' },
    @{ ProcessId=103; ParentProcessId=1; Name='node.exe'; ExecutablePath='node.exe'; CommandLine='node D:/repo/frontend/node_modules/vite/bin/vite.js' },
    @{ ProcessId=104; ParentProcessId=103; Name='esbuild.exe'; CommandLine='esbuild --service' },
    @{ ProcessId=105; ParentProcessId=1; Name='powershell.exe'; CommandLine='powershell -Command Set-Location D:/repo/frontend; & npm.cmd run dev -- --port 5174' },
    @{ ProcessId=106; ParentProcessId=105; Name='node.exe'; CommandLine='node npm-cli.js run dev -- --port 5174' },
    @{ ProcessId=107; ParentProcessId=1; Name='powershell.exe'; CommandLine='powershell -Command Set-Location D:/repo/backend; & .venv/Scripts/python.exe -m uvicorn app.main:app --port 8001' },
    @{ ProcessId=108; ParentProcessId=107; Name='python.exe'; CommandLine='python -m uvicorn app.main:app --port 8001' },
    @{ ProcessId=$PID; ParentProcessId=1; Name='powershell.exe'; CommandLine='powershell -Command Set-Location D:/repo/backend; python -m uvicorn app.main:app' },
    @{ ProcessId=109; ParentProcessId=$PID; Name='conhost.exe'; CommandLine='conhost' },
    @{ ProcessId=200; ParentProcessId=1; Name='python.exe'; ExecutablePath='C:\Python\python.exe'; CommandLine='python D:/repo-other/backend/task.py' },
    @{ ProcessId=201; ParentProcessId=1; Name='node.exe'; CommandLine='node D:/repo-other/frontend/node_modules/vite.js' },
    @{ ProcessId=202; ParentProcessId=1; Name='Code.exe'; CommandLine='Code D:/repo/backend/app/main.py' },
    @{ ProcessId=203; ParentProcessId=1; Name='powershell.exe'; CommandLine='powershell -Command Set-Location D:/repo-other/frontend; npm.cmd run dev' },
    @{ ProcessId=204; ParentProcessId=1; Name='python.exe'; ExecutablePath='D:\repo\backend\.venv\Scripts\python.exe'; CommandLine='python -m pytest tests' },
    @{ ProcessId=205; ParentProcessId=1; Name='python.exe'; CommandLine='python D:/repo/backend/scripts/export.py' },
    @{ ProcessId=206; ParentProcessId=1; Name='node.exe'; CommandLine='node "D:/repo/frontend/node_modules/vite/bin/vite.js" build' },
    @{ ProcessId=207; ParentProcessId=1; Name='node.exe'; CommandLine='node D:/repo/frontend/node_modules/typescript/bin/tsc' },
    @{ ProcessId=300; ParentProcessId=1; Name='wscript.exe'; CommandLine='wscript D:/repo/backend/scripts/wsl_keepalive.vbs' },
    @{ ProcessId=301; ParentProcessId=300; Name='wsl.exe'; CommandLine='wsl -d Ubuntu-24.04' },
    @{ ProcessId=302; ParentProcessId=301; Name='wslhost.exe'; CommandLine='wslhost' }
) | ForEach-Object { [pscustomobject]$_ }
function Get-CimInstance { $fixtures }
$dev = @(Get-ProjectDevProcesses -Root 'D:\repo' | Select-Object -ExpandProperty ProcessId | Sort-Object)
$keep = @(Get-ProjectDevProcesses -Root 'D:\repo' -KeepaliveOnly | Select-Object -ExpandProperty ProcessId | Sort-Object)
if (($dev -join ',') -ne '100,101,102,103,104,105,106,107,108') { throw "Bad dev targets: $dev" }
if (($keep -join ',') -ne '300,301') { throw "Bad keepalive targets: $keep" }
'PASS'
''')
    assert "PASS" in output


def test_mutex_is_reentrant_for_launcher_cleanup():
    assert "PASS" in run_powershell(r'''
$ErrorActionPreference = 'Stop'
. ./scripts/dev-stack.ps1
$outer = Enter-ProjectStackLock
if (-not $outer) { throw 'Test requires an idle lifecycle lock.' }
try {
    $inner = Enter-ProjectStackLock -Wait
    if (-not $inner) { throw 'Nested stop cannot acquire launcher lock.' }
    $inner.ReleaseMutex(); $inner.Dispose()
} finally { $outer.ReleaseMutex(); $outer.Dispose() }
'PASS'
''')


@pytest.mark.parametrize("modes", [("-DevOnly", "-Wsl"), ("-All", "-DockerOnly")])
def test_conflicting_stop_modes_fail_before_services_are_touched(modes):
    if not POWERSHELL:
        pytest.skip("Windows PowerShell required")
    result = subprocess.run([POWERSHELL, "-NoProfile", "-NonInteractive", "-File", "stop-all.ps1", *modes],
                            cwd=ROOT, text=True, capture_output=True, timeout=30)
    assert result.returncode == 1
    assert "Choose only one" in result.stdout
    assert "Stopping" not in result.stdout


def test_early_exit_reports_only_current_errors(tmp_path):
    log = tmp_path / "web.log"
    log.write_text("stale error\nVite startup error\n", encoding="utf-8", newline="")
    output = run_powershell("$log = '" + str(log).replace("'", "''") + "'\n" + r'''
$ErrorActionPreference = 'Stop'
. ./scripts/dev-stack.ps1
$api = [pscustomobject]@{ Name='Backend'; Process=@{ HasExited=$false } }
$web = [pscustomobject]@{ Name='Frontend'; LogPath=$log; LogOffset=12; Process=@{ HasExited=$true; ExitCode=7 } }
Assert-ProjectServicesRunning -Services @($api)
try { Assert-ProjectServicesRunning -Services @($api, $web) } catch { $_.Exception.Message }
''')
    assert "Frontend exited during startup (exit 7)" in output
    assert "Vite startup error" in output
    assert "stale error" not in output


def test_native_shutdown_reports_survivors_without_calling_real_stop():
    assert "PASS" in run_powershell(r'''
$ErrorActionPreference = 'Stop'
. ./scripts/dev-stack.ps1
$fixture = [pscustomobject]@{ ProcessId=123; Name='python.exe'; CreationDate='same' }
function Get-ProjectDevProcesses { $fixture }
function Get-CimInstance { $fixture }
function Stop-Process { }
function Start-Sleep { }
$caught = $false
try { Stop-ProjectDevProcesses -Root 'D:\repo' } catch {
    if ($_ -notmatch 'still running: 123') { throw }
    $caught = $true
}
if (-not $caught) { throw 'Survivor was incorrectly reported stopped.' }
'PASS'
''')

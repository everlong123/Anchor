"""Stop Compose and standalone Airflow jobs without deleting any data volumes."""
import json
import subprocess
from pathlib import Path


def docker(*args):
    result = subprocess.run(["docker", *args], text=True, capture_output=True, check=True)
    if result.stderr.strip():
        print(result.stderr.strip(), flush=True)
    return result.stdout.strip()


def batches(project, networks, backend):
    # Leave historical, already-exited jobs and their logs alone.
    ids = docker("ps", "-q", "--no-trunc").split()
    if not ids:
        return []
    owned = []
    for container in json.loads(docker("inspect", *ids)):
        config = container["Config"]
        labels = config.get("Labels") or {}
        if labels.get("com.docker.compose.project"):
            continue
        labeled = labels.get("stock-lakehouse.project") == project and labels.get("stock-lakehouse.role") == "batch"
        # Compatibility with jobs created before ownership labels were added.
        command = " ".join([*(config.get("Entrypoint") or []), *(config.get("Cmd") or [])])
        job = any(name in command for name in (
            "scripts/run_scheduled_job.py", "scripts.rehearse_daily", "scripts.agent_quality"))
        attached = set(container["NetworkSettings"].get("Networks") or {}) & networks
        mounted = any(str(mount.get("Source", "")).startswith(backend + "/")
                      for mount in container.get("Mounts", []))
        legacy = job and attached and mounted
        if labeled or legacy:
            owned.append(container["Id"])
    return owned


def main():
    root = Path(__file__).resolve().parents[1]
    compose = ["compose", "--project-directory", str(root), "--profile", "*"]
    config = json.loads(docker(*compose, "config", "--format", "json"))
    project = config["name"]
    networks = {network["name"] for network in config.get("networks", {}).values() if "name" in network}
    backend = str(root / "backend")
    # Quiesce schedulers before enumerating jobs: they must not create another job.
    docker(*compose, "stop", "--timeout", "20", "airflow", "scheduler")
    jobs = batches(project, networks, backend)
    job_error = None
    if jobs:
        print(f"Stopping {len(jobs)} standalone Airflow job(s)...", flush=True)
        try:
            docker("stop", "--time", "15", *jobs)
            # A job may auto-remove itself as it exits; re-enumerate before rm.
            existing = set(docker("ps", "-aq", "--no-trunc").split())
            removable = [job for job in jobs if job in existing]
            if removable:
                docker("rm", *removable)  # No -v: data volumes are preserved.
        except subprocess.CalledProcessError as error:
            job_error = error
            print(f"Batch cleanup error: {error.stderr}", flush=True)
    # Still flush MySQL/MinIO even when a batch cleanup command fails.
    docker(*compose, "stop", "--timeout", "20")
    remaining = docker(*compose, "ps", "--status", "running", "--quiet").split()
    running = set(docker("ps", "-q", "--no-trunc").split())
    remaining += [job for job in batches(project, networks, backend) if job in running]
    if remaining:
        raise RuntimeError(f"Project containers still running: {remaining}")
    if job_error:
        raise job_error
    print("All project containers stopped; data preserved.", flush=True)


if __name__ == "__main__":
    main()

"""Validate the mounted DAG files inside the project's Airflow container."""

from pathlib import Path

from airflow.models import DagBag, DagModel


def main():
    # A healthy scheduler can still serve stale metadata from an earlier boot.
    bag = DagBag(include_examples=False)
    if bag.import_errors:
        for path, error in bag.import_errors.items():
            print(f"{Path(path).name}: {error.strip().splitlines()[-1]}")
        return 2
    if "lakehouse_daily" not in bag.dags:
        print("lakehouse_daily is missing from the mounted DAG files.")
        return 2

    daily = DagModel.get_current("lakehouse_daily")
    if not daily or not daily.is_active or daily.has_import_errors:
        print("Waiting for the scheduler to register lakehouse_daily.")
        return 1
    if daily.is_paused:
        print("lakehouse_daily paused")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

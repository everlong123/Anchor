"""Logical types survive changes in Parquet timestamp precision."""

import json
from hashlib import sha256

import pandas as pd

from app.core.exceptions import DataValidationError

VERSION = "1.0.0"
# ``volume`` and ``obv`` are counts, but their physical Parquet dtype depends
# on the provider.  Yahoo and Spark commonly materialize them as ``float64``
# while older Gold manifests stored integral values as ``int64``.  The logical
# contract is unchanged when only this representation changes.
NUMERIC_REPRESENTATION_FIELDS = frozenset({"volume", "obv"})
LINEAGE = {
    "ema_12": ["silver.close"],
    "ema_26": ["silver.close"],
    "rsi_14": ["silver.close"],
    "macd": ["ema_12", "ema_26"],
    "macd_signal": ["macd"],
    "macd_hist": ["macd", "macd_signal"],
    "index_close": [
        "benchmark.timestamp",
        "benchmark.available_at",
        "benchmark.close",
        "silver.timestamp",
        "silver.available_at",
    ],
    "market_return": ["index_close", "benchmark.close"],
    "excess_return": ["return", "market_return"],
    "target_close_next": ["silver.close[t+1]"],
    "target_return_next": ["silver.close[t+1]", "silver.close[t]"],
    "target_direction_next": ["target_return_next"],
}


def _compatible_field_type(name, before, after):
    """Return whether a field's type change preserves its logical meaning."""
    if before == after:
        return True
    if name not in NUMERIC_REPRESENTATION_FIELDS:
        return False
    try:
        return all(pd.api.types.is_numeric_dtype(pd.api.types.pandas_dtype(value))
                   for value in (before, after))
    except (TypeError, ValueError):
        return False


def describe(frame):
    if not frame.columns.is_unique:
        raise DataValidationError("Duplicate Gold column")
    fields = {
        name: "timestamp_utc"
        if isinstance(dtype, pd.DatetimeTZDtype) and str(dtype.tz) == "UTC"
        else str(dtype)
        for name, dtype in frame.dtypes.items()
    }
    payload = {"version": VERSION, "fields": fields}
    fingerprint = sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()
    return {**payload, "sha256": fingerprint}


def evolution(before, after):
    if before["version"].split(".")[0] != after["version"].split(".")[0]:
        return "breaking"
    old_fields = before["fields"]
    new_fields = after["fields"]
    if set(old_fields) - set(new_fields):
        return "breaking"
    if any(
        not _compatible_field_type(name, old_fields[name], new_fields[name])
        for name in set(old_fields) & set(new_fields)
    ):
        return "breaking"
    return "additive" if set(old_fields) != set(new_fields) else "compatible"


def verify(frame, schema):
    actual = describe(frame)
    if schema == actual:
        return
    # Pandas 3 writes inferred text as "str"; Pandas 2 reads the same
    # Parquet values as object. Keep the stored fingerprint authoritative.
    payload = {"version": schema.get("version"), "fields": schema.get("fields")}
    fingerprint = sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()
    if schema.get("sha256") != fingerprint or schema.get("version") != actual["version"]:
        raise DataValidationError("Gold schema or version mismatch")
    expected = schema.get("fields") or {}
    if expected.keys() != actual["fields"].keys():
        raise DataValidationError("Gold schema or version mismatch")
    text_types = {"str", "string", "object"}
    for name, dtype in actual["fields"].items():
        if expected[name] == dtype:
            continue
        values = frame[name].dropna()
        if not (expected[name] in text_types and dtype in text_types
                and not values.empty and values.map(lambda value: isinstance(value, str)).all()):
            raise DataValidationError("Gold schema or version mismatch")

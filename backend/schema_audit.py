"""Read-only comparison of SQLAlchemy metadata with a live database schema.

This module never creates, alters, or drops database objects. It is intended for
an administrator-triggered diagnostic endpoint and deterministic SQLite tests.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import sqlalchemy


def _type_sql(value: Any, dialect: Any) -> str:
    try:
        return str(value.compile(dialect=dialect)).strip().lower()
    except Exception:
        return type(value).__name__.lower()


def audit_schema(engine: sqlalchemy.Engine, metadata: sqlalchemy.MetaData) -> dict:
    """Compare expected tables/columns/types/nullability/PKs without reading row data."""
    inspector = sqlalchemy.inspect(engine)
    actual_tables = set(inspector.get_table_names())
    expected_tables = {table.name for table in metadata.tables.values()}
    missing_tables = sorted(expected_tables - actual_tables)
    extra_tables = sorted(actual_tables - expected_tables)

    missing_columns: list[dict[str, str]] = []
    type_mismatches: list[dict[str, str]] = []
    nullability_mismatches: list[dict[str, Any]] = []
    primary_key_mismatches: list[dict[str, Any]] = []
    checked_tables = 0

    for table in metadata.sorted_tables:
        if table.name not in actual_tables:
            continue
        checked_tables += 1
        actual_columns = {column["name"]: column for column in inspector.get_columns(table.name)}
        for expected in table.columns:
            actual = actual_columns.get(expected.name)
            if actual is None:
                missing_columns.append({"table": table.name, "column": expected.name})
                continue
            expected_type = _type_sql(expected.type, engine.dialect)
            actual_type = _type_sql(actual["type"], engine.dialect)
            if expected_type != actual_type:
                type_mismatches.append({
                    "table": table.name, "column": expected.name,
                    "expected": expected_type, "actual": actual_type,
                })
            if bool(expected.nullable) != bool(actual.get("nullable", True)):
                nullability_mismatches.append({
                    "table": table.name, "column": expected.name,
                    "expected_nullable": bool(expected.nullable),
                    "actual_nullable": bool(actual.get("nullable", True)),
                })

        expected_pk = sorted(column.name for column in table.primary_key.columns)
        actual_pk = sorted(inspector.get_pk_constraint(table.name).get("constrained_columns") or [])
        if expected_pk != actual_pk:
            primary_key_mismatches.append({
                "table": table.name, "expected": expected_pk, "actual": actual_pk,
            })

    drift = bool(
        missing_tables or missing_columns or type_mismatches
        or nullability_mismatches or primary_key_mismatches
    )
    return {
        "status": "drift_detected" if drift else "in_sync",
        "read_only": True,
        "checked_at": datetime.now(timezone.utc).isoformat(),
        "dialect": engine.dialect.name,
        "expected_table_count": len(expected_tables),
        "checked_table_count": checked_tables,
        "missing_tables": missing_tables,
        "extra_tables": extra_tables,
        "missing_columns": missing_columns,
        "type_mismatches": type_mismatches,
        "nullability_mismatches": nullability_mismatches,
        "primary_key_mismatches": primary_key_mismatches,
    }

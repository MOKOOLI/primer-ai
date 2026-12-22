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


def _fk_signature(
    constrained: list[str],
    referred_schema: str | None,
    referred_table: str,
    referred_columns: list[str],
    options: dict[str, Any] | None = None,
) -> tuple:
    options = options or {}
    return (
        tuple(constrained or []),
        referred_schema,
        referred_table,
        tuple(referred_columns or []),
        (options.get("ondelete") or "").upper(),
        (options.get("onupdate") or "").upper(),
    )


def _unique_signature(columns: list[str]) -> tuple[str, ...]:
    return tuple(columns or [])


def audit_schema(engine: sqlalchemy.Engine, metadata: sqlalchemy.MetaData) -> dict:
    """Compare expected tables and structural constraints without reading row data."""
    inspector = sqlalchemy.inspect(engine)
    actual_tables = set(inspector.get_table_names())
    expected_tables = {table.name for table in metadata.tables.values()}
    missing_tables = sorted(expected_tables - actual_tables)
    extra_tables = sorted(actual_tables - expected_tables)

    missing_columns: list[dict[str, str]] = []
    type_mismatches: list[dict[str, str]] = []
    nullability_mismatches: list[dict[str, Any]] = []
    primary_key_mismatches: list[dict[str, Any]] = []
    missing_foreign_keys: list[dict[str, Any]] = []
    extra_foreign_keys: list[dict[str, Any]] = []
    missing_unique_constraints: list[dict[str, Any]] = []
    extra_unique_constraints: list[dict[str, Any]] = []
    missing_unique_indexes: list[dict[str, Any]] = []
    extra_unique_indexes: list[dict[str, Any]] = []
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

        expected_fks = {
            _fk_signature(
                [element.parent.name for element in constraint.elements],
                next(iter(constraint.elements)).column.table.schema,
                next(iter(constraint.elements)).column.table.name,
                [element.column.name for element in constraint.elements],
                {"ondelete": constraint.ondelete, "onupdate": constraint.onupdate},
            )
            for constraint in table.foreign_key_constraints
        }
        actual_fks = {
            _fk_signature(
                item.get("constrained_columns") or [],
                item.get("referred_schema"),
                item.get("referred_table") or "",
                item.get("referred_columns") or [],
                item.get("options") or {},
            )
            for item in inspector.get_foreign_keys(table.name)
        }
        for signature in sorted(expected_fks - actual_fks, key=repr):
            missing_foreign_keys.append({"table": table.name, "signature": list(signature)})
        for signature in sorted(actual_fks - expected_fks, key=repr):
            extra_foreign_keys.append({"table": table.name, "signature": list(signature)})

        expected_uniques = {
            _unique_signature([column.name for column in constraint.columns])
            for constraint in table.constraints
            if isinstance(constraint, sqlalchemy.UniqueConstraint)
        }
        actual_uniques = {
            _unique_signature(item.get("column_names") or [])
            for item in inspector.get_unique_constraints(table.name)
            if item.get("column_names")
        }
        for signature in sorted(expected_uniques - actual_uniques):
            missing_unique_constraints.append({"table": table.name, "columns": list(signature)})
        for signature in sorted(actual_uniques - expected_uniques):
            extra_unique_constraints.append({"table": table.name, "columns": list(signature)})

        expected_unique_indexes = {
            _unique_signature([column.name for column in index.columns])
            for index in table.indexes if index.unique
        }
        actual_unique_indexes = {
            _unique_signature(item.get("column_names") or [])
            for item in inspector.get_indexes(table.name)
            if item.get("unique") and item.get("column_names")
        }
        for signature in sorted(expected_unique_indexes - actual_unique_indexes):
            missing_unique_indexes.append({"table": table.name, "columns": list(signature)})
        for signature in sorted(actual_unique_indexes - expected_unique_indexes):
            extra_unique_indexes.append({"table": table.name, "columns": list(signature)})

    blocking_drift = bool(
        missing_tables or missing_columns or type_mismatches
        or nullability_mismatches or primary_key_mismatches
        or missing_foreign_keys or missing_unique_constraints or missing_unique_indexes
    )
    return {
        "status": "drift_detected" if blocking_drift else "in_sync",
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
        "missing_foreign_keys": missing_foreign_keys,
        "extra_foreign_keys": extra_foreign_keys,
        "missing_unique_constraints": missing_unique_constraints,
        "extra_unique_constraints": extra_unique_constraints,
        "missing_unique_indexes": missing_unique_indexes,
        "extra_unique_indexes": extra_unique_indexes,
    }

"""SQLAlchemy table definitions for the Pharma research module.

Table names (including _v1 / _v2 suffixes) are stable for existing deployments.
Do not rename without a migration plan.
"""
from __future__ import annotations

from db_schema.pharma import define_pharma_tables


def initialize_pharma_schema(engine, metadata):
    """Create Pharma tables explicitly during application startup, never in router construction."""
    tables = define_pharma_tables(metadata)
    metadata.create_all(bind=engine, tables=list(tables.values()))

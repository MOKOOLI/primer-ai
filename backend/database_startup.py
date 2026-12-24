"""Explicit, ordered database schema initialization for the API process.

Importing application modules must never execute DDL. This function is called
from FastAPI's lifespan hook, before the async database client connects.
"""
from __future__ import annotations


def initialize_database_schema(
    engine,
    metadata,
    base_tables,
    *,
    egress=None,
    migration_runner=None,
    job_store_initializer=None,
    pharma_initializer=None,
    telemetry_initializer=None,
    alerts_initializer=None,
    workspace_initializer=None,
    partner_initializer=None,
) -> None:
    """Initialize schemas in the same order used by the legacy startup path.

    The base metadata snapshot contains only Core + Research Core tables.
    RNA-seq, Egress, and Pharma schemas are initialized explicitly afterward.
    Injectable callbacks keep ordering testable without a live database.
    """
    if migration_runner is None:
        from schema_migrations import run_schema_migrations
        migration_runner = run_schema_migrations
    if job_store_initializer is None:
        from rnaseq_job_store import initialize_job_store
        job_store_initializer = initialize_job_store
    if pharma_initializer is None:
        from pharma_db import initialize_pharma_schema
        pharma_initializer = initialize_pharma_schema
    if alerts_initializer is None:
        from pharma_alerts import initialize_alert_schema
        alerts_initializer = initialize_alert_schema
    if telemetry_initializer is None:
        from pharma_scheduler_telemetry import initialize_pharma_scheduler_telemetry_schema
        telemetry_initializer = initialize_pharma_scheduler_telemetry_schema
    if egress is not None and workspace_initializer is None:
        try:
            from pharma_workspace import initialize_workspace_schema
            workspace_initializer = initialize_workspace_schema
        except Exception:
            # Match the optional workspace-route import behavior in pharma_module.
            workspace_initializer = None
    if egress is not None and workspace_initializer is not None and partner_initializer is None:
        try:
            from pharma_partner_access import initialize_partner_access_schema
            partner_initializer = initialize_partner_access_schema
        except Exception:
            partner_initializer = None

    metadata.create_all(bind=engine, tables=list(base_tables))
    migration_runner(engine)
    job_store_initializer(engine)
    if egress is not None:
        egress.initialize_schema(engine)
    pharma_initializer(engine, metadata)
    alerts_initializer(engine, metadata)
    telemetry_initializer(engine, metadata)
    if egress is not None and workspace_initializer is not None:
        workspace_initializer(engine, metadata)
        if partner_initializer is not None:
            partner_initializer(engine, metadata)

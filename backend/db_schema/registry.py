"""Single, import-safe SQLAlchemy metadata registry for Alembic.

This module declares schema objects only. It must never create an Engine,
open a connection, or execute DDL. Runtime startup remains owned by
database_startup.initialize_database_schema().
"""
from __future__ import annotations

import sqlalchemy as sa

from db_schema import core, pharma, rnaseq, research

metadata = sa.MetaData()

# Copy only the stable Core table set. Keeping this list explicit prevents
# unrelated tables registered on core.metadata by other import paths from
# being duplicated into the aggregate registry.
CORE_TABLE_NAMES = (
    "users", "saved_primers", "saved_primers_v2",
    "experimental_feedback_v2", "bioinformatics_projects_v1",
    "auth_tokens", "google_identities", "classrooms",
    "classroom_members", "classroom_assignments",
    "classroom_submissions", "consent_events", "background_jobs",
)
for _name in CORE_TABLE_NAMES:
    core.metadata.tables[_name].to_metadata(metadata)

research.define_research_core_tables(metadata)
pharma.define_pharma_tables(metadata)

# These modules expose schema-definition functions that do not execute DDL.
from egress import Egress  # noqa: E402
from orders_module import define_order_tables  # noqa: E402
from pharma_alerts import define_alert_tables  # noqa: E402
from pharma_partner_access import define_partner_access_tables  # noqa: E402
from pharma_scheduler_telemetry import define_pharma_scheduler_heartbeat_table  # noqa: E402
from pharma_workspace import define_workspace_tables  # noqa: E402

Egress(database=None, metadata=metadata, engine=None)
define_order_tables(metadata)
define_alert_tables(metadata)
define_pharma_scheduler_heartbeat_table(metadata)
define_workspace_tables(metadata)
define_partner_access_tables(metadata)

# RNA-seq intentionally has its own runtime metadata. Mirror it into this
# aggregate only for schema comparison and migration autogeneration.
for _table in rnaseq.metadata.sorted_tables:
    _table.to_metadata(metadata)


"""Tests for the explicit database startup lifecycle."""
import subprocess
import sys
import unittest


class _Metadata:
    def __init__(self, events):
        self.events = events

    def create_all(self, *, bind, tables):
        self.events.append(("core_research", bind, tuple(tables)))


class _Egress:
    def __init__(self, events):
        self.events = events

    def initialize_schema(self, engine):
        self.events.append(("egress", engine))


class DatabaseStartupTests(unittest.TestCase):
    def test_schema_initializers_run_in_legacy_order(self):
        from database_startup import initialize_database_schema

        events = []
        engine = object()
        metadata = _Metadata(events)
        base_tables = (object(), object())

        initialize_database_schema(
            engine,
            metadata,
            base_tables,
            egress=_Egress(events),
            enable_workspace=True,
            migration_runner=lambda value: events.append(("migrations", value)),
            job_store_initializer=lambda value: events.append(("rnaseq", value)),
            pharma_initializer=lambda value, schema: events.append(("pharma", value, schema)),
            alerts_initializer=lambda value, schema: events.append(("alerts", value, schema)),
            telemetry_initializer=lambda value, schema: events.append(("telemetry", value, schema)),
            workspace_initializer=lambda value, schema: events.append(("workspace", value, schema)),
            partner_initializer=lambda value, schema: events.append(("partner", value, schema)),
            orders_initializer=lambda value, schema: events.append(("orders", value, schema)),
        )

        self.assertEqual(
            [event[0] for event in events],
            ["core_research", "migrations", "rnaseq", "egress", "pharma", "alerts", "telemetry", "workspace", "partner", "orders"],
        )
        self.assertIs(events[0][1], engine)
        self.assertEqual(events[0][2], base_tables)
        self.assertIs(events[-1][1], engine)
        self.assertIs(events[-1][2], metadata)

    def test_sqlite_schema_initialization_creates_all_subsystem_tables(self):
        import sqlalchemy
        from db_schema import core, research

        research.define_research_core_tables(core.metadata)
        base_names = {
            "users", "saved_primers", "saved_primers_v2",
            "experimental_feedback_v2", "bioinformatics_projects_v1",
            "auth_tokens", "google_identities", "classrooms",
            "classroom_members", "classroom_assignments",
            "classroom_submissions", "consent_events", "background_jobs",
            "research_artifacts_v1", "research_artifact_versions_v1",
            "research_lineage_edges_v1", "research_project_lifecycle_v1",
            "research_audit_events_v1", "research_review_cycles_v1",
            "research_review_events_v1", "research_project_milestones_v1",
            "research_project_tasks_v1", "research_project_claims_v1",
            "research_claim_evidence_v1", "research_quality_deviations_v1",
        }
        base_tables = tuple(core.metadata.tables[name] for name in sorted(base_names))
        engine = sqlalchemy.create_engine("sqlite://")
        try:
            self.assertEqual(sqlalchemy.inspect(engine).get_table_names(), [])
            from database_startup import initialize_database_schema
            initialize_database_schema(engine, core.metadata, base_tables, egress=_Egress([]), enable_workspace=True)
            created = set(sqlalchemy.inspect(engine).get_table_names())
            self.assertTrue(base_names.issubset(created))
            self.assertTrue({
                "rnaseq_jobs_v1", "rnaseq_job_attempts_v1",
                "rnaseq_job_events_v1", "rnaseq_job_uploads_v1",
                "pharma_organizations", "pharma_organization_members",
                "pharma_projects_v2", "pharma_library_items_v1",
                "pharma_source_cache", "pharma_access_requests_v1",
                "pharma_scheduler_workflow_heartbeats", "schema_migrations",
                "pharma_safety_watchlist", "pharma_safety_refresh_runs",
                "pharma_safety_alerts", "pharma_safety_alert_versions",
                "pharma_safety_schedule_preferences", "pharma_safety_scheduler_runs",
                "ws_dossiers", "ws_dossier_versions", "ws_reviews", "ws_audit",
                "ws_challenges", "ws_submissions", "ws_action_items", "ws_dataroom_files",
                "ws_partner_invitations", "ws_vault_file_grants", "ws_partner_access_audit",
                "research_service_orders", "research_order_quotes",
                "research_order_payments", "research_order_tracking_tokens",
            }.issubset(created))
        finally:
            engine.dispose()

    def test_import_does_not_construct_engine_or_run_ddl(self):
        script = """
import sqlalchemy

def forbidden(*args, **kwargs):
    raise AssertionError("database_startup import attempted database work")

sqlalchemy.create_engine = forbidden
sqlalchemy.MetaData.create_all = forbidden
import database_startup
assert callable(database_startup.initialize_database_schema)
"""
        result = subprocess.run(
            [sys.executable, "-c", script],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()

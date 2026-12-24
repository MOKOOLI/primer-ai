"""Tests for the aggregate Alembic metadata registry and configuration."""
import subprocess
import sys
import textwrap
import unittest
from pathlib import Path


class AlembicRegistryTests(unittest.TestCase):
    def test_registry_import_is_ddl_and_engine_free(self):
        script = textwrap.dedent(
            """
            import sqlalchemy

            def forbidden(*args, **kwargs):
                raise AssertionError("registry import attempted database access")

            sqlalchemy.create_engine = forbidden
            sqlalchemy.MetaData.create_all = forbidden

            from db_schema.registry import metadata

            expected = {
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
                "pharma_organizations", "pharma_organization_members",
                "pharma_projects_v2", "pharma_library_items_v1",
                "pharma_source_cache", "pharma_access_requests_v1",
                "rnaseq_jobs_v1", "rnaseq_job_attempts_v1",
                "rnaseq_job_events_v1", "rnaseq_job_uploads_v1",
                "egress_log", "egress_user_settings",
                "research_service_orders", "research_order_quotes",
                "research_order_payments", "research_order_tracking_tokens",
                "pharma_safety_watchlist", "pharma_safety_alerts",
                "pharma_safety_refresh_runs", "pharma_safety_alert_versions",
                "pharma_safety_schedule_preferences", "pharma_safety_scheduler_runs",
                "pharma_scheduler_workflow_heartbeats",
                "ws_dossiers", "ws_dossier_versions", "ws_reviews", "ws_audit",
                "ws_challenges", "ws_submissions", "ws_action_items",
                "ws_dataroom_files", "ws_partner_invitations",
                "ws_vault_file_grants", "ws_partner_access_audit",
            }
            actual = set(metadata.tables)
            assert actual == expected, {"missing": sorted(expected - actual), "extra": sorted(actual - expected)}
            assert "schema_migrations" not in actual
            """
        )
        result = subprocess.run(
            [sys.executable, "-c", script],
            cwd=Path(__file__).parent,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_autogenerate_works_against_disposable_sqlite(self):
        import os
        import tempfile
        from unittest.mock import patch

        from alembic import command
        from alembic.config import Config

        root = Path(__file__).parent
        with tempfile.TemporaryDirectory() as temp:
            scratch = Path(temp)
            versions = scratch / "versions"
            versions.mkdir()
            database = scratch / "scratch.db"
            config = Config(str(root / "alembic.ini"))
            config.set_main_option("version_locations", str(versions))
            url = "sqlite:///" + str(database)
            with patch.dict(os.environ, {"DATABASE_URL": url}):
                command.revision(
                    config,
                    message="scratch-only schema registry validation",
                    autogenerate=True,
                )
            generated = list(versions.glob("*.py"))
            self.assertEqual(len(generated), 1)
            source = generated[0].read_text(encoding="utf-8")
            for table_name in (
                "users", "research_artifacts_v1", "pharma_organizations",
                "rnaseq_jobs_v1", "egress_log", "research_service_orders",
                "pharma_safety_alerts", "pharma_scheduler_workflow_heartbeats",
                "ws_dossiers", "ws_partner_invitations",
            ):
                self.assertIn(table_name, source)

    def test_remote_database_requires_explicit_opt_in(self):
        import os
        from unittest.mock import patch

        from alembic import command
        from alembic.config import Config

        root = Path(__file__).parent
        config = Config(str(root / "alembic.ini"))
        remote_url = "postgresql://user:password@example.neon.tech/bioaiflow"
        with patch.dict(os.environ, {
            "DATABASE_URL": remote_url,
            "ALEMBIC_ALLOW_REMOTE_DATABASE": "",
        }):
            with self.assertRaisesRegex(RuntimeError, "Refusing remote database access"):
                command.current(config)

    def test_alembic_config_and_template_are_present(self):
        from alembic.config import Config
        from alembic.script import ScriptDirectory

        root = Path(__file__).parent
        config = Config(str(root / "alembic.ini"))
        self.assertEqual(Path(config.get_main_option("script_location")).resolve(), (root / "migrations").resolve())
        scripts = ScriptDirectory.from_config(config)
        self.assertEqual(Path(scripts.dir).resolve(), (root / "migrations").resolve())
        self.assertTrue((root / "migrations" / "script.py.mako").is_file())


if __name__ == "__main__":
    unittest.main()

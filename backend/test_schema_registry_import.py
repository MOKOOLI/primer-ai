"""Regression tests for the complete import-safe SQLAlchemy schema registry."""
import subprocess
import sys
import textwrap
import unittest


class SchemaRegistryImportTests(unittest.TestCase):
    def test_all_schema_modules_import_without_engine_or_ddl(self):
        script = textwrap.dedent(
            """
            import sqlalchemy

            def forbidden_engine(*args, **kwargs):
                raise AssertionError("schema import attempted to construct an Engine")

            def forbidden_create_all(*args, **kwargs):
                raise AssertionError("schema import attempted DDL")

            sqlalchemy.create_engine = forbidden_engine
            sqlalchemy.MetaData.create_all = forbidden_create_all

            from db_schema import core, research, pharma, rnaseq

            research_tables = research.define_research_core_tables(core.metadata)
            pharma_tables = pharma.define_pharma_tables(core.metadata)

            expected_core = {
                "users", "saved_primers", "saved_primers_v2",
                "experimental_feedback_v2", "bioinformatics_projects_v1",
                "auth_tokens", "google_identities", "classrooms",
                "classroom_members", "classroom_assignments",
                "classroom_submissions", "consent_events", "background_jobs",
            }
            expected_research = {
                "research_artifacts_v1", "research_artifact_versions_v1",
                "research_lineage_edges_v1", "research_project_lifecycle_v1",
                "research_audit_events_v1", "research_review_cycles_v1",
                "research_review_events_v1", "research_project_milestones_v1",
                "research_project_tasks_v1", "research_project_claims_v1",
                "research_claim_evidence_v1", "research_quality_deviations_v1",
            }
            expected_pharma = {
                "pharma_organizations", "pharma_organization_members",
                "pharma_projects_v2", "pharma_library_items_v1",
                "pharma_source_cache", "pharma_access_requests_v1",
            }
            expected_rnaseq = {
                "rnaseq_jobs_v1", "rnaseq_job_attempts_v1",
                "rnaseq_job_events_v1", "rnaseq_job_uploads_v1",
            }

            assert set(core.metadata.tables) == expected_core | expected_research | expected_pharma, sorted(set(core.metadata.tables))
            assert {table.name for table in research_tables.values()} == expected_research, sorted(table.name for table in research_tables.values())
            assert {table.name for table in pharma_tables.values()} == expected_pharma, sorted(table.name for table in pharma_tables.values())
            assert set(rnaseq.metadata.tables) == expected_rnaseq, sorted(set(rnaseq.metadata.tables))
            # Preserve the original timezone-aware timestamp declarations from main.py.
            assert core.metadata.tables["classroom_assignments"].c.created_at.type.timezone is True
            assert core.metadata.tables["classroom_submissions"].c.created_at.type.timezone is True
            assert core.metadata.tables["classroom_submissions"].c.reviewed_at.type.timezone is True
            assert core.metadata.tables["consent_events"].c.created_at.type.timezone is True
            assert core.metadata.tables["background_jobs"].c.created_at.type.timezone is True
            assert core.metadata.tables["background_jobs"].c.updated_at.type.timezone is True
            assert rnaseq.metadata is not core.metadata
            assert not any(hasattr(module, "engine") for module in (core, research, pharma, rnaseq))
            """
        )
        completed = subprocess.run(
            [sys.executable, "-c", script],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(
            completed.returncode,
            0,
            msg=f"schema registry import was not side-effect-free:\\n{completed.stdout}\\n{completed.stderr}",
        )


if __name__ == "__main__":
    unittest.main()

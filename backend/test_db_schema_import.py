"""Regression tests for import-safe core SQLAlchemy metadata."""
import subprocess
import sys
import textwrap
import unittest


class CoreMetadataImportTests(unittest.TestCase):
    def test_import_does_not_construct_an_engine(self):
        script = textwrap.dedent(
            """
            import sqlalchemy

            def forbidden_engine(*args, **kwargs):
                raise AssertionError("schema import attempted to construct an Engine")

            sqlalchemy.create_engine = forbidden_engine

            from db_schema import core

            expected = {
                "users",
                "saved_primers",
                "saved_primers_v2",
                "experimental_feedback_v2",
                "bioinformatics_projects_v1",
                "auth_tokens",
                "google_identities",
                "classrooms",
                "classroom_members",
                "classroom_assignments",
                "classroom_submissions",
                "consent_events",
                "background_jobs",
            }
            assert set(core.metadata.tables) == expected
            assert not hasattr(core, "engine")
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
            msg=f"metadata import was not side-effect-free:\n{completed.stdout}\n{completed.stderr}",
        )


if __name__ == "__main__":
    unittest.main()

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
            migration_runner=lambda value: events.append(("migrations", value)),
            job_store_initializer=lambda value: events.append(("rnaseq", value)),
            pharma_initializer=lambda value, schema: events.append(("pharma", value, schema)),
            telemetry_initializer=lambda value, schema: events.append(("telemetry", value, schema)),
        )

        self.assertEqual(
            [event[0] for event in events],
            ["core_research", "migrations", "rnaseq", "egress", "pharma", "telemetry"],
        )
        self.assertIs(events[0][1], engine)
        self.assertEqual(events[0][2], base_tables)
        self.assertIs(events[-1][1], engine)
        self.assertIs(events[-1][2], metadata)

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

import unittest

import sqlalchemy

from schema_audit import audit_schema


class SchemaAuditTests(unittest.TestCase):
    def test_matching_schema_is_reported_in_sync(self):
        engine = sqlalchemy.create_engine("sqlite:///:memory:")
        metadata = sqlalchemy.MetaData()
        sqlalchemy.Table(
            "users", metadata,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
            sqlalchemy.Column("email", sqlalchemy.String(120), nullable=False),
        )
        metadata.create_all(engine)
        result = audit_schema(engine, metadata)
        self.assertEqual(result["status"], "in_sync")
        self.assertTrue(result["read_only"])
        self.assertEqual(result["missing_tables"], [])
        self.assertEqual(result["missing_columns"], [])
        self.assertEqual(result["primary_key_mismatches"], [])

    def test_missing_table_and_column_are_reported_without_mutation(self):
        engine = sqlalchemy.create_engine("sqlite:///:memory:")
        expected = sqlalchemy.MetaData()
        sqlalchemy.Table(
            "users", expected,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
            sqlalchemy.Column("email", sqlalchemy.String(120), nullable=False),
        )
        sqlalchemy.Table(
            "research_projects", expected,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        )
        actual = sqlalchemy.MetaData()
        sqlalchemy.Table(
            "users", actual,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        )
        actual.create_all(engine)

        result = audit_schema(engine, expected)
        self.assertEqual(result["status"], "drift_detected")
        self.assertEqual(result["missing_tables"], ["research_projects"])
        self.assertEqual(result["missing_columns"], [{"table": "users", "column": "email"}])
        self.assertEqual(set(sqlalchemy.inspect(engine).get_table_names()), {"users"})

    def test_extra_legacy_tables_are_informational_not_blocking(self):
        engine = sqlalchemy.create_engine("sqlite:///:memory:")
        expected = sqlalchemy.MetaData()
        sqlalchemy.Table("users", expected, sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True))
        expected.create_all(engine)
        with engine.begin() as connection:
            connection.exec_driver_sql("CREATE TABLE legacy_archive (id INTEGER PRIMARY KEY)")
        result = audit_schema(engine, expected)
        self.assertEqual(result["status"], "in_sync")
        self.assertEqual(result["extra_tables"], ["legacy_archive"])


if __name__ == "__main__":
    unittest.main()

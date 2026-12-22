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
        self.assertEqual(result["missing_foreign_keys"], [])
        self.assertEqual(result["missing_unique_constraints"], [])
        self.assertEqual(result["missing_unique_indexes"], [])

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

    def test_foreign_keys_unique_constraints_and_indexes_are_compared(self):
        engine = sqlalchemy.create_engine("sqlite:///:memory:")
        expected = sqlalchemy.MetaData()
        sqlalchemy.Table(
            "researchers", expected,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
            sqlalchemy.Column("email", sqlalchemy.String(120), nullable=False),
            sqlalchemy.UniqueConstraint("email", name="uq_researchers_email"),
        )
        sqlalchemy.Table(
            "projects", expected,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
            sqlalchemy.Column("owner_id", sqlalchemy.Integer,
                              sqlalchemy.ForeignKey("researchers.id", ondelete="CASCADE")),
            sqlalchemy.Column("slug", sqlalchemy.String(80), nullable=False),
            sqlalchemy.Index("ix_projects_slug_unique", "slug", unique=True),
        )
        expected.create_all(engine)

        matched = audit_schema(engine, expected)
        self.assertEqual(matched["status"], "in_sync")
        self.assertEqual(matched["missing_foreign_keys"], [])
        self.assertEqual(matched["missing_unique_constraints"], [])
        self.assertEqual(matched["missing_unique_indexes"], [])

        drift_engine = sqlalchemy.create_engine("sqlite:///:memory:")
        with drift_engine.begin() as connection:
            connection.exec_driver_sql("CREATE TABLE researchers (id INTEGER PRIMARY KEY, email VARCHAR(120) NOT NULL)")
            connection.exec_driver_sql("CREATE TABLE projects (id INTEGER PRIMARY KEY, owner_id INTEGER, slug VARCHAR(80) NOT NULL)")
        drift = audit_schema(drift_engine, expected)
        self.assertEqual(drift["status"], "drift_detected")
        self.assertEqual(len(drift["missing_foreign_keys"]), 1)
        self.assertEqual(len(drift["missing_unique_constraints"]), 1)
        self.assertEqual(len(drift["missing_unique_indexes"]), 1)


if __name__ == "__main__":
    unittest.main()

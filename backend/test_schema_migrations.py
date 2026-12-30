import tempfile
import unittest
from pathlib import Path

import sqlalchemy

from schema_migrations import run_schema_migrations


class SchemaMigrationTests(unittest.TestCase):
    def test_additive_migration_is_repeatable_and_preserves_existing_users(self):
        with tempfile.TemporaryDirectory() as directory:
            engine = sqlalchemy.create_engine(f"sqlite:///{Path(directory) / 'test.db'}")
            metadata = sqlalchemy.MetaData()
            users = sqlalchemy.Table(
                "users", metadata,
                sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
                sqlalchemy.Column("email", sqlalchemy.String, nullable=False),
            )
            metadata.create_all(engine)
            with engine.begin() as connection:
                connection.execute(users.insert().values(id=7, email="existing@example.test"))

            run_schema_migrations(engine)
            run_schema_migrations(engine)

            inspector = sqlalchemy.inspect(engine)
            self.assertIn("email_verified", {column["name"] for column in inspector.get_columns("users")})
            with engine.connect() as connection:
                row = connection.execute(sqlalchemy.text(
                    "SELECT id, email, email_verified FROM users WHERE id = 7"
                )).mappings().one()
                self.assertEqual(row["email"], "existing@example.test")
                self.assertTrue(row["email_verified"])
                versions = connection.execute(sqlalchemy.text(
                    "SELECT version FROM schema_migrations"
                )).scalars().all()
                self.assertEqual(versions, [
                    "0001_users_email_verified",
                    "0002_pharma_company_directory_foundation",
                    "0003_pharma_company_intelligence_domains",
                    "0004_pharma_company_review_decisions",
                ])
            engine.dispose()


if __name__ == "__main__":
    unittest.main()

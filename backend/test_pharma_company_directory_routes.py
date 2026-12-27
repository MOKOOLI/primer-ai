"""Integration-style SQLite tests for public company directory read APIs."""
import asyncio
import unittest
import uuid
from datetime import datetime, timezone

import sqlalchemy

from pharma_company_directory_routes import create_company_directory_router
from schema_migrations import run_schema_migrations


class SQLiteDatabaseAdapter:
    def __init__(self, engine):
        self.engine = engine

    async def fetch_val(self, query):
        with self.engine.connect() as connection:
            return connection.execute(query).scalar()

    async def fetch_all(self, query):
        with self.engine.connect() as connection:
            return connection.execute(query).fetchall()

    async def fetch_one(self, query):
        with self.engine.connect() as connection:
            return connection.execute(query).first()


class PharmaCompanyDirectoryRouteTests(unittest.TestCase):
    def setUp(self):
        self.engine = sqlalchemy.create_engine("sqlite:///:memory:")
        metadata = sqlalchemy.MetaData()
        sqlalchemy.Table(
            "users", metadata,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
            sqlalchemy.Column("email", sqlalchemy.String, unique=True),
        )
        metadata.create_all(self.engine)
        run_schema_migrations(self.engine)
        self.database = SQLiteDatabaseAdapter(self.engine)
        self.router = create_company_directory_router(self.database, self.engine)
        self.list_endpoint = next(r.endpoint for r in self.router.routes if r.path == "/api/companies")
        self.detail_endpoint = next(r.endpoint for r in self.router.routes if r.path == "/api/companies/{slug}")
        self.company_id = str(uuid.uuid4())
        self.source_id = str(uuid.uuid4())
        with self.engine.begin() as conn:
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_companies (id, slug, legal_name, display_name, country_code, company_type, website_url, publication_status) "
                "VALUES (:id, 'iran-pharma', 'Iran Pharma Co', 'Iran Pharma', 'IR', 'pharmaceutical', 'https://example.org', 'published')"
            ), {"id": self.company_id})
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_companies (id, slug, legal_name, display_name, country_code, company_type, publication_status) "
                "VALUES ('draft-1', 'draft-pharma', 'Draft Pharma', 'Draft Pharma', 'IR', 'pharmaceutical', 'draft')"
            ))
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_company_aliases (id, company_id, alias, normalized_alias) "
                "VALUES ('alias-1', :company, 'Iran Pharma', 'iran pharma')"
            ), {"company": self.company_id})
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_company_sources (id, company_id, provider, source_url, source_title, retrieved_at) "
                "VALUES (:id, :company, 'Official Register', 'https://example.org/record/1', 'Official company record', :retrieved)"
            ), {"id": self.source_id, "company": self.company_id, "retrieved": datetime.now(timezone.utc)})
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_company_claims (id, company_id, claim_type, claim_value, verification_status, source_id) "
                "VALUES ('claim-1', :company, 'legal_identity', 'Listed in official register', 'official_source', :source)"
            ), {"company": self.company_id, "source": self.source_id})
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_company_claims (id, company_id, claim_type, claim_value, verification_status) "
                "VALUES ('claim-2', :company, 'unsupported', 'No source attached', 'official_source')"
            ), {"company": self.company_id})
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_company_sources (id, company_id, provider, source_url, source_title, retrieved_at) "
                "VALUES ('unsafe-source', :company, 'Untrusted', 'https://user:secret@example.org/private', 'Unsafe source URL', :retrieved)"
            ), {"company": self.company_id, "retrieved": datetime.now(timezone.utc)})
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_company_claims (id, company_id, claim_type, claim_value, verification_status, source_id) "
                "VALUES ('claim-unsafe', :company, 'unsafe_claim', 'Should not be public', 'official_source', 'unsafe-source')"
            ), {"company": self.company_id})
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_company_certifications (id, company_id, authority, certification_type, status, issued_at, expires_at, evidence_source_id, verification_status) "
                "VALUES ('cert-1', :company, 'Official Authority', 'knowledge_based', 'active', '2026-01-01', '2027-01-01', :source, 'official_source')"
            ), {"company": self.company_id, "source": self.source_id})

    def tearDown(self):
        self.engine.dispose()

    def test_public_listing_excludes_drafts_and_supports_alias_search(self):
        result = asyncio.run(self.list_endpoint(q="iran pharma", country="IR", company_type=None,
            therapeutic_area=None, modality=None, knowledge_based_only=False, page=1, page_size=20))
        self.assertEqual(result["total"], 1)
        self.assertEqual(result["items"][0]["slug"], "iran-pharma")
        self.assertEqual(result["items"][0]["website_url"], "https://example.org")

    def test_public_profile_exposes_only_source_backed_claims(self):
        result = asyncio.run(self.detail_endpoint("iran-pharma"))
        self.assertEqual(len(result["claims"]), 1)
        self.assertEqual(result["claims"][0]["claim_type"], "legal_identity")
        self.assertEqual(len(result["sources"]), 1)

    def test_knowledge_based_filter_requires_active_official_source_certification(self):
        result = asyncio.run(self.list_endpoint(q=None, country="IR", company_type=None,
            therapeutic_area=None, modality=None, knowledge_based_only=True, page=1, page_size=20))
        self.assertEqual(result["total"], 1)

    def test_unknown_or_unpublished_company_is_not_public(self):
        with self.assertRaises(Exception):
            asyncio.run(self.detail_endpoint("draft-pharma"))
        with self.assertRaises(Exception):
            asyncio.run(self.detail_endpoint("not-a-company"))


if __name__ == "__main__":
    unittest.main()

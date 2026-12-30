"""Tests for the admin-only draft company import API and audit trail."""
import asyncio
from datetime import datetime, timezone
import hashlib
import json
import unittest

import sqlalchemy
from sqlalchemy.pool import StaticPool
from fastapi import HTTPException

from pharma_company_import_routes import CompanyImportBody, create_company_import_router
from schema_migrations import run_schema_migrations


class PharmaCompanyImportRouteTests(unittest.TestCase):
    def setUp(self):
        self.engine = sqlalchemy.create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        metadata = sqlalchemy.MetaData()
        sqlalchemy.Table(
            "users", metadata,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
            sqlalchemy.Column("email", sqlalchemy.String, unique=True),
        )
        metadata.create_all(self.engine)
        run_schema_migrations(self.engine)

        async def require_admin():
            return {"id": 73}

        self.require_admin = require_admin
        self.router = create_company_import_router(engine=self.engine, require_admin=require_admin)
        self.endpoint = next(route.endpoint for route in self.router.routes
                             if route.path == "/companies/admin/import-candidate")
        self.list_endpoint = next(route.endpoint for route in self.router.routes
                                  if route.path == "/companies/admin/candidates")
        self.body = CompanyImportBody(
            slug="verified-candidate",
            legal_name="Verified Candidate Pharma Ltd",
            display_name="Verified Candidate Pharma",
            company_type="pharmaceutical",
            country_code="GB",
            website_url="https://example.org",
            provider="official_company_website",
            source_record_id="company-profile",
            source_url="https://example.org/about",
            source_title="About the company",
            retrieved_at=datetime(2026, 12, 30, tzinfo=timezone.utc),
            content_hash=hashlib.sha256(b"source body").hexdigest(),
            license_note="Official public webpage; draft pending human review.",
        )

    def tearDown(self):
        self.engine.dispose()

    def test_route_is_guarded_by_admin_dependency(self):
        route = next(route for route in self.router.routes
                     if route.path == "/companies/admin/import-candidate")
        dependency_calls = [dependency.call for dependency in route.dependant.dependencies]
        self.assertIn(self.require_admin, dependency_calls)

    def test_admin_import_creates_draft_and_audit_event(self):
        result = asyncio.run(self.endpoint(body=self.body, admin={"id": 73}))
        self.assertEqual(result["publication_status"], "draft")
        self.assertEqual(result["company_status"], "created")
        self.assertEqual(result["source_status"], "created")
        self.assertTrue(result["audit_event_recorded"])
        self.assertEqual(result["claims_created"], 0)

        with self.engine.connect() as connection:
            company = connection.execute(sqlalchemy.text(
                "SELECT publication_status FROM pharma_companies WHERE slug = :slug"
            ), {"slug": self.body.slug}).scalar_one()
            event = connection.execute(sqlalchemy.text(
                "SELECT event_type, after_hash, source_id, details FROM pharma_company_events"
            )).mappings().one()
            claims = connection.execute(sqlalchemy.text(
                "SELECT COUNT(*) FROM pharma_company_claims"
            )).scalar_one()

        self.assertEqual(company, "draft")
        self.assertEqual(event["event_type"], "draft_candidate_imported")
        self.assertEqual(event["after_hash"], self.body.content_hash)
        details = json.loads(event["details"])
        self.assertEqual(details["actor_user_id"], 73)
        self.assertTrue(details["requires_human_review"])
        self.assertEqual(claims, 0)

    def test_admin_review_queue_lists_only_draft_candidates_and_safe_source_metadata(self):
        asyncio.run(self.endpoint(body=self.body, admin={"id": 73}))
        result = asyncio.run(self.list_endpoint(limit=50, offset=0, admin={"id": 73}))
        self.assertEqual(result["total"], 1)
        self.assertEqual(len(result["items"]), 1)
        item = result["items"][0]
        self.assertEqual(item["publication_status"], "draft")
        self.assertEqual(item["legal_name"], self.body.legal_name)
        self.assertEqual(len(item["sources"]), 1)
        source = item["sources"][0]
        self.assertEqual(source["content_hash"], self.body.content_hash)
        self.assertEqual(source["source_url"], self.body.source_url)
        self.assertNotIn("raw_payload", source)
        self.assertIn("cannot publish", result["notice"])

    def test_admin_queue_sanitizes_unsafe_legacy_source_links(self):
        asyncio.run(self.endpoint(body=self.body, admin={"id": 73}))
        with self.engine.begin() as connection:
            connection.execute(sqlalchemy.text(
                "UPDATE pharma_company_sources SET source_url='javascript:alert(1)'"
            ))
            connection.execute(sqlalchemy.text(
                "UPDATE pharma_companies SET website_url='https://user:secret@example.org/'"
            ))
        result = asyncio.run(self.list_endpoint(limit=50, offset=0, admin={"id": 73}))
        item = result["items"][0]
        self.assertIsNone(item["website_url"])
        self.assertIsNone(item["sources"][0]["source_url"])

    def test_admin_review_queue_rejects_unbounded_pagination(self):
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(self.list_endpoint(limit=1000, offset=0, admin={"id": 73}))
        self.assertEqual(raised.exception.status_code, 422)
    def test_invalid_http_source_returns_422(self):
        body = self.body.model_copy(update={"source_url": "http://example.org/about"})
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(self.endpoint(body=body, admin={"id": 73}))
        self.assertEqual(raised.exception.status_code, 422)

    def test_published_record_conflict_returns_409(self):
        asyncio.run(self.endpoint(body=self.body, admin={"id": 73}))
        with self.engine.begin() as connection:
            connection.execute(sqlalchemy.text(
                "UPDATE pharma_companies SET publication_status = 'published' WHERE slug = :slug"
            ), {"slug": self.body.slug})
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(self.endpoint(body=self.body, admin={"id": 73}))
        self.assertEqual(raised.exception.status_code, 409)

    def test_publication_fields_are_rejected_not_ignored(self):
        payload = self.body.model_dump()
        payload["publication_status"] = "published"
        with self.assertRaises(Exception):
            CompanyImportBody(**payload)

    def test_idempotent_reimport_does_not_duplicate_audit_events(self):
        first = asyncio.run(self.endpoint(body=self.body, admin={"id": 73}))
        second = asyncio.run(self.endpoint(body=self.body, admin={"id": 73}))
        self.assertEqual(first["company_id"], second["company_id"])
        self.assertEqual(second["source_status"], "unchanged")
        self.assertFalse(second["audit_event_recorded"])
        with self.engine.connect() as connection:
            self.assertEqual(connection.execute(sqlalchemy.text(
                "SELECT COUNT(*) FROM pharma_company_events"
            )).scalar_one(), 1)


if __name__ == "__main__":
    unittest.main()

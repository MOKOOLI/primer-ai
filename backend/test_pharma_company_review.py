"""Tests for append-only pharma company evidence-review annotations."""
import asyncio
import unittest

import sqlalchemy
from fastapi import HTTPException
from sqlalchemy.pool import StaticPool

from pharma_company_review import CompanyReviewDecisionBody, create_company_review_router
from schema_migrations import run_schema_migrations


class CompanyReviewRouteTests(unittest.TestCase):
    def setUp(self):
        self.engine = sqlalchemy.create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        metadata = sqlalchemy.MetaData()
        sqlalchemy.Table("users", metadata,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
            sqlalchemy.Column("email", sqlalchemy.String, unique=True))
        metadata.create_all(self.engine)
        run_schema_migrations(self.engine)

        async def require_admin():
            return {"id": 73}

        self.require_admin = require_admin
        self.router = create_company_review_router(engine=self.engine, require_admin=require_admin)
        self.post = next(r.endpoint for r in self.router.routes if r.path.endswith("/review-decisions"))
        self.get = next(r.endpoint for r in self.router.routes if r.path.endswith("/review-history"))
        with self.engine.begin() as conn:
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_companies "
                "(id, slug, legal_name, display_name, company_type, publication_status) "
                "VALUES ('draft-1', 'draft-one', 'Draft One Ltd', 'Draft One', 'pharmaceutical', 'draft')"
            ))
            conn.execute(sqlalchemy.text(
                "INSERT INTO pharma_company_sources "
                "(id, company_id, provider, source_record_id, source_url, source_title, retrieved_at) "
                "VALUES ('source-1', 'draft-1', 'registry', 'rec-1', "
                "'https://registry.example/1', 'Registry record', CURRENT_TIMESTAMP)"
            ))

    def tearDown(self):
        self.engine.dispose()

    def test_admin_dependency_is_required(self):
        route = next(r for r in self.router.routes if r.path.endswith("/review-decisions"))
        self.assertIn(self.require_admin, [d.call for d in route.dependant.dependencies])

    def test_decision_appends_history_without_verifying_or_publishing(self):
        body = CompanyReviewDecisionBody(
            decision="needs_more_evidence",
            rationale="The registry extract does not establish the full legal entity.",
            source_ids=["source-1"],
        )
        result = asyncio.run(self.post(company_id="draft-1", body=body, admin={"id": 73}))
        self.assertFalse(result["verification_status_changed"])
        self.assertFalse(result["publication_status_changed"])
        history = asyncio.run(self.get(company_id="draft-1", admin={"id": 73}))
        self.assertEqual(history["total"], 1)
        self.assertEqual(history["integrity"], "valid")
        self.assertEqual(history["items"][0]["source_ids"], ["source-1"])

        with self.engine.connect() as conn:
            status = conn.execute(sqlalchemy.text(
                "SELECT publication_status FROM pharma_companies WHERE id='draft-1'"
            )).scalar_one()
            events = conn.execute(sqlalchemy.text(
                "SELECT COUNT(*) FROM pharma_company_events WHERE event_type='review_decision_recorded'"
            )).scalar_one()
        self.assertEqual(status, "draft")
        self.assertEqual(events, 1)

    def test_multiple_decisions_are_append_only_and_hash_chained(self):
        for decision in ("needs_more_evidence", "reviewed_unverified"):
            body = CompanyReviewDecisionBody(
                decision=decision,
                rationale="The available record is insufficient for verification.",
            )
            asyncio.run(self.post(company_id="draft-1", body=body, admin={"id": 73}))
        history = asyncio.run(self.get(company_id="draft-1", admin={"id": 73}))
        self.assertEqual(history["total"], 2)
        self.assertEqual(history["integrity"], "valid")
        self.assertNotEqual(history["items"][0]["event_hash"], history["items"][1]["event_hash"])

    def test_source_must_belong_to_same_candidate(self):
        body = CompanyReviewDecisionBody(
            decision="evidence_conflict",
            rationale="The cited evidence appears to describe another entity.",
            source_ids=["missing-source"],
        )
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(self.post(company_id="draft-1", body=body, admin={"id": 73}))
        self.assertEqual(raised.exception.status_code, 422)

    def test_unsupported_verification_decision_is_rejected(self):
        body = CompanyReviewDecisionBody(
            decision="verified",
            rationale="This should not be accepted as a verification action.",
        )
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(self.post(company_id="draft-1", body=body, admin={"id": 73}))
        self.assertEqual(raised.exception.status_code, 422)

    def test_non_draft_candidate_cannot_receive_review_decision(self):
        with self.engine.begin() as conn:
            conn.execute(sqlalchemy.text(
                "UPDATE pharma_companies SET publication_status='published' WHERE id='draft-1'"
            ))
        body = CompanyReviewDecisionBody(
            decision="reviewed_unverified",
            rationale="Existing published record requires a separate review process.",
        )
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(self.post(company_id="draft-1", body=body, admin={"id": 73}))
        self.assertEqual(raised.exception.status_code, 409)

    def test_history_detects_modified_rationale(self):
        body = CompanyReviewDecisionBody(
            decision="reviewed_unverified",
            rationale="The source does not establish the legal identity.",
        )
        asyncio.run(self.post(company_id="draft-1", body=body, admin={"id": 73}))
        with self.engine.begin() as conn:
            conn.execute(sqlalchemy.text(
                "UPDATE pharma_company_review_decisions SET rationale='tampered' WHERE company_id='draft-1'"
            ))
        history = asyncio.run(self.get(company_id="draft-1", admin={"id": 73}))
        self.assertEqual(history["integrity"], "check_required")


if __name__ == "__main__":
    unittest.main()

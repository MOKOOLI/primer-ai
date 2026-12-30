"""Admin-only append-only review decisions for pharma company evidence candidates.

Review decisions annotate evidence state only. They never verify claims, publish records,
or modify company identity fields. The hash chain detects accidental edits to the review log;
it is not a substitute for database access controls or external tamper-proof storage.
"""
from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import json
import uuid

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
import sqlalchemy
from starlette.concurrency import run_in_threadpool


DECISIONS = frozenset({
    "needs_more_evidence",
    "identity_not_established",
    "evidence_conflict",
    "reviewed_unverified",
    "out_of_scope",
})


class CompanyReviewDecisionBody(BaseModel):
    model_config = ConfigDict(extra="forbid")

    decision: str = Field(min_length=1, max_length=40)
    rationale: str = Field(min_length=10, max_length=1200)
    source_ids: list[str] = Field(default_factory=list, max_length=10)


def _event_hash(payload: dict) -> str:
    encoded = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def create_company_review_router(*, engine, require_admin):
    router = APIRouter(prefix="/companies/admin", tags=["Pharma Company Evidence Review"])

    @router.post("/{company_id}/review-decisions")
    async def record_review_decision(
        company_id: str,
        body: CompanyReviewDecisionBody,
        admin=Depends(require_admin),
    ):
        if body.decision not in DECISIONS:
            raise HTTPException(status_code=422, detail="Unsupported review decision")
        actor_id = admin.get("id") if isinstance(admin, dict) else None
        if not isinstance(actor_id, int) or isinstance(actor_id, bool) or actor_id <= 0:
            raise HTTPException(status_code=403, detail="Administrator identity is unavailable")
        rationale = " ".join(body.rationale.split()).strip()
        if len(rationale) < 10:
            raise HTTPException(status_code=422, detail="Review rationale must contain at least 10 characters")
        source_ids = list(dict.fromkeys(body.source_ids))

        def write_decision():
            now = datetime.now(timezone.utc).isoformat()
            event_id = str(uuid.uuid4())
            with engine.begin() as connection:
                company = connection.execute(sqlalchemy.text(
                    "SELECT id, publication_status FROM pharma_companies WHERE id = :id"
                ), {"id": company_id}).mappings().first()
                if not company:
                    raise HTTPException(status_code=404, detail="Company candidate not found")
                if company["publication_status"] != "draft":
                    raise HTTPException(status_code=409, detail="Only draft candidates can receive evidence-review annotations")
                valid_sources = set()
                if source_ids:
                    rows = connection.execute(sqlalchemy.text(
                        "SELECT id FROM pharma_company_sources WHERE company_id = :company_id "
                        "AND id IN :source_ids"
                    ).bindparams(sqlalchemy.bindparam("source_ids", expanding=True)),
                        {"company_id": company_id, "source_ids": source_ids}).scalars().all()
                    valid_sources = set(rows)
                    if valid_sources != set(source_ids):
                        raise HTTPException(status_code=422, detail="Every evidence source must belong to this company candidate")

                previous = connection.execute(sqlalchemy.text(
                    "SELECT event_hash FROM pharma_company_review_decisions "
                    "WHERE company_id = :company_id ORDER BY created_at DESC, id DESC LIMIT 1"
                ), {"company_id": company_id}).scalar()
                payload = {
                    "id": event_id,
                    "company_id": company_id,
                    "reviewer_user_id": actor_id,
                    "decision": body.decision,
                    "rationale": rationale,
                    "source_ids": source_ids,
                    "created_at": now,
                    "previous_hash": previous or "",
                }
                digest = _event_hash(payload)
                connection.execute(sqlalchemy.text(
                    "INSERT INTO pharma_company_review_decisions "
                    "(id, company_id, reviewer_user_id, decision, rationale, source_ids_json, "
                    "created_at, previous_hash, event_hash) "
                    "VALUES (:id, :company_id, :reviewer_user_id, :decision, :rationale, "
                    ":source_ids_json, :created_at, :previous_hash, :event_hash)"
                ), {
                    **payload,
                    "source_ids_json": json.dumps(source_ids, separators=(",", ":")),
                    "previous_hash": previous or "",
                    "event_hash": digest,
                })
                connection.execute(sqlalchemy.text(
                    "INSERT INTO pharma_company_events "
                    "(id, company_id, event_type, source_id, observed_at, details) "
                    "VALUES (:id, :company_id, 'review_decision_recorded', :source_id, :observed_at, :details)"
                ), {
                    "id": str(uuid.uuid4()),
                    "company_id": company_id,
                    "source_id": source_ids[0] if source_ids else None,
                    "observed_at": now,
                    "details": json.dumps({
                        "review_decision_id": event_id,
                        "reviewer_user_id": actor_id,
                        "decision": body.decision,
                        "evidence_source_count": len(source_ids),
                        "verification_unchanged": True,
                        "publication_unchanged": True,
                    }, sort_keys=True, separators=(",", ":")),
                })
            return {
                "id": event_id,
                "company_id": company_id,
                "decision": body.decision,
                "rationale": rationale,
                "source_ids": source_ids,
                "created_at": now,
                "event_hash": digest,
                "verification_status_changed": False,
                "publication_status_changed": False,
            }

        return await run_in_threadpool(write_decision)

    @router.get("/{company_id}/review-history")
    async def get_review_history(company_id: str, admin=Depends(require_admin)):
        def load_history():
            with engine.connect() as connection:
                company = connection.execute(sqlalchemy.text(
                    "SELECT id FROM pharma_companies WHERE id = :id"
                ), {"id": company_id}).first()
                if not company:
                    raise HTTPException(status_code=404, detail="Company candidate not found")
                rows = connection.execute(sqlalchemy.text(
                    "SELECT id, company_id, reviewer_user_id, decision, rationale, source_ids_json, "
                    "created_at, previous_hash, event_hash FROM pharma_company_review_decisions "
                    "WHERE company_id = :company_id ORDER BY created_at ASC, id ASC"
                ), {"company_id": company_id}).mappings().all()

            items = []
            previous = ""
            chain_valid = True
            for row in rows:
                item = dict(row)
                try:
                    source_ids = json.loads(item.pop("source_ids_json") or "[]")
                except (TypeError, ValueError):
                    source_ids = []
                    chain_valid = False
                expected_previous = item.get("previous_hash") or ""
                payload = {
                    "id": item["id"],
                    "company_id": item["company_id"],
                    "reviewer_user_id": item["reviewer_user_id"],
                    "decision": item["decision"],
                    "rationale": item["rationale"],
                    "source_ids": source_ids,
                    "created_at": item["created_at"],
                    "previous_hash": expected_previous,
                }
                if expected_previous != previous or _event_hash(payload) != item["event_hash"]:
                    chain_valid = False
                previous = item["event_hash"]
                item["source_ids"] = source_ids
                items.append(item)
            return {
                "company_id": company_id,
                "items": items,
                "total": len(items),
                "integrity": "valid" if chain_valid else "check_required",
                "notice": "Review annotations do not verify legal identity or authorize publication.",
            }

        return await run_in_threadpool(load_history)

    return router

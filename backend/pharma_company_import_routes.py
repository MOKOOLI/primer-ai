"""Admin-only endpoint for creating draft pharma-company evidence candidates.

No public route can publish a company. The importer records provenance and an
audit event, while publication remains a separate human-review decision.
"""
from __future__ import annotations

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from urllib.parse import urlsplit
import sqlalchemy
from sqlalchemy.exc import IntegrityError
from starlette.concurrency import run_in_threadpool

from pharma_company_import import (
    CompanyImportCandidate,
    CompanyImportConflict,
    CompanyImportValidationError,
    import_company_candidate,
)
from pharma_helpers import _uid
from pharma_company_evidence_policy import assess_evidence_source


def _safe_https_url(value):
    if not isinstance(value, str) or len(value) > 2048:
        return None
    try:
        parsed = urlsplit(value.strip())
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            return None
        return value.strip()
    except ValueError:
        return None


class CompanyImportBody(BaseModel):
    model_config = ConfigDict(extra="forbid")

    slug: str = Field(min_length=1, max_length=180, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    legal_name: str = Field(min_length=1, max_length=300)
    display_name: str = Field(min_length=1, max_length=300)
    company_type: str = Field(min_length=2, max_length=48, pattern=r"^[a-z][a-z0-9_-]{1,47}$")
    country_code: str | None = Field(default=None, pattern=r"^[A-Za-z]{2}$")
    website_url: str | None = Field(default=None, max_length=2048)
    provider: str = Field(min_length=1, max_length=100)
    source_record_id: str = Field(min_length=1, max_length=240)
    source_url: str = Field(min_length=1, max_length=2048)
    source_title: str = Field(min_length=1, max_length=500)
    retrieved_at: datetime
    content_hash: str = Field(pattern=r"^[a-f0-9]{64}$")
    license_note: str = Field(default="", max_length=1000)


def create_company_import_router(*, engine, require_admin):
    router = APIRouter(prefix="/companies/admin", tags=["Pharma Company Import"])

    @router.get("/candidates")
    async def list_draft_candidates(limit: int = 50, offset: int = 0, admin=Depends(require_admin)):
        """List draft-only company candidates and source metadata for admin review."""
        if limit < 1 or limit > 100 or offset < 0 or offset > 10000:
            raise HTTPException(status_code=422, detail="limit must be 1-100 and offset 0-10000")

        def load_candidates():
            with engine.connect() as connection:
                total = connection.execute(sqlalchemy.text(
                    "SELECT COUNT(*) FROM pharma_companies WHERE publication_status = 'draft'"
                )).scalar_one()
                rows = connection.execute(sqlalchemy.text(
                    "SELECT c.id AS company_id, c.slug, c.legal_name, c.display_name, "
                    "c.country_code, c.company_type, c.website_url, c.created_at, "
                    "s.id AS source_id, s.provider, s.source_record_id, s.source_url, "
                    "s.source_title, s.retrieved_at, s.content_hash, s.license_note "
                    "FROM (SELECT id, created_at FROM pharma_companies "
                    "WHERE publication_status = 'draft' ORDER BY created_at DESC "
                    "LIMIT :limit OFFSET :offset) page "
                    "JOIN pharma_companies c ON c.id = page.id "
                    "LEFT JOIN pharma_company_sources s ON s.company_id = c.id "
                    "ORDER BY page.created_at DESC, s.retrieved_at DESC"
                ), {"limit": limit, "offset": offset}).mappings().all()

            items = {}
            for row in rows:
                value = dict(row)
                company_id = value["company_id"]
                item = items.setdefault(company_id, {
                    "id": company_id, "slug": value["slug"],
                    "legal_name": value["legal_name"], "display_name": value["display_name"],
                    "country_code": value["country_code"], "company_type": value["company_type"],
                    "website_url": _safe_https_url(value["website_url"]), "created_at": value["created_at"],
                    "publication_status": "draft", "sources": [],
                })
                if value.get("source_id"):
                    item["sources"].append({
                        "id": value["source_id"], "provider": value["provider"],
                        "source_record_id": value["source_record_id"], "source_url": _safe_https_url(value["source_url"]),
                        "source_title": value["source_title"], "retrieved_at": value["retrieved_at"],
                        "content_hash": value["content_hash"], "license_note": value["license_note"],
                        "evidence_assessment": assess_evidence_source(value["source_url"]),
                    })
            return {"items": list(items.values()), "total": int(total or 0),
                    "limit": limit, "offset": offset,
                    "notice": "Draft records only. This endpoint cannot publish or verify companies."}

        return await run_in_threadpool(load_candidates)
    @router.post("/import-candidate")
    async def import_candidate(body: CompanyImportBody, admin=Depends(require_admin)):
        try:
            candidate = CompanyImportCandidate(**body.model_dump())
            result = await run_in_threadpool(
                import_company_candidate,
                engine,
                candidate,
                actor_id=_uid(admin),
            )
            return result
        except CompanyImportValidationError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        except CompanyImportConflict as exc:
            raise HTTPException(status_code=409, detail=str(exc)) from exc
        except IntegrityError as exc:
            raise HTTPException(
                status_code=409,
                detail="Company candidate conflicts with an existing record; review the exact entity and source keys.",
            ) from exc

    return router

"""Admin-only endpoint for creating draft pharma-company evidence candidates.

No public route can publish a company. The importer records provenance and an
audit event, while publication remains a separate human-review decision.
"""
from __future__ import annotations

from datetime import datetime
import re

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy.exc import IntegrityError
from starlette.concurrency import run_in_threadpool

from pharma_company_import import (
    CompanyImportCandidate,
    CompanyImportConflict,
    CompanyImportValidationError,
    import_company_candidate,
)
from pharma_helpers import _uid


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

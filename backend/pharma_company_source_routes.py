"""Authenticated, read-only discovery routes for official pharma evidence sources.

These endpoints return candidate records only. They never create, merge, verify or
publish company records. User-scoped external calls respect BioAIFlow private mode
through the existing egress ledger.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from pharma_company_connectors import CompanySourceError, PharmaCompanyConnectors


def create_company_source_router(get_current_user, egress=None, limiter=None, connectors=None):
    router = APIRouter(prefix="/api/companies/sources", tags=["Pharma Company Evidence Discovery"])
    connectors = connectors or PharmaCompanyConnectors(egress=egress, minimum_interval=1.0)

    async def bind_egress_user(user=Depends(get_current_user)):
        if egress is not None:
            egress.CURRENT_USER.set(user)
        return user

    def rate_limit(endpoint):
        return limiter.limit("12/minute")(endpoint) if limiter is not None else endpoint

    @router.get("/clinical-trials")
    @rate_limit
    async def clinical_trials(
        request: Request,
        q: str = Query(..., min_length=2, max_length=100),
        page_size: int = Query(20, ge=1, le=20),
        cursor: str | None = Query(default=None, max_length=500),
        user=Depends(bind_egress_user),
    ):
        try:
            return await connectors.clinical_trials_sponsor_search(q, page_size, cursor)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        except CompanySourceError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

    @router.get("/europe-pmc")
    @rate_limit
    async def europe_pmc(
        request: Request,
        q: str = Query(..., min_length=2, max_length=100),
        page_size: int = Query(20, ge=1, le=20),
        cursor: str | None = Query(default=None, max_length=500),
        user=Depends(bind_egress_user),
    ):
        try:
            return await connectors.europe_pmc_affiliation_search(q, page_size, cursor)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        except CompanySourceError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

    @router.get("/openfda")
    @rate_limit
    async def openfda(
        request: Request,
        q: str = Query(..., min_length=2, max_length=100),
        page_size: int = Query(20, ge=1, le=20),
        cursor: int = Query(0, ge=0, le=2500),
        user=Depends(bind_egress_user),
    ):
        try:
            return await connectors.openfda_manufacturer_search(q, page_size, cursor)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        except CompanySourceError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

    return router

"""Federated research data routes: drugs, targets, catalog, docking, structures.

Provenance (provider, license, retrieved_at) must stay on every public record.
Docking remains opt-in, bounded, and non-persisted.
"""
from __future__ import annotations

import asyncio
import hashlib  # <--- این خط اضافه شد
import time
import json
import logging
import re
from datetime import datetime, timezone
from typing import Any, Literal, Optional
from urllib.parse import quote

import requests
import sqlalchemy
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import ValidationError
from starlette.concurrency import run_in_threadpool

from pharma_constants import (
    SOURCE_INFO,
    CATALOG_SOURCES,
    CACHE_TTL,
    CATALOG_CACHE_TTL,
    CHEMBL_RE,
    ENSG_RE,
    Q_SEARCH,
    Q_CATALOG_SEARCH,
    Q_TARGET_PATHWAYS,
    Q_TARGET_PROTEINS,
    Q_TARGET_ASSOCIATIONS,
    OT_DRUG_URL,
    OT_TARGET_URL,
)
from pharma_helpers import _iso, _row
from pharma_normalize import (
    UpstreamError,
    _external_json,
    _ot_query,
    normalize_catalog_search,
    normalize_clinical_trials,
    normalize_publications,
    normalize_reactome,
    normalize_search,
    normalize_pathways,
    normalize_target_associations,
)
from pharma_schemas import DockingRequest
from pharma_structures import load_experimental_structure
from pharma_evidence import load_chembl_activities, load_clinical_study, search_clinical_trials
from pharma_evidence_quality import assess_chembl_activity, assess_clinical_study
from pharma_discovery import load_compound_profile, search_uniprot_structures
from pharma_molecule import load_pubchem_structure, PubChemNotFound, PubChemUnavailable
from pharma_docking import (
    docking_status,
    run_docking,
    DockingDisabled,
    DockingUnavailable,
    DockingBusy,
    DockingTimedOut,
    DockingFailed,
)
from pharma_intelligence import lookup_fda, lookup_ema, lookup_pubchem
from pharma_patents import lookup_epo_publication, lookup_epo_simple_family
from pharma_regulatory import (lookup_fda_labels, lookup_fda_approvals, RegulatorySourceUnavailable, get_dailymed_history, compare_dailymed_versions, RegulatoryRecordNotFound, RegulatoryVersionUnavailable)
from pharma_observability import docking_event, upstream_event
from pharma_ema import DATASETS as EMA_DATASETS, EMA_CACHE_TTL, fetch_ema_dataset, search_ema_records
from pharma_dossier import build_intelligence_dossier
from pharma_target_prioritization import rank_targets_for_disease

log = logging.getLogger("primerai.pharma")


def register_research_routes(
    router: APIRouter,
    *,
    get_current_user,
    cached,
    load_drug,
    egress=None,
):
    """Attach federated research routes onto the access-gated router."""
    async def external_call(fn, provider, operation, *args):
        if egress is not None:
            return await egress.run_external(fn, provider, operation, args)
        return await run_in_threadpool(fn, *args)
    # ------------------------------------------------------- source data
    @router.get("/sources")
    async def sources():
        return {**SOURCE_INFO, "catalog": CATALOG_SOURCES}

    @router.get("/docking/status")
    async def get_docking_status(user=Depends(get_current_user)):
        status = docking_status()
        docking_event(phase="status", ok=bool(status.get("ready")))
        return status

    @router.post("/docking/run")
    async def dock_prepared_inputs(request: Request, user=Depends(get_current_user)):
        if not docking_status()["ready"]:
            raise HTTPException(503, "Docking is disabled or the engine is unavailable")
        # Do not let automatic body parsing buffer an unbounded upload.
        max_body = 2_600_000
        declared = request.headers.get("content-length", "")
        if declared.isdigit() and int(declared) > max_body:
            raise HTTPException(413, "Docking request exceeds the size limit")
        chunks, total = [], 0
        async for chunk in request.stream():
            total += len(chunk)
            if total > max_body:
                raise HTTPException(413, "Docking request exceeds the size limit")
            chunks.append(chunk)
        try:
            body = json.loads(b"".join(chunks))
            req = DockingRequest(**body) if isinstance(body, dict) else None
            if req is None:
                raise ValueError("Expected a JSON object")
        except (ValueError, TypeError, ValidationError) as exc:
            raise HTTPException(422, "Invalid docking request") from exc
        payload = req.model_dump() if hasattr(req, "model_dump") else req.dict()
        docking_event(phase="run_start", seed=payload.get("seed"), poses=payload.get("num_poses"))
        _t0 = time.perf_counter()
        try:
            result = await run_in_threadpool(run_docking, payload)
            docking_event(phase="run_done", ok=True, duration_ms=int((time.perf_counter()-_t0)*1000),
                           seed=payload.get("seed"), poses=len(result.get("scores") or []))
            return result
        except ValueError as exc:
            docking_event(phase="run_fail", ok=False, error_type="ValueError", error=str(exc))
            raise HTTPException(422, str(exc)) from exc
        except DockingDisabled as exc:
            docking_event(phase="run_fail", ok=False, error_type="DockingDisabled", error=str(exc))
            raise HTTPException(503, "Docking is disabled by the server administrator") from exc
        except DockingUnavailable as exc:
            docking_event(phase="run_fail", ok=False, error_type="DockingUnavailable", error=str(exc))
            raise HTTPException(503, "Docking engine or worker is unavailable") from exc
        except DockingBusy as exc:
            docking_event(phase="run_fail", ok=False, error_type="DockingBusy", error=str(exc))
            raise HTTPException(429, "The docking worker is busy; try later") from exc
        except DockingTimedOut as exc:
            docking_event(phase="run_fail", ok=False, error_type="DockingTimedOut", error=str(exc))
            raise HTTPException(504, "Docking timed out; reduce the search complexity") from exc
        except DockingFailed as exc:
            docking_event(phase="run_fail", ok=False, error_type="DockingFailed", error=str(exc))
            raise HTTPException(422, "Docking failed; check prepared PDBQT files and box") from exc

    @router.get("/structures/{pdb_id}")
    async def experimental_structure(pdb_id: str, user=Depends(get_current_user)):
        """Retrieve a user-selected experimental PDB entry; no drug match is inferred."""
        try:
            return await external_call(load_experimental_structure, "RCSB", "experimental_structure", pdb_id)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except LookupError as exc:
            raise HTTPException(404, "PDB structure not found") from exc
        except RuntimeError as exc:
            upstream_event(provider="RCSB", operation="structure", ok=False, error=str(exc))
            raise HTTPException(502, "Structure source unavailable or file exceeds size limit") from exc

    @router.get("/drugs/{chembl_id}/activities")
    async def drug_activities(chembl_id: str, assay_type: Literal["A", "T", "P", "B", "F"] = "A",
                              offset: int = Query(0, ge=0, le=10000), user=Depends(get_current_user)):
        try:
            return await external_call(load_chembl_activities, "ChEMBL", "activities", chembl_id, assay_type, offset)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except LookupError as exc:
            raise HTTPException(404, "ChEMBL record not found") from exc
        except RuntimeError as exc:
            upstream_event(provider="ChEMBL", operation="activities", ok=False, error=str(exc))
            raise HTTPException(502, "ChEMBL activity data unavailable") from exc

    @router.get("/drugs/{chembl_id}/compound-profile")
    async def compound_profile(chembl_id: str, user=Depends(get_current_user)):
        try:
            return await external_call(load_compound_profile, "ChEMBL", "compound_profile", chembl_id)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except LookupError as exc:
            raise HTTPException(404, "ChEMBL molecule not found") from exc
        except RuntimeError as exc:
            upstream_event(provider="ChEMBL", operation="compound_profile", ok=False, error=str(exc))
            raise HTTPException(502, "ChEMBL molecule data unavailable") from exc

    @router.get("/compounds/structure")
    async def compound_structure(smiles: str = Query(..., min_length=1, max_length=2000),
                                 user=Depends(get_current_user)):
        """Return source-linked 2D depiction and an optional computed PubChem 3D conformer."""
        try:
            return await external_call(load_pubchem_structure, "PubChem", "compound_structure", smiles)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except PubChemNotFound as exc:
            raise HTTPException(404, "No PubChem compound matched this SMILES") from exc
        except PubChemUnavailable as exc:
            upstream_event(provider="PubChem", operation="compound_structure", ok=False, error=str(exc))
            raise HTTPException(502, "PubChem structure data is temporarily unavailable") from exc

    @router.get("/structure-search")
    async def structure_search(uniprot: str = Query(..., min_length=6, max_length=10),
                               user=Depends(get_current_user)):
        try:
            return await external_call(search_uniprot_structures, "RCSB", "structure_search", uniprot)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except RuntimeError as exc:
            upstream_event(provider="RCSB", operation="structure_search", ok=False, error=str(exc))
            raise HTTPException(502, "RCSB structure search unavailable") from exc

    @router.get("/targets/{ensembl_id}/proteins")
    async def target_proteins(ensembl_id: str, user=Depends(get_current_user)):
        eid = ensembl_id.strip()
        if not ENSG_RE.fullmatch(eid):
            raise HTTPException(422, "Target ID must be an Ensembl gene ID")
        result, ts = await cached(f"target-proteins:{eid}",
                                  lambda: _ot_query(Q_TARGET_PROTEINS, {"id": eid}),
                                  CATALOG_CACHE_TTL)
        target = result.get("target")
        if not target or target.get("id") != eid:
            raise HTTPException(404, "Target not found")
        valid = []
        seen = set()
        for row in target.get("proteinIds") or []:
            if not isinstance(row, dict):
                continue
            identifier, source = str(row.get("id") or "").upper(), row.get("source") or ""
            if source not in {"uniprot_swissprot", "uniprot_trembl"} or not re.fullmatch(r"[A-Z0-9]{6,10}", identifier):
                continue
            if (identifier, source) not in seen:
                seen.add((identifier, source))
                valid.append({"id": identifier, "source": source})
        valid.sort(key=lambda item: (item["source"] != "uniprot_swissprot", item["id"]))
        return {"target_id": eid, "symbol": target.get("approvedSymbol") or "",
                "proteins": valid[:30], "truncated": len(valid) > 30,
                "source_url": OT_TARGET_URL.format(id=eid), "retrieved_at": _iso(ts)}

    @router.get("/evidence/assessment/clinical/{nct_id}")
    async def assess_clinical_evidence(nct_id: str, user=Depends(get_current_user)):
        """Assess registry-record completeness; this is not a clinical evidence grade."""
        try:
            study = await external_call(load_clinical_study, "ClinicalTrials.gov", "evidence_assessment", nct_id)
            return assess_clinical_study(study)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except LookupError as exc:
            raise HTTPException(404, "Clinical study not found") from exc
        except RuntimeError as exc:
            upstream_event(provider="ClinicalTrials.gov", operation="evidence_assessment", ok=False, error=str(exc))
            raise HTTPException(502, "Clinical study data unavailable") from exc

    @router.get("/evidence/assessment/chembl/{chembl_id}")
    async def assess_chembl_evidence(
        chembl_id: str,
        assay_type: Literal["A", "T", "P", "B", "F"] = "A",
        offset: int = Query(0, ge=0, le=10000),
        user=Depends(get_current_user),
    ):
        """Assess assay-record metadata quality without ranking biological potency."""
        try:
            payload = await external_call(load_chembl_activities, "ChEMBL", "evidence_assessment", chembl_id, assay_type, offset)
            return assess_chembl_activity(payload)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except LookupError as exc:
            raise HTTPException(404, "ChEMBL record not found") from exc
        except RuntimeError as exc:
            upstream_event(provider="ChEMBL", operation="evidence_assessment", ok=False, error=str(exc))
            raise HTTPException(502, "ChEMBL activity data unavailable") from exc

    @router.get("/clinical-studies/{nct_id}")
    async def clinical_study(nct_id: str, user=Depends(get_current_user)):
        try:
            return await external_call(load_clinical_study, "ClinicalTrials.gov", "clinical_study", nct_id)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except LookupError as exc:
            raise HTTPException(404, "Clinical study not found") from exc
        except RuntimeError as exc:
            upstream_event(provider="ClinicalTrials.gov", operation="study", ok=False, error=str(exc))
            raise HTTPException(502, "Clinical study data unavailable") from exc

    @router.get("/drugs/search")
    async def search_drugs(q: str = Query(..., min_length=2, max_length=80), user=Depends(get_current_user)):
        term = re.sub(r"\s+", " ", q).strip()
        if CHEMBL_RE.match(term.upper()):
            drug, ts = await load_drug(term)
            return {"items": [{"id": drug["id"], "name": drug["name"], "description": drug["description"][:400]}],
                    "retrieved_at": _iso(ts), "source": SOURCE_INFO}
        items, ts = await cached(f"search:{term.lower()}", lambda: normalize_search(_ot_query(Q_SEARCH, {"q": term})))
        return {"items": items, "retrieved_at": _iso(ts), "source": SOURCE_INFO}

    @router.get("/drugs/{chembl_id}")
    async def drug_detail(chembl_id: str, user=Depends(get_current_user)):
        drug, ts = await load_drug(chembl_id)
        return {"drug": drug, "retrieved_at": _iso(ts), "source": SOURCE_INFO}

    @router.get("/targets/{ensembl_id}/pathways")
    async def target_pathways(ensembl_id: str, user=Depends(get_current_user)):
        eid = ensembl_id.strip()
        if not ENSG_RE.match(eid):
            raise HTTPException(422, "Target ID must be an Ensembl gene ID such as ENSG00000113161")
        data, ts = await cached(f"pathways:{eid}", lambda: normalize_pathways(_ot_query(Q_TARGET_PATHWAYS, {"id": eid})))
        if not data:
            raise HTTPException(404, "Target not found in Open Targets")
        return {"target": data, "retrieved_at": _iso(ts), "source": SOURCE_INFO}

    @router.get("/targets/{ensembl_id}/associations")
    async def target_associations(ensembl_id: str, user=Depends(get_current_user)):
        eid = ensembl_id.strip()
        if not ENSG_RE.match(eid):
            raise HTTPException(422, "Target ID must be an Ensembl gene ID")
        raw, ts = await cached(
            f"target-associations:{eid}",
            lambda: _ot_query(Q_TARGET_ASSOCIATIONS, {"id": eid}),
            CATALOG_CACHE_TTL,
        )
        target = raw.get("target")
        if not target:
            raise HTTPException(404, "Target not found")
        return {
            "target": target,
            "retrieved_at": _iso(ts),
            "source": SOURCE_INFO,
            "score_method": "https://platform-docs.opentargets.org/associations",
            "note": "Association scores are not probabilities, treatment recommendations, or drug efficacy.",
        }


    @router.get("/intelligence/targets/association-ranking")
    async def target_association_ranking(
        disease_id: str = Query(..., min_length=2, max_length=80),
        target_ids: list[str] = Query(...),
        user=Depends(get_current_user),
    ):
        """Rank a bounded target set by exact Open Targets disease association scores."""
        disease = disease_id.strip()
        identifiers = list(dict.fromkeys(str(value).strip().upper() for value in target_ids))
        if not re.fullmatch(r"[A-Z][A-Z0-9_:-]{1,79}", disease):
            raise HTTPException(422, "disease_id must be a stable biomedical disease identifier.")
        if len(identifiers) < 2 or len(identifiers) > 20:
            raise HTTPException(422, "Provide between 2 and 20 unique Ensembl target identifiers.")
        if any(not ENSG_RE.fullmatch(value) for value in identifiers):
            raise HTTPException(422, "Every target_id must be a valid Ensembl gene identifier.")

        semaphore = asyncio.Semaphore(4)

        async def retrieve_target(target_identifier: str):
            try:
                async with semaphore:
                    raw, retrieved_ts = await cached(
                        f"target-associations:{target_identifier}",
                        lambda: _ot_query(Q_TARGET_ASSOCIATIONS, {"id": target_identifier}),
                        CATALOG_CACHE_TTL,
                    )
                record = normalize_target_associations(raw)
                if record:
                    retrieved_at = _iso(retrieved_ts)
                    for association in record.get("associated_diseases") or []:
                        association["retrieved_at"] = retrieved_at
                return {
                    "target_id": target_identifier,
                    "status": "available",
                    "record": record,
                }
            except HTTPException as exc:
                if exc.status_code in (403, 503):
                    raise
                return {"target_id": target_identifier, "status": "failed", "error": "request_blocked"}
            except Exception as exc:
                log.warning("Target association ranking source failed: %s", exc.__class__.__name__)
                return {"target_id": target_identifier, "status": "failed",
                        "error": exc.__class__.__name__}

        records = await asyncio.gather(*(retrieve_target(value) for value in identifiers))
        result = rank_targets_for_disease(records, disease_id=disease)
        result["requested_target_count"] = len(identifiers)
        result["retrieved_target_count"] = sum(item.get("status") == "available" for item in records)
        result["source"] = SOURCE_INFO
        return result

    @router.get("/intelligence/dossier")
    async def pharma_intelligence_dossier(
        target_id: str = Query("", max_length=32),
        compound_id: str = Query("", max_length=32),
        trial_ids: list[str] = Query(default=[]),
        research_question: str = Query("", max_length=300),
        user=Depends(get_current_user),
    ):
        """Build a partial, provenance-preserving graph from explicitly selected source records."""
        target_id = target_id.strip().upper()
        compound_id = compound_id.strip().upper()
        trial_ids = list(dict.fromkeys(str(item).strip().upper() for item in trial_ids if str(item).strip()))
        if len(trial_ids) > 10:
            raise HTTPException(422, "At most 10 trial identifiers may be requested.")
        if target_id and not ENSG_RE.fullmatch(target_id):
            raise HTTPException(422, "target_id must be a valid Ensembl gene identifier.")
        if compound_id and not CHEMBL_RE.fullmatch(compound_id):
            raise HTTPException(422, "compound_id must be a valid ChEMBL identifier.")
        if any(not re.fullmatch(r"NCT\d{8}", item) for item in trial_ids):
            raise HTTPException(422, "trial_ids must contain valid NCT identifiers.")
        if not (target_id or compound_id or trial_ids or research_question.strip()):
            raise HTTPException(422, "Provide a target, compound, trial identifier or research question.")
        source_status = {
            key: {"status": "not_requested"}
            for key in ("open_targets", "chembl", "clinical_trials", "europe_pmc", "pubchem")
        }
        target = drug = compound = activities = None
        trials, publications = [], []

        async def safe_source(key, provider, operation, fn, *args):
            try:
                record = await external_call(fn, provider, operation, *args)
                source_status[key] = {"status": "available", "record": record}
                return record
            except HTTPException:
                # Privacy-mode and privacy-setting failures are policy decisions,
                # not ordinary upstream gaps. Preserve their HTTP status for the client.
                raise
            except Exception as exc:
                log.warning("Pharma dossier source %s failed: %s", key, exc.__class__.__name__)
                source_status[key] = {"status": "failed", "error": exc.__class__.__name__}
                return None

        async def safe_async_source(key, operation, fn):
            try:
                record = await fn()
                source_status[key] = {"status": "available", "record": record}
                return record
            except HTTPException:
                # Privacy-mode and privacy-setting failures are policy decisions,
                # not ordinary upstream gaps. Preserve their HTTP status for the client.
                raise
            except Exception as exc:
                log.warning("Pharma dossier source %s failed: %s", key, exc.__class__.__name__)
                source_status[key] = {"status": "failed", "error": exc.__class__.__name__}
                return None

        jobs = []
        job_keys = []
        if target_id:
            def fetch_target_context():
                pathway_record = None
                association_record = None
                protein_record = None
                pathway_error = association_error = protein_error = None
                try:
                    pathway_record = normalize_pathways(
                        _ot_query(Q_TARGET_PATHWAYS, {"id": target_id})
                    )
                except Exception as exc:
                    pathway_error = exc.__class__.__name__
                try:
                    association_record = normalize_target_associations(
                        _ot_query(Q_TARGET_ASSOCIATIONS, {"id": target_id})
                    )
                except Exception as exc:
                    association_error = exc.__class__.__name__
                try:
                    candidate_proteins = _ot_query(Q_TARGET_PROTEINS, {"id": target_id})
                    protein_target = (candidate_proteins or {}).get("target") or {}
                    if protein_target.get("id") == target_id:
                        protein_record = candidate_proteins
                    else:
                        protein_error = "target_identifier_mismatch_or_missing"
                except Exception as exc:
                    protein_error = exc.__class__.__name__
                if pathway_record is None and association_record is None and protein_record is None:
                    raise UpstreamError("Open Targets target context unavailable")
                merged = pathway_record or {
                    "ensembl_id": target_id,
                    "symbol": (association_record or {}).get("symbol") or "",
                    "name": "",
                    "pathways": [],
                }
                if association_record:
                    merged["associated_diseases"] = association_record.get("associated_diseases") or []
                    merged["association_count"] = association_record.get("association_count", 0)
                else:
                    merged["associated_diseases"] = []
                    merged["association_count"] = 0
                protein_target = (protein_record or {}).get("target") or {}
                protein_accessions = []
                for row in protein_target.get("proteinIds") or []:
                    if not isinstance(row, dict):
                        continue
                    accession = str(row.get("id") or "").upper()
                    source = str(row.get("source") or "")
                    if source in {"uniprot_swissprot", "uniprot_trembl"} and re.fullmatch(r"[A-Z0-9]{6,10}", accession):
                        if accession not in {item["accession"] for item in protein_accessions}:
                            protein_accessions.append({"accession": accession, "source": source})
                    if len(protein_accessions) >= 30:
                        break
                merged["protein_accessions"] = protein_accessions
                merged["protein_accessions_truncated"] = len(protein_target.get("proteinIds") or []) > 30
                merged["target_context_status"] = {
                    "pathways": "available" if pathway_record is not None else "failed",
                    "disease_associations": "available" if association_record is not None else "failed",
                    "protein_cross_references": "available" if protein_record is not None else "failed",
                    "pathway_error": pathway_error,
                    "association_error": association_error,
                    "protein_error": protein_error,
                }
                return merged

            jobs.append(safe_source(
                "open_targets", "Open Targets Platform", "intelligence_dossier_target",
                fetch_target_context,
            ))
            job_keys.append("target")
        if compound_id:
            async def fetch_drug():
                record, _ = await load_drug(compound_id)
                return record
            jobs.append(safe_async_source("open_targets", "intelligence_dossier_drug", fetch_drug))
            job_keys.append("drug")
            jobs.append(safe_source("chembl", "ChEMBL", "intelligence_dossier_compound", load_compound_profile, compound_id))
            job_keys.append("compound")
            jobs.append(safe_source("chembl", "ChEMBL", "intelligence_dossier_activities", load_chembl_activities, compound_id, "A", 0))
            job_keys.append("activities")
        for nid in trial_ids:
            jobs.append(safe_source("clinical_trials", "ClinicalTrials.gov", "intelligence_dossier_trial", load_clinical_study, nid))
            job_keys.append("trial")
        if research_question.strip():
            def fetch_publications():
                raw = _external_json(
                    "Europe PMC", "https://www.ebi.ac.uk/europepmc/webservices/rest/search",
                    {"query": research_question.strip()[:300], "format": "json", "pageSize": 25, "resultType": "core"},
                )
                rows = normalize_publications(raw, research_question.strip()[:300])
                retrieved_at = datetime.now(timezone.utc).isoformat()
                for row in rows:
                    row["retrieved_at"] = retrieved_at
                return {
                    "items": rows, "retrieved_at": retrieved_at,
                    "source_url": "https://europepmc.org/search?query=" + quote(research_question.strip()[:300]),
                }
            jobs.append(safe_source("europe_pmc", "Europe PMC", "intelligence_dossier_publications", fetch_publications))
            job_keys.append("publications")

        results = await asyncio.gather(*jobs) if jobs else []
        provider_for = {
            "target": "open_targets", "drug": "open_targets",
            "compound": "chembl", "activities": "chembl",
            "trial": "clinical_trials", "publications": "europe_pmc",
        }
        grouped = {}
        for key, record in zip(job_keys, results):
            grouped.setdefault(provider_for[key], []).append(record)
        for provider, records in grouped.items():
            successful = [record for record in records if record is not None]
            failed = len(records) - len(successful)
            source_status[provider] = {
                "status": "partial" if successful and failed else ("available" if successful else "failed"),
                "record": successful[-1] if successful else None,
                "error": "one_or_more_source_requests_failed" if successful and failed else ("source_request_failed" if not successful else ""),
            }
        for key, record in zip(job_keys, results):
            if key == "target":
                target = record
                if target:
                    target["source_url"] = OT_TARGET_URL.format(id=target_id)
                    target["retrieved_at"] = datetime.now(timezone.utc).isoformat()
                    for pathway in target.get("pathways") or []:
                        if isinstance(pathway, dict):
                            pathway.setdefault("retrieved_at", target["retrieved_at"])
                    for association in target.get("associated_diseases") or []:
                        if isinstance(association, dict):
                            association.setdefault("retrieved_at", target["retrieved_at"])
            elif key == "drug":
                drug = record
            elif key == "compound":
                compound = record
            elif key == "activities":
                activities = record
            elif key == "trial" and record:
                trials.append(record)
            elif key == "publications" and record:
                publications = record.get("items") or []

        pubchem_record = None
        if compound and compound.get("name"):
            pubchem_record = await safe_source(
                "pubchem", "PubChem", "intelligence_dossier_name_candidate",
                lookup_pubchem, compound["name"],
            )
            if pubchem_record is not None:
                pubchem_item = pubchem_record.get("item") if isinstance(pubchem_record, dict) else None
                retrieved_at = datetime.now(timezone.utc).isoformat()
                if isinstance(pubchem_item, dict) and isinstance(pubchem_item.get("cid"), int):
                    pubchem_item.update({
                        "source_record_id": str(pubchem_item["cid"]),
                        "source_url": pubchem_item.get("url") or f"https://pubchem.ncbi.nlm.nih.gov/compound/{pubchem_item['cid']}",
                        "retrieved_at": retrieved_at,
                    })
                    pubchem_record.update({
                        "source_url": pubchem_item["source_url"],
                        "retrieved_at": retrieved_at,
                        "match_basis": "compound_name_search_candidate",
                        "review_required": True,
                    })
                    source_status["pubchem"] = {"status": "available", "record": pubchem_record}
                else:
                    source_status["pubchem"] = {
                        "status": "no_match",
                        "record": {"retrieved_at": retrieved_at, "source_url": "https://pubchem.ncbi.nlm.nih.gov/"},
                    }
        for key in ("open_targets", "chembl", "clinical_trials", "europe_pmc"):
            if source_status[key]["status"] == "available":
                continue
            # Multiple records can share one provider; one successful record makes
            # the source partial rather than silently presenting full coverage.
            successful = {
                "open_targets": bool(target or drug),
                "chembl": bool(compound or activities),
                "clinical_trials": bool(trials),
                "europe_pmc": bool(publications),
            }[key]
            if successful:
                source_status[key]["status"] = "partial"

        return build_intelligence_dossier(
            target_id=target_id, compound_id=compound_id, trial_ids=trial_ids,
            research_question=research_question, target=target, drug=drug,
            compound=compound, activities=activities, trials=trials,
            publications=publications, pubchem=pubchem_record, source_status=source_status,
        )

    @router.get("/patents/epo/family/{family_identifier}")
    async def epo_patent_simple_family(
        family_identifier: str,
        user=Depends(get_current_user),
    ):
        """Retrieve one EPO DOCDB simple-family reference record."""
        try:
            return await external_call(
                lookup_epo_simple_family, "EPO Linked Open EP Data", "patent_simple_family",
                family_identifier,
            )
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except RuntimeError as exc:
            upstream_event(provider="EPO Linked Open EP Data", operation="patent_simple_family",
                           ok=False, error="lookup_failed")
            raise HTTPException(502, "EPO patent family reference data unavailable") from exc

    @router.get("/patents/epo/{authority}/{publication_number}")
    async def epo_patent_publication(
        authority: str,
        publication_number: str,
        publication_kind: str = Query("A1", min_length=1, max_length=2),
        publication_date: str = Query("-", max_length=10),
        user=Depends(get_current_user),
    ):
        """Retrieve one EPO Linked Open EP bibliographic publication record."""
        try:
            return await external_call(
                lookup_epo_publication, "EPO Linked Open EP Data", "patent_publication",
                authority, publication_number, publication_kind, publication_date,
            )
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except RuntimeError as exc:
            upstream_event(provider="EPO Linked Open EP Data", operation="patent_publication",
                           ok=False, error="lookup_failed")
            raise HTTPException(502, "EPO patent reference data unavailable") from exc

    @router.get("/safety/events")
    async def postmarketing_safety_events(
        q: str = Query(..., min_length=2, max_length=80),
        limit: int = Query(20, ge=1, le=50),
        user=Depends(get_current_user),
    ):
        """Return FDA spontaneous adverse-event reports for research triage only."""
        term = re.sub(r"[^A-Za-z0-9 .-]", " ", q)
        term = re.sub(r"\s+", " ", term).strip()
        if len(term) < 2:
            raise HTTPException(422, "Enter at least two characters")
        digest = hashlib.sha256(term.casefold().encode()).hexdigest()

        def fetch_reports():
            url = "https://api.fda.gov/drug/event.json"
            query = (
                f'(patient.drug.openfda.generic_name:"{term}" OR '
                f'patient.drug.openfda.substance_name:"{term}" OR '
                f'patient.drug.medicinalproduct:"{term}")'
            )
            try:
                response = requests.get(
                    url,
                    params={"search": query, "limit": limit, "sort": "receivedate:desc"},
                    headers={"Accept": "application/json", "User-Agent": "PrimerAI research workbench"},
                    timeout=(5, 25),
                )
                if response.status_code == 404:
                    return {"items": [], "total_reports": 0}
                response.raise_for_status()
                payload = response.json()
            except (requests.RequestException, ValueError) as exc:
                raise RuntimeError("FDA adverse-event source unavailable") from exc

            items = []
            for row in payload.get("results") or []:
                patient = row.get("patient") or {}
                reactions = []
                seen = set()
                for reaction in patient.get("reaction") or []:
                    label = str(reaction.get("reactionmeddrapt") or "").strip()
                    if label and label.casefold() not in seen:
                        seen.add(label.casefold())
                        reactions.append(label[:180])
                drugs = []
                for drug in patient.get("drug") or []:
                    name = str(drug.get("medicinalproduct") or "").strip()
                    if name and name not in drugs:
                        drugs.append(name[:180])
                items.append({
                    "safety_report_id": str(row.get("safetyreportid") or ""),
                    "received_date": str(row.get("receivedate") or ""),
                    "serious": str(row.get("serious") or "") == "1",
                    "seriousness": {
                        "death": str(row.get("seriousnessdeath") or "") == "1",
                        "hospitalization": str(row.get("seriousnesshospitalization") or "") == "1",
                        "life_threatening": str(row.get("seriousnesslifethreatening") or "") == "1",
                        "disability": str(row.get("seriousnessdisabling") or "") == "1",
                        "other": str(row.get("seriousnessother") or "") == "1",
                    },
                    "reactions": reactions[:12],
                    "reported_products": drugs[:8],
                    "source_url": "https://www.fda.gov/drugs/questions-and-answers-fdas-adverse-event-reporting-system-faers",
                })
            return {
                "items": items,
                "total_reports": (payload.get("meta") or {}).get("results", {}).get("total"),
            }

        try:
            result, ts = await cached(
                f"postmarketing-safety:{digest}:{limit}", fetch_reports, CATALOG_CACHE_TTL
            )
        except Exception:
            upstream_event(provider="FDA FAERS", operation="safety_events", ok=False, error="lookup_failed")
            raise HTTPException(502, "FDA adverse-event data is temporarily unavailable")
        return {
            "query": term,
            "provider": "FDA FAERS",
            "items": result["items"],
            "total_reports": result["total_reports"],
            "returned": len(result["items"]),
            "retrieved_at": _iso(ts),
            "source_url": "https://api.fda.gov/drug/event.json",
            "interpretation": (
                "Spontaneous reports are subject to under-reporting, duplicate reports, "
                "reporting bias and missing clinical context. They do not establish causality, "
                "incidence, comparative risk, or that the medicine caused the event."
            ),
        }

    @router.get("/regulatory/labels")
    async def regulatory_label_monitor(
        q: str = Query(..., min_length=2, max_length=80),
        limit: int = Query(10, ge=1, le=20),
        user=Depends(get_current_user),
    ):
        """Search official FDA human drug labels and expose effective-date metadata."""
        term = re.sub(r"[^A-Za-z0-9 .-]", " ", q)
        term = re.sub(r"\s+", " ", term).strip()
        if len(term) < 2:
            raise HTTPException(422, "Enter at least two characters")
        digest = hashlib.sha256(term.casefold().encode()).hexdigest()
        try:
            result, ts = await cached(
                f"regulatory-labels:{digest}:{limit}",
                lambda: lookup_fda_labels(term, limit),
                CATALOG_CACHE_TTL,
            )
        except RegulatorySourceUnavailable:
            upstream_event(provider="FDA Drug Labels", operation="regulatory_labels", ok=False,
                           error="source_unavailable")
            raise HTTPException(502, "FDA drug-label data is temporarily unavailable")
        except Exception:
            upstream_event(provider="FDA Drug Labels", operation="regulatory_labels", ok=False,
                           error="lookup_failed")
            raise HTTPException(502, "FDA drug-label data is temporarily unavailable")
        upstream_event(provider="FDA Drug Labels", operation="regulatory_labels", ok=True)
        return {
            "query": term,
            "provider": "FDA openFDA Drug Labels",
            "items": result.get("items") or [],
            "total_matches": result.get("total", 0),
            "returned": len(result.get("items") or []),
            "retrieved_at": _iso(ts),
            "source_url": "https://api.fda.gov/drug/label.json",
            "interpretation": (
                "These are source-linked FDA label records with effective-date metadata. "
                "This search is not a complete revision-history or change-detection service. "
                "Label text is not a substitute for clinician or pharmacist review."
            ),
        }


    @router.get("/regulatory/labels/{set_id}/history")
    async def regulatory_label_history(set_id: str, user=Depends(get_current_user)):
        """Return the official DailyMed revision timeline for one exact SPL SET ID."""
        if not re.fullmatch(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}", set_id):
            raise HTTPException(422, "Invalid DailyMed SET ID")
        try:
            result, ts = await cached(
                f"regulatory-label-history:{set_id.lower()}",
                lambda: get_dailymed_history(set_id),
                CATALOG_CACHE_TTL,
            )
        except RegulatoryRecordNotFound:
            raise HTTPException(404, "DailyMed label history not found")
        except RegulatorySourceUnavailable:
            upstream_event(provider="DailyMed", operation="label_history", ok=False, error="source_unavailable")
            raise HTTPException(502, "DailyMed label history is temporarily unavailable")
        except Exception:
            upstream_event(provider="DailyMed", operation="label_history", ok=False, error="lookup_failed")
            raise HTTPException(502, "DailyMed label history is temporarily unavailable")
        upstream_event(provider="DailyMed", operation="label_history", ok=True)
        return {**result, "provider": "DailyMed", "retrieved_at": _iso(ts)}

    @router.get("/regulatory/labels/{set_id}/diff")
    async def regulatory_label_diff(
        set_id: str,
        from_version: str = Query(..., min_length=1, max_length=8),
        to_version: str = Query(..., min_length=1, max_length=8),
        user=Depends(get_current_user),
    ):
        """Compare two archived SPL versions belonging to the same SET ID."""
        if not re.fullmatch(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}", set_id):
            raise HTTPException(422, "Invalid DailyMed SET ID")
        if not re.fullmatch(r"[0-9]{1,8}", from_version) or not re.fullmatch(r"[0-9]{1,8}", to_version):
            raise HTTPException(422, "Invalid label version")
        if from_version == to_version:
            raise HTTPException(422, "Choose two different label versions")
        try:
            result, ts = await cached(
                f"regulatory-label-diff:{set_id.lower()}:{from_version}:{to_version}",
                lambda: compare_dailymed_versions(set_id, from_version, to_version),
                CATALOG_CACHE_TTL,
            )
        except (RegulatoryRecordNotFound, RegulatoryVersionUnavailable):
            raise HTTPException(404, "The requested archived label version was not found")
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except RegulatorySourceUnavailable:
            upstream_event(provider="DailyMed", operation="label_diff", ok=False, error="source_unavailable")
            raise HTTPException(502, "DailyMed archived label data is temporarily unavailable")
        except Exception:
            upstream_event(provider="DailyMed", operation="label_diff", ok=False, error="comparison_failed")
            raise HTTPException(502, "DailyMed label comparison failed")
        upstream_event(provider="DailyMed", operation="label_diff", ok=True,
                       changes=result.get("total_changes", 0))
        return {**result, "provider": "DailyMed", "retrieved_at": _iso(ts)}


    @router.get("/regulatory/landscape")
    async def regulatory_landscape(
        q: str = Query(..., min_length=2, max_length=120),
        limit: int = Query(10, ge=1, le=20),
        user=Depends(get_current_user),
    ):
        """Federate FDA labels, EMA regulatory datasets and ClinicalTrials.gov without asserting cross-source identity."""
        term = re.sub(r"\s+", " ", q).strip()
        if len(term) < 2 or len(term) > 120:
            raise HTTPException(422, "Search term must contain 2 to 120 characters")
        digest = hashlib.sha256(term.casefold().encode()).hexdigest()

        async def fda_source():
            result, ts = await cached(
                f"regulatory-landscape:fda:{digest}:{limit}",
                lambda: lookup_fda_labels(term, min(limit, 20)),
                CATALOG_CACHE_TTL,
            )
            items = []
            for row in result.get("items") or []:
                items.append({
                    **row,
                    "provider": "US FDA openFDA Drug Labels",
                    "jurisdiction": "United States",
                    "record_type": "drug_label",
                    "regulatory_meaning": "label_record_not_approval_proof",
                    "retrieved_at": _iso(ts),
                })
            return {"provider": "US FDA openFDA Drug Labels", "status": "available",
                    "total_matches": result.get("total", 0), "returned": len(items),
                    "retrieved_at": _iso(ts), "source_url": "https://api.fda.gov/drug/label.json",
                    "items": items}

        async def fda_approval_source():
            result, ts = await cached(
                f"regulatory-landscape:fda-applications:{digest}:{limit}",
                lambda: lookup_fda_approvals(term, min(limit, 20)),
                CATALOG_CACHE_TTL,
            )
            items = [{**row, "retrieved_at": _iso(ts)} for row in (result.get("items") or [])]
            return {"provider": "FDA Drugs@FDA Applications", "status": "available",
                    "total_matches": result.get("total", 0), "returned": len(items),
                    "retrieved_at": _iso(ts), "source_url": "https://api.fda.gov/drug/drugsfda.json",
                    "items": items}

        async def ema_source():
            kinds = list(EMA_DATASETS)
            async def one(kind):
                payload, fetched_at = await cached(
                    f"ema-regulatory:{kind}:v1",
                    lambda kind=kind: fetch_ema_dataset(kind),
                    EMA_CACHE_TTL,
                )
                rows = search_ema_records(payload, term, limit=limit)
                normalized = [{
                    **row,
                    "provider": "European Medicines Agency (EMA)",
                    "jurisdiction": "European Union",
                    "record_type": "ema_" + kind,
                    "regulatory_meaning": "dataset_record_requires_contextual_interpretation",
                    "retrieved_at": _iso(fetched_at),
                } for row in rows]
                return {"dataset": kind, "label": payload.get("label"),
                        "status": "available", "total_records": payload.get("total_records", 0),
                        "matched": len(normalized), "dataset_timestamp": payload.get("timestamp"),
                        "retrieved_at": _iso(fetched_at), "source_url": payload.get("source_url"),
                        "items": normalized}
            outcomes = await asyncio.gather(*(one(kind) for kind in kinds), return_exceptions=True)
            datasets, items, errors = [], [], []
            for kind, outcome in zip(kinds, outcomes):
                if isinstance(outcome, BaseException):
                    if isinstance(outcome, HTTPException) and outcome.status_code in (403, 503):
                        raise outcome
                    errors.append({"dataset": kind, "status": "failed"})
                    datasets.append({"dataset": kind, "status": "failed", "matched": 0})
                    continue
                datasets.append({key: value for key, value in outcome.items() if key != "items"})
                items.extend(outcome["items"])
            if not any(row["status"] == "available" for row in datasets):
                raise RuntimeError("EMA datasets unavailable")
            items.sort(key=lambda row: str(row.get("event_date") or row.get("published_date") or ""), reverse=True)
            return {"provider": "European Medicines Agency (EMA)",
                    "status": "partial" if errors else "available",
                    "datasets": datasets, "errors": errors,
                    "total_matches": sum(row.get("matched", 0) for row in datasets),
                    "returned": min(len(items), limit), "items": items[:limit],
                    "source_url": "https://www.ema.europa.eu/en/medicines"}

        async def trials_source():
            result = await external_call(search_clinical_trials, "ClinicalTrials.gov",
                                         "regulatory_landscape", term, limit)
            return {"provider": "ClinicalTrials.gov", "status": "available",
                    "total_matches": result["total_matches"], "returned": result["returned"],
                    "retrieved_at": result["retrieved_at"], "source_url": result["source_url"],
                    "items": result["items"]}

        async def safe(name, task):
            try:
                return await task
            except HTTPException as exc:
                if exc.status_code in (403, 503):
                    raise
                upstream_event(provider=name, operation="regulatory_landscape", ok=False,
                               error="source_unavailable")
                return {"provider": name, "status": "failed", "total_matches": 0,
                        "returned": 0, "items": [], "error": "Source unavailable"}
            except Exception as exc:
                log.warning("Regulatory landscape source %s failed: %s", name, exc.__class__.__name__)
                upstream_event(provider=name, operation="regulatory_landscape", ok=False,
                               error="source_unavailable")
                return {"provider": name, "status": "failed", "total_matches": 0,
                        "returned": 0, "items": [], "error": "Source unavailable"}

        fda, fda_applications, ema, trials = await asyncio.gather(
            safe("US FDA Drug Labels", fda_source()),
            safe("FDA Drugs@FDA Applications", fda_approval_source()),
            safe("EMA", ema_source()),
            safe("ClinicalTrials.gov", trials_source()),
        )
        sources = [fda, fda_applications, ema, trials]
        available = sum(source["status"] in ("available", "partial") for source in sources)
        if available == 0:
            raise HTTPException(502, "All regulatory research sources are temporarily unavailable")
        for source in sources:
            if source["status"] in ("available", "partial"):
                upstream_event(provider=source["provider"], operation="regulatory_landscape",
                               ok=True, detail="returned=" + str(source.get("returned", 0)))
        return {
            "schema": "bioaiflow-regulatory-landscape/v1",
            "query": term,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "status": "available" if all(source["status"] == "available" for source in sources) else "partial",
            "identity_resolution": "query_match_only",
            "sources": sources,
            "interpretation": {
                "fda": "A US openFDA label record is not, by itself, proof of FDA approval, current marketing status, manufacturer identity, or product availability.",
                "fda_applications": "Drugs@FDA contains application and submission history. A submission status is not a guarantee of current marketing status or availability; inspect the specific product and latest submission.",
                "ema": "EMA datasets cover the published dataset scope and selected centrally evaluated medicines/procedures; they are not a complete register of all nationally authorised EEA medicines.",
                "clinical_trials": "ClinicalTrials.gov records are registry submissions. Registration or sponsor naming is not regulatory approval, proof of efficacy, or proof of corporate ownership.",
                "cross_source": "Results are independent query matches. Similar names are not verified product, substance, manufacturer, sponsor, or legal-entity equivalence.",
            },
            "research_only": True,
        }

    @router.get("/regulatory/ema/events")
    async def regulatory_ema_events(
        q: str = Query(..., min_length=2, max_length=100),
        kind: Literal["all", "medicines", "post_authorisation", "dhpc", "psusa", "shortages", "referrals"] = "all",
        limit: int = Query(30, ge=1, le=50),
        user=Depends(get_current_user),
    ):
        """Search official EMA public JSON datasets with record-level source links."""
        term = re.sub(r"\s+", " ", q).strip()
        if len(term) < 2:
            raise HTTPException(422, "Search term must contain at least two characters")
        selected = list(EMA_DATASETS) if kind == "all" else [kind]
        records, sources, errors = [], [], []
        for dataset_kind in selected:
            try:
                payload, fetched_at = await cached(
                    f"ema-regulatory:{dataset_kind}:v1",
                    lambda dataset_kind=dataset_kind: fetch_ema_dataset(dataset_kind),
                    EMA_CACHE_TTL,
                )
                found = search_ema_records(payload, term, limit=50)
                records.extend(found)
                sources.append({
                    "dataset": dataset_kind,
                    "label": payload.get("label"),
                    "total_records": payload.get("total_records", 0),
                    "matched": len(found),
                    "dataset_timestamp": payload.get("timestamp"),
                    "retrieved_at": _iso(fetched_at),
                    "source_url": payload.get("source_url"),
                })
                upstream_event(provider="EMA", operation=f"regulatory_{dataset_kind}", ok=True,
                               matched=len(found))
            except HTTPException as exc:
                if exc.status_code != 502:
                    raise
                errors.append({"dataset": dataset_kind, "message": "This EMA dataset is temporarily unavailable."})
                upstream_event(provider="EMA", operation=f"regulatory_{dataset_kind}", ok=False,
                               error="source_unavailable")
            except Exception:
                errors.append({"dataset": dataset_kind, "message": "This EMA dataset could not be processed."})
                upstream_event(provider="EMA", operation=f"regulatory_{dataset_kind}", ok=False,
                               error="processing_failed")
        if not sources:
            raise HTTPException(502, "EMA public regulatory datasets are temporarily unavailable")
        records = records[:limit]
        return {
            "provider": "European Medicines Agency (EMA)",
            "query": term,
            "kind": kind,
            "records": records,
            "total_matches": sum(source["matched"] for source in sources),
            "returned": len(records),
            "sources": sources,
            "errors": errors,
            "retrieved_at": _iso(datetime.now(timezone.utc)),
            "disclaimer": (
                "EMA public website datasets cover the stated centrally authorised medicines "
                "and selected regulatory procedures; they are not a complete register of every "
                "nationally authorised medicine in the EEA. Records link to the source page and "
                "must be interpreted in their regulatory context. Research use only."
            ),
        }

    @router.get("/intelligence")
    async def research_intelligence(
        q: str = Query(..., min_length=2, max_length=80),
        user=Depends(get_current_user),
    ):
        """Independent searches, not verified mappings between source records."""
        term = re.sub(r"\s+", " ", q).strip()
        if len(term) < 2:
            raise HTTPException(422, "Search term must contain at least two characters")
        digest = hashlib.sha256(term.casefold().encode()).hexdigest()

        async def run_source(provider, loader):
            try:
                result, ts = await cached(
                    f"intelligence:{provider}:{digest}", loader, CATALOG_CACHE_TTL
                )
                return {"provider": provider, "data": result, "retrieved_at": _iso(ts), "error": None}
            except Exception:
                upstream_event(provider=provider, operation="intelligence", ok=False, error="lookup_failed")
                return {"provider": provider, "data": None, "retrieved_at": None,
                        "error": "Source unavailable; no conclusion can be drawn"}

        results = await asyncio.gather(
            run_source("FDA", lambda: lookup_fda(term)),
            run_source("EMA", lambda: lookup_ema(term)),
            run_source("PubChem", lambda: lookup_pubchem(term)),
        )
        return {
            "query": term,
            "results": results,
            "notice": "Name matches are candidates, not confirmed chemical or regulatory equivalence. "
                      "EMA covers centrally evaluated products, not all national products.",
        }

    async def catalog_open_targets(term: str, entities: list[str]):
        cache_token = hashlib.sha256(
            json.dumps([term.casefold(), entities], separators=(",", ":")).encode("utf-8")
        ).hexdigest()
        return await cached(
            f"catalog:ot:{cache_token}",
            lambda: normalize_catalog_search(_ot_query(
                Q_CATALOG_SEARCH, {"q": term, "entities": entities, "size": 10}
            )),
            CATALOG_CACHE_TTL,
        )

    async def catalog_reactome(term: str):
        cache_token = hashlib.sha256(term.casefold().encode("utf-8")).hexdigest()
        return await cached(
            f"catalog:reactome-v2:{cache_token}",
            lambda: normalize_reactome(_external_json(
                "Reactome",
                "https://reactome.org/ContentService/search/query",
                {"query": term, "types": "Pathways", "species": "Homo sapiens", "cluster": "true", "rows": 10},
            )),
            CATALOG_CACHE_TTL,
        )

    async def catalog_trials(term: str):
        cache_token = hashlib.sha256(term.casefold().encode("utf-8")).hexdigest()
        return await cached(
            f"catalog:trials:{cache_token}",
            lambda: normalize_clinical_trials(_external_json(
                "ClinicalTrials.gov",
                "https://clinicaltrials.gov/api/v2/studies",
                {"query.term": term, "pageSize": 10, "format": "json"},
            )),
            CATALOG_CACHE_TTL,
        )

    async def catalog_publications(term: str):
        cache_token = hashlib.sha256(term.casefold().encode("utf-8")).hexdigest()
        return await cached(
            f"catalog:papers:{cache_token}",
            lambda: normalize_publications(_external_json(
                "Europe PMC",
                "https://www.ebi.ac.uk/europepmc/webservices/rest/search",
                {"query": term, "format": "json", "pageSize": 10, "resultType": "lite"},
            ), term),
            CATALOG_CACHE_TTL,
        )

    @router.get("/catalog/search")
    async def search_catalog(
        q: str = Query(..., min_length=2, max_length=120),
        kind: Literal["all", "drug", "target", "disease", "pathway", "trial", "publication"] = "all",
        user=Depends(get_current_user),
    ):
        term = re.sub(r"\s+", " ", q).strip()
        if len(term) < 2:
            raise HTTPException(422, "Search term must contain at least two characters")

        providers = {}
        if kind == "all":
            providers = {
                "Open Targets Platform": catalog_open_targets(term, ["drug", "target", "disease"]),
                "Reactome": catalog_reactome(term),
                "ClinicalTrials.gov": catalog_trials(term),
                "Europe PMC": catalog_publications(term),
            }
        elif kind in {"drug", "target", "disease"}:
            providers = {"Open Targets Platform": catalog_open_targets(term, [kind])}
        elif kind == "pathway":
            providers = {"Reactome": catalog_reactome(term)}
        elif kind == "trial":
            providers = {"ClinicalTrials.gov": catalog_trials(term)}
        elif kind == "publication":
            providers = {"Europe PMC": catalog_publications(term)}

        async def safe_fetch(provider: str, work):
            try:
                payload, fetched_at = await work
                return provider, payload, fetched_at, None
            except Exception:
                upstream_event(provider=provider, operation="catalog", ok=False, error="source_failed")
                return provider, [], None, "Source temporarily unavailable"

        fetched = await asyncio.gather(
            *(safe_fetch(provider, work) for provider, work in providers.items())
        )
        items, sources, errors, timestamps = [], [], [], []
        for provider, records, fetched_at, error in fetched:
            source = dict(CATALOG_SOURCES[provider])
            source["provider"] = provider
            if fetched_at:
                source["retrieved_at"] = _iso(fetched_at)
                timestamps.append(fetched_at)
            sources.append(source)
            if error:
                errors.append({"provider": provider, "message": error})
            for record in records:
                record["retrieved_at"] = _iso(fetched_at)
                items.append(record)
        return {
            "query": term,
            "kind": kind,
            "items": items[:40],
            "sources": sources,
            "source_errors": errors,
            "retrieved_at": _iso(max(timestamps)) if timestamps else None,
        }

    @router.get("/companies/profile")
    async def company_pipeline_profile(
        q: str = Query(..., min_length=2, max_length=100),
        limit: int = Query(30, ge=1, le=50),
        user=Depends(get_current_user),
    ):
        """Build a source-linked company activity profile from ClinicalTrials.gov sponsor records.

        Sponsor matches are reported as registry signals, not proof of corporate identity,
        ownership, commercial pipeline completeness, or current product availability.
        """
        term = re.sub(r"\\s+", " ", q).strip()
        if len(term) < 2:
            raise HTTPException(422, "Enter at least two characters")

        def fetch_company_trials():
            endpoint = "https://clinicaltrials.gov/api/v2/studies"
            params = {
                "format": "json", "pageSize": limit,
                "query.spons": term,
                "countTotal": "true",
            }
            try:
                response = requests.get(endpoint, params=params,
                    headers={"Accept": "application/json", "User-Agent": "PrimerAI pharma intelligence"},
                    timeout=(5, 25))
                response.raise_for_status()
                payload = response.json()
            except (requests.RequestException, ValueError) as exc:
                raise HTTPException(502, "ClinicalTrials.gov company profile source unavailable") from exc

            records = []
            for study in payload.get("studies") or []:
                protocol = study.get("protocolSection") or {}
                ident = protocol.get("identificationModule") or {}
                sponsor = protocol.get("sponsorCollaboratorsModule") or {}
                status = protocol.get("statusModule") or {}
                design = protocol.get("designModule") or {}
                conditions = protocol.get("conditionsModule") or {}
                interventions = protocol.get("armsInterventionsModule") or {}
                nct = str((ident.get("nctId") or "")).strip()
                lead = sponsor.get("leadSponsor") or {}
                sponsor_name = str(lead.get("name") or "").strip()
                if not nct or not sponsor_name:
                    continue
                intervention_rows = []
                for item in interventions.get("interventions") or []:
                    name = str(item.get("name") or "").strip()
                    if name:
                        intervention_rows.append({"name": name[:240], "type": str(item.get("type") or "")[:80]})
                records.append({
                    "id": nct,
                    "title": str(ident.get("briefTitle") or ident.get("officialTitle") or nct)[:500],
                    "sponsor": sponsor_name[:240],
                    "sponsor_class": str(lead.get("class") or "")[:80],
                    "status": str(status.get("overallStatus") or ""),
                    "phase": ", ".join(design.get("phases") or []),
                    "conditions": (conditions.get("conditions") or [])[:12],
                    "interventions": intervention_rows[:20],
                    "study_type": str(design.get("studyType") or ""),
                    "start_date": str(status.get("startDateStruct", {}).get("date") or ""),
                    "completion_date": str(status.get("completionDateStruct", {}).get("date") or ""),
                    "last_updated": str(status.get("studyFirstPostDateStruct", {}).get("date") or status.get("studyFirstPostDate") or ""),
                    "url": f"https://clinicaltrials.gov/study/{nct}",
                    "provider": "ClinicalTrials.gov",
                })
            return {
                "query": term, "total_count": payload.get("totalCount"),
                "items": records, "retrieved_at": datetime.now(timezone.utc).isoformat(),
                "source": "ClinicalTrials.gov",
                "source_url": "https://clinicaltrials.gov/search?term=" + quote(term, safe=""),
                "notice": "Sponsor-name matches are registry signals. They do not establish parent-company ownership, a complete development pipeline, commercial rights, or current product availability.",
            }

        return await external_call(fetch_company_trials, "ClinicalTrials.gov", "company_pipeline_profile")

    @router.get("/competitors/compare")
    async def compare_drugs(
        chembl_ids: list[str] = Query(..., min_length=2, max_length=5),
        user=Depends(get_current_user),
    ):
        """Compare public drug dossiers by source-reported mechanisms and targets.

        This is a descriptive comparison, not a validated competitor, equivalence,
        efficacy, safety, interchangeability, or market-share assessment.
        """
        ids = []
        for raw_id in chembl_ids:
            item_id = raw_id.strip().upper()
            if not CHEMBL_RE.fullmatch(item_id):
                raise HTTPException(422, "Each drug identifier must be a ChEMBL ID")
            if item_id not in ids:
                ids.append(item_id)
        if len(ids) < 2:
            raise HTTPException(422, "Provide at least two distinct ChEMBL drug IDs")
        if len(ids) > 5:
            raise HTTPException(422, "Compare at most five drugs at a time")

        async def load_one(item_id: str):
            try:
                drug, fetched_at = await load_drug(item_id)
                return {
                    "id": drug.get("id"),
                    "name": drug.get("name") or item_id,
                    "drug_type": drug.get("drug_type") or "",
                    "max_clinical_phase": drug.get("max_clinical_phase"),
                    "clinical_stage": drug.get("clinical_stage"),
                    "withdrawn": drug.get("withdrawn"),
                    "description": drug.get("description") or "",
                    "action_types": drug.get("action_types") or [],
                    "target_types": drug.get("target_types") or [],
                    "mechanisms": drug.get("mechanisms") or [],
                    "targets": drug.get("targets") or [],
                    "url": drug.get("url"),
                    "retrieved_at": _iso(fetched_at),
                    "provider": SOURCE_INFO["provider"],
                    "license": SOURCE_INFO["license"],
                    "error": None,
                }
            except Exception:
                upstream_event(provider="Open Targets Platform", operation="drug_compare", ok=False,
                               error="drug_lookup_failed")
                return {
                    "id": item_id, "name": item_id, "url": OT_DRUG_URL.format(id=item_id),
                    "retrieved_at": None, "provider": SOURCE_INFO["provider"],
                    "error": "Drug record unavailable; no comparison conclusion can be drawn",
                }

        records = await asyncio.gather(*(load_one(item_id) for item_id in ids))
        available = [record for record in records if record.get("error") is None]
        target_sets = [
            {str(target.get("symbol", "")).upper() for target in record.get("targets", [])
             if target.get("symbol")}
            for record in available
        ]
        shared_targets = sorted(set.intersection(*target_sets)) if len(target_sets) >= 2 else []
        return {
            "items": records,
            "comparison": {
                "available_records": len(available),
                "requested_records": len(ids),
                "shared_target_symbols": shared_targets,
                "shared_targets_are_descriptive_only": True,
            },
            "sources": [SOURCE_INFO],
            "notice": (
                "This comparison summarizes public Open Targets records only. Shared targets or "
                "mechanisms do not establish clinical equivalence, therapeutic interchangeability, "
                "competitive status, efficacy, safety, or market share. Verify each linked source."
            ),
        }


    @router.get("/competitors/landscape")
    async def competitor_landscape(
        q: str = Query(..., min_length=2, max_length=80),
        user=Depends(get_current_user),
    ):
        """Collect public drug, trial and regulatory signals for manual competitor review.

        Search hits are candidates only; no commercial competitor relationship,
        market share, approval equivalence or product identity is inferred.
        """
        term = re.sub(r"\s+", " ", q).strip()
        if len(term) < 2:
            raise HTTPException(422, "Search term must contain at least two characters")
        digest = hashlib.sha256(term.casefold().encode("utf-8")).hexdigest()

        async def safe_source(provider, loader):
            try:
                payload, fetched_at = await loader()
                return {
                    "provider": provider,
                    "items": payload.get("items", []) if isinstance(payload, dict) else payload,
                    "retrieved_at": _iso(fetched_at),
                    "error": None,
                }
            except Exception:
                upstream_event(provider=provider, operation="competitor_landscape",
                               ok=False, error="lookup_failed")
                return {
                    "provider": provider,
                    "items": [],
                    "retrieved_at": None,
                    "error": "Source unavailable; review other sources independently",
                }

        async def safe_external(provider, loader):
            try:
                payload = await external_call(loader, provider, "competitor_landscape", term)
                return {
                    "provider": provider,
                    "items": payload.get("items", []) if isinstance(payload, dict) else [],
                    "retrieved_at": _iso(datetime.now(timezone.utc)),
                    "error": None,
                }
            except Exception:
                upstream_event(provider=provider, operation="competitor_landscape",
                               ok=False, error="lookup_failed")
                return {
                    "provider": provider,
                    "items": [],
                    "retrieved_at": None,
                    "error": "Source unavailable; review other sources independently",
                }

        results = await asyncio.gather(
            safe_source("Open Targets Platform", lambda: catalog_open_targets(term, ["drug"])),
            safe_source("ClinicalTrials.gov", lambda: catalog_trials(term)),
            safe_external("FDA", lookup_fda),
            safe_external("EMA", lookup_ema),
        )
        return {
            "query": term,
            "drug_candidates": results[0]["items"][:10],
            "clinical_trial_signals": results[1]["items"][:10],
            "regulatory_candidates": {
                "FDA": results[2]["items"][:20],
                "EMA": results[3]["items"][:20],
            },
            "sources": [
                {"provider": row["provider"], "retrieved_at": row["retrieved_at"]}
                for row in results
            ],
            "source_errors": [
                {"provider": row["provider"], "message": row["error"]}
                for row in results if row["error"]
            ],
            "notice": (
                "These are public search candidates and clinical or regulatory signals, not a verified "
                "competitor list. Name matches do not establish the same active ingredient, product, "
                "manufacturer, approval status in a jurisdiction, commercial availability, market share, "
                "or clinical equivalence. Verify each record at its linked source."
            ),
        }

"""Explainable target prioritization from explicitly sourced evidence dimensions.

No default weights are supplied. Callers must provide a versioned, explicit
methodology; missing dimensions are reported and never silently imputed.
"""
from __future__ import annotations

from typing import Any

from biomedical_evidence import normalize_evidence_record

METHODOLOGY_VERSION = "bioaiflow-target-prioritization/0.1.0"
DIMENSIONS = (
    "disease_relevance",
    "human_genetic_evidence",
    "experimental_validation",
    "pathway_relevance",
    "drug_target_interaction",
    "druggability",
    "safety_profile",
    "clinical_evidence",
    "evidence_consistency",
)


def _unit_interval(value: Any, field: str) -> float:
    if isinstance(value, bool):
        raise ValueError(f"{field} must be a number between 0 and 1.")
    try:
        number = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{field} must be a number between 0 and 1.") from None
    if not 0 <= number <= 1:
        raise ValueError(f"{field} must be a number between 0 and 1.")
    return number


def validate_weights(weights: dict[str, Any]) -> dict[str, float]:
    if not isinstance(weights, dict) or set(weights) != set(DIMENSIONS):
        raise ValueError("Provide an explicit weight for every supported prioritization dimension.")
    normalized = {key: _unit_interval(value, f"weight.{key}") for key, value in weights.items()}
    if abs(sum(normalized.values()) - 1.0) > 1e-8:
        raise ValueError("Explicit dimension weights must sum to 1.0.")
    return normalized


def score_target(
    target: dict[str, Any],
    *,
    weights: dict[str, Any],
    minimum_weight_coverage: float,
    methodology_version: str = METHODOLOGY_VERSION,
) -> dict[str, Any]:
    """Score a target only from source-backed dimension values supplied by the caller.

    Each observed dimension must include one or more source references. The helper
    does not calculate evidence values from raw studies and does not validate the
    scientific correctness of those upstream assessments.
    """
    if not isinstance(target, dict) or not str(target.get("target_id") or "").strip():
        raise ValueError("A target_id is required.")
    if not isinstance(methodology_version, str) or not methodology_version.strip() or len(methodology_version) > 100:
        raise ValueError("A bounded methodology version is required.")
    threshold = _unit_interval(minimum_weight_coverage, "minimum_weight_coverage")
    selected_weights = validate_weights(weights)
    evidence = target.get("dimensions") if isinstance(target.get("dimensions"), dict) else {}

    observed = {}
    missing = []
    for dimension in DIMENSIONS:
        item = evidence.get(dimension)
        if item is None:
            missing.append(dimension)
            continue
        if not isinstance(item, dict):
            raise ValueError(f"{dimension} must be an evidence object.")
        value = _unit_interval(item.get("value"), f"{dimension}.value")
        refs = item.get("evidence_refs")
        if not isinstance(refs, list) or not refs:
            raise ValueError(f"{dimension} requires at least one source evidence reference.")
        clean_refs = []
        for ref in refs:
            if not isinstance(ref, dict):
                raise ValueError(f"{dimension} evidence references must be objects.")
            provider = str(ref.get("provider") or "").strip()
            record_id = str(ref.get("source_record_id") or "").strip()
            source_url = str(ref.get("source_url") or "").strip()
            if not provider or not record_id or not source_url.startswith("https://"):
                raise ValueError(f"{dimension} evidence references require provider, record ID and HTTPS URL.")
            normalized_ref = normalize_evidence_record(provider, {
                "source_record_id": record_id[:160],
                "source_url": source_url[:2048],
            })
            clean_refs.append({
                "provider": provider[:100],
                "source_record_id": record_id[:160],
                "source_url": normalized_ref["source_url"],
                "evidence_id": normalized_ref["evidence_id"],
            })
        observed[dimension] = {
            "value": value,
            "weight": selected_weights[dimension],
            "weighted_contribution": value * selected_weights[dimension],
            "evidence_refs": clean_refs,
        }

    observed_weight = sum(item["weight"] for item in observed.values())
    dimension_coverage = len(observed) / len(DIMENSIONS)
    eligible = bool(observed) and observed_weight + 1e-12 >= threshold
    score = (
        round(100 * sum(item["weighted_contribution"] for item in observed.values()) / observed_weight, 4)
        if eligible and observed_weight > 0 else None
    )
    return {
        "target_id": str(target["target_id"]).strip()[:120],
        "methodology_version": methodology_version.strip(),
        "status": "provisional_score" if score is not None else "insufficient_evidence",
        "score_0_100": score,
        "dimension_coverage": round(dimension_coverage, 4),
        "weight_coverage": round(observed_weight, 4),
        "minimum_weight_coverage": threshold,
        "observed_dimensions": observed,
        "missing_dimensions": missing,
        "interpretation": (
            "A configurable research-prioritization aid from supplied source-backed assessments; "
            "not target validity, causality, drug efficacy, clinical benefit, or safety proof."
        ),
    }



def rank_targets_for_disease(
    target_records: list[dict[str, Any]],
    *,
    disease_id: str,
) -> dict[str, Any]:
    """Rank retrieved targets by the exact Open Targets disease-association score.

    This is a source-specific association ranking, not a multidimensional
    therapeutic target-priority score or a causal/clinical conclusion.
    """
    disease = str(disease_id or "").strip()
    if not disease or len(disease) > 80:
        raise ValueError("A bounded disease identifier is required.")
    if not isinstance(target_records, list):
        raise ValueError("target_records must be a list.")
    ranked = []
    for item in target_records:
        if not isinstance(item, dict):
            continue
        target_id = str(item.get("target_id") or "").strip()
        status = str(item.get("status") or "available").strip().lower()
        if not target_id:
            continue
        if status not in {"available", "partial", "failed", "not_requested"}:
            raise ValueError("Unsupported target provider status.")
        if status in {"failed", "not_requested"}:
            ranked.append({
                "target_id": target_id, "symbol": item.get("symbol") or target_id,
                "status": "provider_failed" if status == "failed" else "provider_not_requested",
                "provider_status": status, "association_score": None,
                "error": str(item.get("error") or ("provider_unavailable" if status == "failed" else "not_requested"))[:100],
            })
            continue
        record = item.get("record") if isinstance(item.get("record"), dict) else {}
        associations = record.get("associated_diseases")
        if not isinstance(associations, list):
            associations = []
        matches = [
            row for row in associations
            if isinstance(row, dict) and str(row.get("disease_id") or "") == disease
        ]
        if not matches:
            ranked.append({
                "target_id": target_id, "symbol": record.get("symbol") or item.get("symbol") or target_id,
                "status": "no_association_record_returned" if status == "available" else "partial_no_association_record_returned",
                "provider_status": status, "association_score": None,
            })
            continue
        association = matches[0]
        score = _unit_interval(association.get("association_score"), "association_score")
        source_url = str(association.get("source_url") or "").strip()
        source_record_id = f"{target_id}:{disease}"
        evidence = normalize_evidence_record("Open Targets Platform", {
            "source_record_id": source_record_id,
            "source_url": source_url,
            "retrieved_at": association.get("retrieved_at"),
        })
        ranked.append({
            "target_id": target_id,
            "symbol": record.get("symbol") or target_id,
            "status": "ranked_by_association_score" if status == "available" else "ranked_by_association_score_partial_data",
            "provider_status": status,
            "association_score": score,
            "datatype_scores": association.get("datatype_scores") or [],
            "evidence_ref": {
                "provider": "Open Targets Platform",
                "source_record_id": source_record_id,
                "source_url": source_url,
                "evidence_id": evidence["evidence_id"],
            },
        })
    ranked.sort(key=lambda row: (
        row["status"] not in {"ranked_by_association_score", "ranked_by_association_score_partial_data"},
        -(row["association_score"] if row["association_score"] is not None else 0),
        str(row.get("symbol") or ""),
        row["target_id"],
    ))
    return {
        "schema_version": "bioaiflow-disease-target-association-ranking/v1",
        "disease_id": disease,
        "methodology": "Open Targets Platform overall target–disease association score",
        "ranking": ranked,
        "limitations": [
            "This ranks database association scores only; it is not a multidimensional target-priority score.",
            "Association scores do not prove causality, therapeutic efficacy, druggability, safety, or clinical benefit.",
            "A missing association record is not evidence of no biological relationship.",
            "Provider failures remain unranked and are not assigned a zero score.",
        ],
    }


def prioritize_targets(
    targets: list[dict[str, Any]],
    *,
    weights: dict[str, Any],
    minimum_weight_coverage: float,
    methodology_version: str = METHODOLOGY_VERSION,
) -> list[dict[str, Any]]:
    if not isinstance(targets, list):
        raise ValueError("targets must be a list.")
    results = [
        score_target(
            target, weights=weights,
            minimum_weight_coverage=minimum_weight_coverage,
            methodology_version=methodology_version,
        )
        for target in targets
    ]
    return sorted(
        results,
        key=lambda item: (
            item["score_0_100"] is None,
            -(item["score_0_100"] or 0),
            item["target_id"],
        ),
    )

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

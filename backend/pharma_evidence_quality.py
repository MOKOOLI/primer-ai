"""Transparent metadata-completeness checks for public biomedical records.

Scores describe record completeness and review flags only. They are not evidence
certainty, risk of bias, clinical efficacy, safety, or regulatory conclusions.
"""
from __future__ import annotations

from typing import Any


def _present(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, (list, tuple, dict)):
        return bool(value)
    return True


def _positive_integer(value: Any) -> bool:
    """Reject booleans, which Python otherwise treats as integer counts."""
    return isinstance(value, int) and not isinstance(value, bool) and value > 0


def _score(checks: list[tuple[str, bool, int]]) -> dict:
    maximum = sum(weight for _, _, weight in checks)
    earned = sum(weight for _, passed, weight in checks if passed)
    return {
        "score": round(100 * earned / maximum) if maximum else 0,
        "scale": "metadata_completeness_percent",
        "checks": [{"field": name, "present": bool(passed), "weight": weight}
                   for name, passed, weight in checks],
    }


def assess_clinical_study(study: dict) -> dict:
    if not isinstance(study, dict) or not study.get("id"):
        raise ValueError("A normalized ClinicalTrials.gov study record is required")
    is_interventional = str(study.get("study_type") or "").strip().upper() == "INTERVENTIONAL"
    checks = [
        ("title", _present(study.get("title")), 10),
        ("overall_status", _present(study.get("status")), 10),
        ("study_type", _present(study.get("study_type")), 10),
        ("phase_or_not_applicable", (not is_interventional) or _present(study.get("phases")), 10),
        ("enrollment_count", _positive_integer(study.get("enrollment_count")), 15),
        ("conditions", _present(study.get("conditions")), 10),
        ("interventions_or_not_applicable", (not is_interventional) or _present(study.get("interventions")), 10),
        ("primary_outcomes", _present(study.get("primary_outcomes")), 15),
        ("sponsor", _present(study.get("sponsor")), 5),
        ("eligibility_criteria", _present(study.get("eligibility_criteria")), 5),
    ]
    flags = []
    if not _present(study.get("primary_outcomes")):
        flags.append({"code": "NO_PRIMARY_OUTCOME_RECORDED", "severity": "review",
                      "message": "No primary outcome is present in the normalized registry record."})
    if not _positive_integer(study.get("enrollment_count")):
        flags.append({"code": "ENROLLMENT_NOT_REPORTED", "severity": "review",
                      "message": "A positive planned or actual enrollment count is not available."})
    if study.get("eligibility_truncated"):
        flags.append({"code": "ELIGIBILITY_TEXT_TRUNCATED", "severity": "info",
                      "message": "The source eligibility text was truncated by the retrieval limit."})
    if study.get("outcomes_truncated"):
        flags.append({"code": "OUTCOMES_TRUNCATED", "severity": "info",
                      "message": "The source outcome list was truncated by the retrieval limit."})
    return {
        "record_id": study["id"],
        "provider": "ClinicalTrials.gov",
        "source_url": study.get("source_url") or f"https://clinicaltrials.gov/study/{study['id']}",
        "retrieved_at": study.get("retrieved_at"),
        "assessment": _score(checks),
        "trial_results": study.get("trial_results") or {"available": False, "outcome_measure_count": 0},
        "review_flags": flags,
        "interpretation": (
            "This percentage measures availability of selected registry fields only. "
            "It does not assess trial conduct, risk of bias, statistical power, efficacy, safety, "
            "or the certainty of clinical evidence."
        ),
    }


def characterize_clinical_study(study: dict) -> dict:
    """Expose source-coded trial design, population and outcome context without grading validity."""
    if not isinstance(study, dict) or not study.get("id"):
        raise ValueError("A normalized ClinicalTrials.gov study record is required")
    raw_type = str(study.get("study_type") or "").strip().upper()
    design_classification = {
        "INTERVENTIONAL": "interventional",
        "OBSERVATIONAL": "observational",
        "EXPANDED_ACCESS": "expanded_access",
    }.get(raw_type, "unknown")
    return {
        "record_id": str(study["id"]),
        "provider": "ClinicalTrials.gov",
        "source_url": study.get("source_url") or f"https://clinicaltrials.gov/study/{study['id']}",
        "design": {
            "source_study_type": raw_type or None,
            "classification": design_classification,
            "phases": study.get("phases") or [],
            "allocation": study.get("design_allocation") or None,
            "intervention_model": study.get("intervention_model") or None,
            "primary_purpose": study.get("primary_purpose") or None,
            "masking": study.get("masking") or None,
            "masking_description": study.get("masking_description") or None,
        },
        "population": {
            "conditions": study.get("conditions") or [],
            "sex": study.get("sex") or None,
            "minimum_age": study.get("minimum_age") or None,
            "maximum_age": study.get("maximum_age") or None,
            "standard_ages": study.get("standard_ages") or [],
            "healthy_volunteers": study.get("healthy_volunteers"),
            "enrollment_count": study.get("enrollment_count"),
            "enrollment_type": study.get("enrollment_type") or None,
            "eligibility_criteria_available": _present(study.get("eligibility_criteria")),
            "eligibility_truncated": bool(study.get("eligibility_truncated")),
        },
        "outcomes": {
            "primary_outcomes": study.get("primary_outcomes") or [],
            "outcomes_truncated": bool(study.get("outcomes_truncated")),
            "results_available": bool((study.get("trial_results") or {}).get("available")),
            "reported_outcome_measure_count": (study.get("trial_results") or {}).get("outcome_measure_count", 0),
        },
        "interpretation": (
            "Fields are reproduced from the registry record. Unknown or absent fields remain unknown; "
            "this characterization does not assess protocol quality, risk of bias, efficacy, safety, "
            "or evidence certainty."
        ),
    }


def assess_chembl_activity(payload: dict) -> dict:
    if not isinstance(payload, dict) or not isinstance(payload.get("items"), list):
        raise ValueError("A normalized ChEMBL activity page is required")
    results = []
    for row in payload["items"]:
        if not isinstance(row, dict):
            continue
        checks = [
            ("standard_type", _present(row.get("standard_type")), 15),
            ("standard_relation", _present(row.get("standard_relation")), 10),
            ("standard_value", _present(row.get("standard_value")), 15),
            ("standard_units", _present(row.get("standard_units")), 10),
            ("assay_identifier", _present(row.get("assay_chembl_id")), 10),
            ("assay_description", _present(row.get("assay_description")), 10),
            ("target_identifier", _present(row.get("target_chembl_id")), 10),
            ("target_organism", _present(row.get("target_organism")), 5),
            ("source_document", _present(row.get("document_chembl_id")), 10),
            ("document_year", _present(row.get("document_year")), 5),
        ]
        flags = []
        if row.get("potential_duplicate") in (1, "1", True):
            flags.append({"code": "POTENTIAL_DUPLICATE", "severity": "review"})
        if _present(row.get("data_validity_comment")) or _present(row.get("data_validity_description")):
            flags.append({"code": "DATA_VALIDITY_COMMENT", "severity": "review"})
        if row.get("standard_flag") not in (None, 1, "1", True):
            flags.append({"code": "NON_STANDARD_RECORD", "severity": "review"})
        if not _present(row.get("document_chembl_id")):
            flags.append({"code": "NO_LINKED_DOCUMENT", "severity": "info"})
        results.append({
            "activity_id": row.get("activity_id"),
            "molecule_chembl_id": row.get("molecule_chembl_id"),
            "target_chembl_id": row.get("target_chembl_id"),
            "standard_type": row.get("standard_type"),
            "standard_value": row.get("standard_value"),
            "standard_units": row.get("standard_units"),
            "assay_type": row.get("assay_type"),
            "source_url": row.get("document_url") or row.get("assay_url") or row.get("target_url") or payload.get("source_url"),
            "assessment": _score(checks),
            "review_flags": flags,
        })
    return {
        "chembl_id": payload.get("chembl_id"),
        "assay_type": payload.get("assay_type"),
        "provider": "ChEMBL",
        "source_url": payload.get("source_url"),
        "retrieved_at": payload.get("retrieved_at"),
        "total_count": payload.get("total_count"),
        "offset": payload.get("offset"),
        "items": results,
        "interpretation": (
            "Scores measure metadata completeness, not assay validity or compound potency. "
            "Do not compare values across different standard types, units, assay formats, targets, "
            "species, or experimental conditions without harmonization and expert review."
        ),
    }

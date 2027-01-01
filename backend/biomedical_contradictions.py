"""Conservative contradiction grouping for explicitly coded evidence claims.

This module does not extract claims or infer study context. It only compares
records that already share an explicit claim_key and context_key.
"""
from __future__ import annotations

from collections import defaultdict
from typing import Any

DIRECTIONAL_FINDINGS = {"supports", "refutes"}


def assess_contradictions(records: list[dict[str, Any]]) -> dict[str, Any]:
    """Group same-claim, same-context evidence and flag opposing coded findings.

    Missing claim/context keys and unknown finding polarity are returned as
    unassessable rather than being treated as evidence for or against a claim.
    """
    if not isinstance(records, list):
        raise ValueError("records must be a list.")
    groups: dict[tuple[str, str], list[dict[str, Any]]] = defaultdict(list)
    unassessable = []
    seen_ids: dict[str, tuple[str, str, str]] = {}

    for record in records:
        if not isinstance(record, dict):
            raise ValueError("Each evidence record must be an object.")
        evidence_id = str(record.get("evidence_id") or "").strip()
        claim_key = str(record.get("claim_key") or "").strip()
        context_key = str(record.get("context_key") or "").strip()
        polarity = str(record.get("finding_polarity") or "unknown").strip().lower()
        if not evidence_id:
            raise ValueError("Every evidence record requires an evidence_id.")
        fingerprint = (claim_key, context_key, polarity)
        if evidence_id in seen_ids:
            if seen_ids[evidence_id] != fingerprint:
                raise ValueError("A duplicate evidence_id has conflicting claim/context/polarity metadata.")
            continue
        seen_ids[evidence_id] = fingerprint
        if not claim_key or not context_key or polarity not in DIRECTIONAL_FINDINGS:
            unassessable.append({
                "evidence_id": evidence_id,
                "reason": "missing_claim_or_context_key" if not claim_key or not context_key
                          else "finding_polarity_not_directional",
            })
            continue
        groups[(claim_key, context_key)].append(record)

    clusters = []
    for (claim_key, context_key), items in sorted(groups.items()):
        findings = {str(item.get("finding_polarity")).strip().lower() for item in items}
        if len(items) < 2:
            status = "single_record"
        elif findings == {"supports"}:
            status = "consistent_support"
        elif findings == {"refutes"}:
            status = "consistent_refutation"
        elif findings == DIRECTIONAL_FINDINGS:
            status = "conflicting_evidence"
        else:
            status = "mixed_findings"
        clusters.append({
            "claim_key": claim_key,
            "context_key": context_key,
            "status": status,
            "record_count": len(items),
            "supporting_record_ids": sorted(
                str(item["evidence_id"]) for item in items
                if str(item.get("finding_polarity")).strip().lower() == "supports"
            ),
            "refuting_record_ids": sorted(
                str(item["evidence_id"]) for item in items
                if str(item.get("finding_polarity")).strip().lower() == "refutes"
            ),
            "interpretation": (
                "Opposing source-coded findings exist for the same explicit claim and context; "
                "expert review is required. This is a conflict signal, not a quality or certainty rating."
                if status == "conflicting_evidence" else
                "Records share the same explicit claim and context; inspect the primary sources before interpretation."
            ),
        })
    return {
        "schema_version": "bioaiflow-evidence-conflicts/v1",
        "clusters": clusters,
        "unassessable_records": unassessable,
        "limitations": [
            "Claim and context keys must be curated upstream; this function does not perform NLP claim extraction.",
            "Opposing coded findings do not establish that studies are methodologically comparable.",
            "No study quality, effect size, causality, or evidence certainty is calculated.",
        ],
    }

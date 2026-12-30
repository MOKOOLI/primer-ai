"""Conservative, evidence-grounded research question generation for pharma dossiers.

These are exploratory, human-review-required research leads, not validated
biological hypotheses, target rankings, treatment advice, or causal conclusions.
Only explicit, source-linked graph edges are eligible.
"""
from __future__ import annotations

import hashlib
import json
from typing import Any


_RULES = {
    "drug_mechanism_target+target_has_pathway": {
        "evidence_relationships": ("drug_mechanism_target", "target_has_pathway"),
        "required_edges": 2,
        "validation": [
            "Confirm the target and pathway annotations in their primary source records.",
            "Check directionality, tissue, disease context and biological model.",
            "Test pathway modulation with orthogonal assays and appropriate controls.",
            "Seek independent replication before interpreting biological relevance.",
        ],
    },
    "compound_activity_assay_target": {
        "evidence_relationships": ("compound_has_recorded_activity", "assay_record_targets"),
        "required_edges": 2,
        "validation": [
            "Inspect the original assay protocol, target construct, assay type and data-validity flags.",
            "Verify units, concentration range, replicate count and assay interference risks.",
            "Reproduce activity in an orthogonal assay with positive and negative controls.",
            "Establish selectivity and biological relevance in an appropriate model.",
        ],
    },
}


def _node_map(graph: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {
        str(node.get("id")): node
        for node in graph.get("nodes", [])
        if isinstance(node, dict) and node.get("id")
    }


def build_hypothesis_candidates(
    graph: dict[str, Any] | None,
    research_question: str = "",
    *,
    limit: int = 20,
) -> list[dict[str, Any]]:
    """Create bounded research leads from explicit provider-record relationships."""
    graph = graph if isinstance(graph, dict) else {}
    nodes = _node_map(graph)
    edges = [edge for edge in graph.get("edges", []) if isinstance(edge, dict)]
    candidates: list[dict[str, Any]] = []
    seen: set[str] = set()
    question_context = " ".join(str(research_question or "").split())[:300]

    def emit(rule: str, title: str, question: str, rationale: str, selected: list[dict]) -> None:
        if len(candidates) >= max(0, min(int(limit), 20)):
            return
        refs = []
        for edge in selected:
            for node_id in (edge.get("source"), edge.get("target")):
                node = nodes.get(str(node_id))
                if not node:
                    continue
                provenance = node.get("provenance") if isinstance(node.get("provenance"), dict) else {}
                ref = {
                    "node_id": node.get("id"),
                    "label": str(node.get("label") or node.get("identifier") or "")[:300],
                    "provider": str(node.get("provider") or "")[:100],
                    "source_url": str(provenance.get("source_url") or node.get("source_url") or "")[:1000],
                    "source_record_id": str(provenance.get("source_record_id") or node.get("identifier") or "")[:120],
                }
                if ref not in refs:
                    refs.append(ref)
        if not refs:
            return
        payload = {
            "rule": rule,
            "question": question,
            "evidence": sorted((str(e.get("source")), str(e.get("target")), str(e.get("relationship")))
                               for e in selected),
        }
        candidate_id = "hyp-" + hashlib.sha256(
            json.dumps(payload, sort_keys=True, ensure_ascii=False).encode("utf-8")
        ).hexdigest()[:16]
        if candidate_id in seen:
            return
        seen.add(candidate_id)
        requirements = list(_RULES[rule]["validation"])
        if question_context:
            requirements.insert(0, "Evaluate the finding specifically against this user research context: " + question_context)
        candidates.append({
            "id": candidate_id,
            "rule": rule,
            "title": title[:240],
            "research_question": question[:500],
            "rationale": rationale[:1200],
            "evidence_level": "exploratory_source_linked",
            "review_required": True,
            "evidence": refs[:12],
            "validation_requirements": requirements,
            "limitations": [
                "A database relationship or recorded assay is not proof of causality or clinical efficacy.",
                "Source records may differ in biological context, assay design, date and quality.",
                "This item is a research lead for expert review, not a validated hypothesis or recommendation.",
            ],
        })

    mechanism_edges = [e for e in edges if e.get("relationship") == "drug_mechanism_target"
                       and e.get("basis", "explicit_provider_record") == "explicit_provider_record"]
    pathway_edges = [e for e in edges if e.get("relationship") == "target_has_pathway"
                     and e.get("basis", "explicit_provider_record") == "explicit_provider_record"]
    for mechanism in mechanism_edges:
        target_id = mechanism.get("target")
        for pathway in pathway_edges:
            if pathway.get("source") != target_id:
                continue
            drug = nodes.get(str(mechanism.get("source")), {})
            target = nodes.get(str(target_id), {})
            path = nodes.get(str(pathway.get("target")), {})
            drug_name = drug.get("label") or drug.get("identifier") or "the recorded drug"
            target_name = target.get("label") or target.get("identifier") or "the target"
            pathway_name = path.get("label") or path.get("identifier") or "the annotated pathway"
            context = f" in the context of: {question_context}" if question_context else ""
            emit(
                "drug_mechanism_target+target_has_pathway",
                f"Explore the {drug_name}–{target_name}–{pathway_name} relationship",
                f"Does modulation of {target_name} by {drug_name} alter {pathway_name}{context}?",
                "The source graph contains an explicit drug–target record and a target–pathway annotation. "
                "This co-occurrence supports a question for testing only; it does not establish pathway modulation.",
                [mechanism, pathway],
            )

    activity_edges = [e for e in edges if e.get("relationship") == "compound_has_recorded_activity"
                      and e.get("basis", "explicit_provider_record") == "explicit_provider_record"]
    assay_edges = [e for e in edges if e.get("relationship") == "assay_record_targets"
                   and e.get("basis", "explicit_provider_record") == "explicit_provider_record"]
    for activity in activity_edges:
        activity_id = activity.get("target")
        for assay in assay_edges:
            if assay.get("source") != activity_id:
                continue
            compound = nodes.get(str(activity.get("source")), {})
            assay_node = nodes.get(str(activity_id), {})
            target = nodes.get(str(assay.get("target")), {})
            compound_name = compound.get("label") or compound.get("identifier") or "the compound"
            target_name = target.get("label") or target.get("identifier") or "the assay target"
            assay_meta = assay_node.get("metadata") if isinstance(assay_node.get("metadata"), dict) else {}
            assay_value = assay_meta.get("value")
            assay_units = assay_meta.get("units")
            measurement = f" (recorded value: {assay_value} {assay_units})" if assay_value is not None else ""
            emit(
                "compound_activity_assay_target",
                f"Validate recorded activity of {compound_name} against {target_name}",
                f"Does {compound_name} show reproducible, concentration-dependent activity against {target_name}{measurement}?",
                "A compound-to-assay record and an assay-to-target record are explicitly linked in ChEMBL. "
                "The recorded result must be checked against assay metadata, validity flags and independent experiments.",
                [activity, assay],
            )

    return candidates[:max(0, min(int(limit), 20))]

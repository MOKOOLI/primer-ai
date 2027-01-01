"""Build source-linked pharma research dossiers without inventing biological relationships.

The graph only contains edges explicitly returned by the named upstream record.
Search-result membership is represented as coverage, never as causal or mechanistic evidence.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
import re

from pharma_hypotheses import build_hypothesis_candidates
from biomedical_evidence import normalize_evidence_record
from biomedical_contradictions import assess_contradictions
from pharma_evidence_quality import (
    assess_chembl_activity, assess_clinical_study, characterize_clinical_study,
)

SCHEMA = "bioaiflow-pharma-dossier/v1"
SOURCE_LICENSES = {
    "Open Targets Platform": "Open Targets Platform data: CC0 1.0; upstream records retain their own terms",
    "Reactome": "Reactome data: CC0 1.0",
    "ChEMBL": "ChEMBL data: CC BY-SA 3.0; verify record-level terms",
    "ClinicalTrials.gov": "Public registry; review record-level terms and attribution",
    "Europe PMC": "Varies by publication; follow the linked record's terms",
    "PubChem": "PubChem public chemical data; verify record-level attribution and terms",
}


def _text(value: Any, limit: int = 500) -> str:
    return str(value or "").strip()[:limit]


def _source(provider: str, record: dict | None, status: str = "available", error: str = "") -> dict:
    record = record if isinstance(record, dict) else {}
    return {
        "provider": provider,
        "status": status,
        "retrieved_at": _text(record.get("retrieved_at"), 80),
        "source_url": _text(record.get("source_url") or record.get("url"), 1000),
        "license": _text(record.get("license") or SOURCE_LICENSES.get(provider), 500),
        "error": _text(error, 160),
    }


def build_intelligence_dossier(
    *,
    target_id: str = "",
    compound_id: str = "",
    trial_ids: list[str] | None = None,
    research_question: str = "",
    target: dict | None = None,
    drug: dict | None = None,
    compound: dict | None = None,
    activities: dict | None = None,
    trials: list[dict] | None = None,
    publications: list[dict] | None = None,
    pubchem: dict | None = None,
    source_status: dict | None = None,
) -> dict:
    """Assemble a bounded graph from explicit provider records and user-selected IDs."""
    target_id = _text(target_id, 32).upper()
    compound_id = _text(compound_id, 32).upper()
    trial_ids = [_text(item, 16).upper() for item in (trial_ids or []) if _text(item, 16)]
    nodes: list[dict] = []
    edges: list[dict] = []
    seen: set[tuple[str, str]] = set()
    node_ids: set[str] = set()
    seen_edges: set[tuple[str, str, str, str, str, str]] = set()

    def add_node(kind: str, identifier: str, label: str, provider: str, url: str = "",
                 metadata: dict | None = None, source_record: dict | None = None):
        key = (kind, identifier)
        if not identifier or key in seen:
            return
        seen.add(key)
        node_id = f"{kind}:{identifier}"
        node_ids.add(node_id)
        record = source_record if isinstance(source_record, dict) else {}
        source_url = _text(url, 1000)
        nodes.append({
            "id": node_id, "type": kind, "identifier": identifier,
            "label": _text(label or identifier, 300), "provider": provider,
            "source_url": source_url, "metadata": metadata or {},
            "provenance": {
                "provider": provider,
                "source_record_id": _text(record.get("source_record_id") or record.get("activity_id")
                                          or record.get("id") or record.get("ensembl_id")
                                          or record.get("chembl_id") or record.get("record_id")
                                          or identifier, 100),
                "source_url": source_url,
                "retrieved_at": _text(record.get("retrieved_at"), 80) or None,
                "license": _text(record.get("license") or SOURCE_LICENSES.get(provider), 500)
                           or "not_provided",
            },
        })

    def add_edge(source: str, target_key: str, relationship: str, provider: str,
                 source_url: str = "", basis: str = "explicit_provider_record",
                 evidence: dict | None = None):
        normalized_url = _text(source_url, 1000)
        edge_key = (source, target_key, relationship, provider, normalized_url, basis)
        # Never emit dangling graph relationships when a provider returned only a
        # partial record (for example, an activity without its selected compound).
        if source in node_ids and target_key in node_ids and edge_key not in seen_edges:
            seen_edges.add(edge_key)
            edge = {
                "source": source, "target": target_key, "relationship": relationship,
                "provider": provider, "source_url": normalized_url, "basis": basis,
            }
            if isinstance(evidence, dict) and evidence:
                edge["evidence"] = evidence
            edges.append(edge)

    target = target if isinstance(target, dict) else {}
    drug = drug if isinstance(drug, dict) else {}
    compound = compound if isinstance(compound, dict) else {}
    activities = activities if isinstance(activities, dict) else {}
    trials = trials if isinstance(trials, list) else []
    publications = publications if isinstance(publications, list) else []
    pubchem = pubchem if isinstance(pubchem, dict) else {}

    if target:
        tid = _text(target.get("ensembl_id") or target.get("id") or target_id, 32)
        add_node("target", tid, target.get("symbol") or target.get("approvedSymbol") or tid,
                 "Open Targets Platform", target.get("url") or target.get("source_url"),
                 {"name": _text(target.get("name") or target.get("approvedName"), 300)},
                 source_record=target)
        target_key = f"target:{tid}"
        for protein in (target.get("protein_accessions") or [])[:30]:
            if not isinstance(protein, dict):
                continue
            accession = _text(protein.get("accession"), 10).upper()
            if not re.fullmatch(r"[A-Z0-9]{6,10}", accession):
                continue
            add_node(
                "protein", accession, accession, "Open Targets Platform",
                target.get("source_url") or target.get("url"),
                {"uniprot_url": f"https://www.uniprot.org/uniprotkb/{accession}",
                 "cross_reference_source": "Open Targets Platform",
                 "protein_source": _text(protein.get("source"), 40)},
                source_record=target,
            )
            add_edge(target_key, f"protein:{accession}", "target_maps_to_uniprot_accession",
                     "Open Targets Platform", target.get("source_url") or target.get("url"),
                     "open_targets_protein_identifier_cross_reference")
        for association in (target.get("associated_diseases") or [])[:100]:
            if not isinstance(association, dict):
                continue
            disease_id = _text(association.get("disease_id"), 80)
            disease_name = _text(association.get("disease_name"), 300)
            if not disease_id or not disease_name:
                continue
            association_url = _text(association.get("source_url") or target.get("source_url"), 1000)
            association_score = association.get("association_score")
            add_node(
                "disease", disease_id, disease_name, "Open Targets Platform", association_url,
                {"association_score": association_score,
                 "datatype_scores": association.get("datatype_scores") or []},
                source_record=association,
            )
            add_edge(
                target_key, f"disease:{disease_id}", "target_associated_with_disease",
                "Open Targets Platform", association_url, "open_targets_association_score",
                {"association_score": association_score,
                 "datatype_scores": association.get("datatype_scores") or []},
            )
        for pathway in (target.get("pathways") or [])[:40]:
            if not isinstance(pathway, dict):
                continue
            pid = _text(pathway.get("id") or pathway.get("pathwayId"), 40)
            add_node("pathway", pid, pathway.get("name") or pathway.get("pathway") or pid,
                     "Reactome", pathway.get("url"), source_record=pathway)
            add_edge(target_key, f"pathway:{pid}", "target_has_pathway", "Open Targets Platform",
                     target.get("source_url") or target.get("url"))

    if drug:
        did = _text(drug.get("id") or compound_id, 32)
        add_node("drug", did, drug.get("name") or did, "Open Targets Platform",
                 drug.get("url") or drug.get("source_url"),
                 {"clinical_stage": drug.get("clinical_stage"), "max_clinical_phase": drug.get("max_clinical_phase")},
                 source_record=drug)
        drug_key = f"drug:{did}"
        for linked in (drug.get("targets") or [])[:100]:
            if not isinstance(linked, dict):
                continue
            tid = _text(linked.get("ensembl_id"), 32)
            if not tid:
                continue
            add_node("target", tid, linked.get("symbol") or tid, "Open Targets Platform",
                     linked.get("url"), source_record=linked)
            add_edge(drug_key, f"target:{tid}", "drug_mechanism_target", "Open Targets Platform",
                     drug.get("url") or drug.get("source_url"))

    if compound:
        cid = _text(compound.get("id") or compound_id, 32)
        add_node("compound", cid, compound.get("name") or cid, "ChEMBL",
                 compound.get("molecule_url") or compound.get("source_url"),
                 {"formula": _text(compound.get("formula"), 120),
                  "molecular_weight": compound.get("molecular_weight"),
                  "standard_inchi_key": _text(compound.get("standard_inchi_key"), 64)},
                 source_record=compound)

    pubchem_item = pubchem.get("item") if isinstance(pubchem.get("item"), dict) else None
    if pubchem_item and isinstance(pubchem_item.get("cid"), int):
        cid = str(pubchem_item["cid"])
        pubchem_url = _text(pubchem_item.get("source_url") or pubchem_item.get("url"), 1000)
        add_node(
            "pubchem_candidate", cid, f"PubChem CID {cid}", "PubChem", pubchem_url,
            {"molecular_formula": pubchem_item.get("molecular_formula"),
             "molecular_weight": pubchem_item.get("molecular_weight"),
             "inchikey": pubchem_item.get("inchikey"),
             "match_basis": "compound_name_search_candidate",
             "identity_review_required": True},
            source_record=pubchem_item,
        )

    for row in (activities.get("items") or [])[:25]:
        if not isinstance(row, dict):
            continue
        aid = _text(row.get("activity_id"), 32)
        if not aid:
            continue
        add_node("assay_activity", aid, row.get("standard_type") or f"Activity {aid}", "ChEMBL",
                 row.get("assay_url") or row.get("source_url"),
                 {"value": row.get("standard_value"), "units": _text(row.get("standard_units"), 40),
                  "assay_type": _text(row.get("assay_type"), 8), "data_validity_comment": _text(row.get("data_validity_comment"), 300)},
                 source_record=row)
        if compound_id:
            add_edge(f"compound:{compound_id}", f"assay_activity:{aid}", "compound_has_recorded_activity",
                     "ChEMBL", row.get("source_url"))
        target_chembl = _text(row.get("target_chembl_id"), 32)
        if target_chembl:
            add_node("chembl_target", target_chembl, row.get("target_pref_name") or target_chembl,
                     "ChEMBL", row.get("target_url"), source_record=row)
            add_edge(f"assay_activity:{aid}", f"chembl_target:{target_chembl}", "assay_record_targets",
                     "ChEMBL", row.get("target_url"))

    compound_name = _text(compound.get("name") or drug.get("name"), 300).casefold()
    for study in trials[:20]:
        if not isinstance(study, dict):
            continue
        nid = _text(study.get("id") or study.get("record_id"), 16).upper()
        if not nid:
            continue
        add_node("clinical_trial", nid, study.get("title") or nid, "ClinicalTrials.gov",
                 study.get("source_url"), {"status": _text(study.get("status"), 80),
                 "phases": study.get("phases") if isinstance(study.get("phases"), list) else []},
                 source_record=study)
        interventions = study.get("interventions") if isinstance(study.get("interventions"), list) else []
        for intervention in interventions[:30]:
            if not isinstance(intervention, dict):
                continue
            intervention_name = _text(intervention.get("name"), 300).casefold()
            if compound_id and compound_name and ("compound", compound_id) in seen and intervention_name == compound_name:
                add_edge(f"compound:{compound_id}", f"clinical_trial:{nid}",
                         "trial_lists_exact_matching_intervention", "ClinicalTrials.gov",
                         study.get("source_url"), "exact_name_match_review_required")

    target_symbol = _text(target.get("symbol") or target.get("approvedSymbol"), 80).casefold()
    for publication in publications[:25]:
        if not isinstance(publication, dict):
            continue
        pid = _text(publication.get("id"), 40)
        if not pid:
            continue
        title = _text(publication.get("title"), 500)
        summary = _text(publication.get("summary"), 500)
        add_node("publication", pid, title or pid, "Europe PMC",
                 publication.get("url"), {
                     "summary": summary,
                     "pmid": publication.get("pmid"),
                     "pmcid": publication.get("pmcid"),
                     "doi": publication.get("doi"),
                     "journal_title": publication.get("journal_title"),
                     "journal_issn": publication.get("journal_issn"),
                     "publication_year": publication.get("publication_year"),
                     "first_publication_date": publication.get("first_publication_date"),
                     "publication_types": publication.get("publication_types") or [],
                     "is_open_access": publication.get("is_open_access"),
                     "open_access_status": publication.get("open_access_status"),
                     "abstract_available": bool(publication.get("abstract")),
                 }, source_record=publication)
        searchable = f"{title} {summary}".casefold()
        if compound_id and compound_name and f"compound:{compound_id}" in seen and compound_name in searchable:
            add_edge(f"compound:{compound_id}", f"publication:{pid}",
                     "publication_text_mentions_compound_name", "Europe PMC",
                     publication.get("url"), "literal_text_match_review_required")
        if target_id and target_symbol and ("target", target_id) in seen and target_symbol in searchable:
            add_edge(f"target:{target_id}", f"publication:{pid}",
                     "publication_text_mentions_target_symbol", "Europe PMC",
                     publication.get("url"), "literal_text_match_review_required")

    source_status = source_status if isinstance(source_status, dict) else {}
    # A target context may be usable while one of its independent Open Targets
    # sub-queries failed. Do not present that provider as fully available.
    target_context_status = target.get("target_context_status") if isinstance(target, dict) else None
    if isinstance(target_context_status, dict) and any(
        target_context_status.get(component) != "available"
        for component in ("pathways", "disease_associations", "protein_cross_references")
    ):
        open_targets_status = source_status.get("open_targets")
        if isinstance(open_targets_status, dict) and open_targets_status.get("status") == "available":
            source_status["open_targets"] = {
                **open_targets_status,
                "status": "partial",
                "error": "one_or_more_target_context_components_unavailable",
            }
    source_names = {
        "Open Targets Platform": "open_targets",
        "ChEMBL": "chembl",
        "ClinicalTrials.gov": "clinical_trials",
        "Europe PMC": "europe_pmc",
        "PubChem": "pubchem",
    }
    sources = []
    for provider, key in source_names.items():
        entry = source_status.get(key) if isinstance(source_status.get(key), dict) else {}
        sources.append(_source(provider, entry.get("record"), entry.get("status", "not_requested"),
                               entry.get("error", "")))

    gaps = []
    for key, label in (
        ("open_targets", "Target/drug mechanism context"),
        ("chembl", "Compound and assay activity coverage"),
        ("clinical_trials", "Clinical trial registry coverage"),
        ("europe_pmc", "Publication coverage"),
        ("pubchem", "Name-search chemical identity candidate"),
    ):
        status = source_status.get(key, {}) if isinstance(source_status.get(key, {}), dict) else {}
        if status.get("status") != "available":
            gaps.append({"source": key, "area": label, "status": status.get("status", "not_requested"),
                         "note": "No complete source record was available in this retrieval."})

    follow_up_queue = []
    requested = {
        "open_targets": bool(target_id or compound_id),
        "chembl": bool(compound_id),
        "clinical_trials": bool(trial_ids),
        "europe_pmc": bool(research_question.strip()),
        "pubchem": source_status.get("pubchem", {}).get("status", "not_requested") != "not_requested",
    }
    priorities = {"open_targets": "high", "chembl": "high", "clinical_trials": "normal", "europe_pmc": "normal", "pubchem": "normal"}
    for gap in gaps:
        key = gap["source"]
        if requested.get(key):
            follow_up_queue.append({
                "source": key, "priority": priorities[key], "area": gap["area"],
                "reason": "Requested source coverage is incomplete; verify or retrieve the primary record.",
            })

    hypothesis_candidates = build_hypothesis_candidates(
        {"nodes": nodes, "edges": edges}, research_question, limit=20
    )

    # Preserve each source record in one canonical, versioned evidence envelope.
    # This is record-level provenance only; it does not imply a curated claim.
    evidence_records = []
    seen_evidence_ids = set()

    def append_evidence(provider: str, record: dict | None, *,
                        source_record_id: str = "", source_url: str = ""):
        if not isinstance(record, dict):
            return
        payload = dict(record)
        payload.setdefault("license", SOURCE_LICENSES.get(provider, "not_provided"))
        if source_record_id:
            payload["source_record_id"] = source_record_id
        if source_url:
            payload["source_url"] = source_url
        try:
            normalized = normalize_evidence_record(provider, payload)
        except ValueError:
            return
        if normalized["evidence_id"] not in seen_evidence_ids:
            seen_evidence_ids.add(normalized["evidence_id"])
            evidence_records.append(normalized)

    if target:
        append_evidence("Open Targets Platform", {
            **target, "source_record_id": target.get("ensembl_id") or target.get("id") or target_id,
            "source_url": target.get("source_url") or target.get("url"),
        })
        for protein in (target.get("protein_accessions") or [])[:30]:
            if not isinstance(protein, dict):
                continue
            accession = _text(protein.get("accession"), 10).upper()
            if not re.fullmatch(r"[A-Z0-9]{6,10}", accession):
                continue
            append_evidence(
                "Open Targets Platform",
                {"claim": f"Open Targets maps Ensembl target {target_id or target.get('id')} to UniProt accession {accession}.",
                 "relationship": "target_maps_to_uniprot_accession",
                 "study_type": "database_cross_reference", "study_model": "computational",
                 "direction_of_effect": "unknown", "finding_polarity": "unknown",
                 "retrieved_at": target.get("retrieved_at")},
                source_record_id=f"{target_id or target.get('id')}:{accession}",
                source_url=target.get("source_url") or target.get("url"),
            )
        for association in (target.get("associated_diseases") or [])[:100]:
            if not isinstance(association, dict):
                continue
            disease_id = _text(association.get("disease_id"), 80)
            if not disease_id:
                continue
            symbol = _text(target.get("symbol") or target_id, 80)
            disease_name = _text(association.get("disease_name") or disease_id, 300)
            score = association.get("association_score")
            append_evidence(
                "Open Targets Platform",
                {
                    "claim": f"Open Targets database association: {symbol} — {disease_name} (score {score}).",
                    "relationship": "target_associated_with_disease",
                    "study_type": "database_association",
                    "study_model": "computational",
                    "direction_of_effect": "unknown",
                    "finding_polarity": "unknown",
                    "retrieved_at": association.get("retrieved_at") or target.get("retrieved_at"),
                },
                source_record_id=f"{target_id or target.get('ensembl_id')}:{disease_id}",
                source_url=association.get("source_url") or target.get("source_url"),
            )
        for pathway in (target.get("pathways") or [])[:40]:
            append_evidence("Reactome", pathway)
    if drug:
        append_evidence("Open Targets Platform", {
            **drug, "source_record_id": drug.get("id") or compound_id,
            "source_url": drug.get("source_url") or drug.get("url"),
        })
    if compound:
        append_evidence("ChEMBL", {
            **compound, "source_record_id": compound.get("id") or compound_id,
            "source_url": compound.get("source_url") or compound.get("molecule_url"),
        })
    for activity in (activities.get("items") or [])[:25]:
        append_evidence(
            "ChEMBL", activity,
            source_url=(activity.get("document_url") or activity.get("assay_url")
                        or activity.get("target_url") or activities.get("source_url") or ""),
        )
    for study in trials[:20]:
        append_evidence("ClinicalTrials.gov", study)
    if pubchem_item:
        append_evidence("PubChem", pubchem_item, source_record_id=str(pubchem_item.get("cid")),
                        source_url=pubchem_item.get("source_url") or pubchem_item.get("url"))
    for publication in publications[:25]:
        append_evidence("Europe PMC", publication)

    evidence_assessments = {
        "clinical_trials": [
            {
                **assess_clinical_study(study),
                "study_characterization": characterize_clinical_study(study),
            }
            for study in trials[:20]
            if isinstance(study, dict) and study.get("id")
        ],
        "chembl_activities": (
            assess_chembl_activity(activities)
            if isinstance(activities, dict) and isinstance(activities.get("items"), list)
            else None
        ),
        "interpretation": (
            "These checks describe selected metadata completeness and review flags only; "
            "they are not risk-of-bias, evidence certainty, efficacy, safety, or causality assessments."
        ),
    }
    contradiction_assessment = assess_contradictions(evidence_records)
    disease_associations = [
        row for row in (target.get("associated_diseases") or [])
        if isinstance(row, dict) and isinstance(row.get("association_score"), (int, float))
    ][:100]
    priority_dimension_evidence = {
        dimension: {"status": "not_assessed", "scored_evidence": [], "unscored_evidence": []}
        for dimension in (
            "disease_relevance", "human_genetic_evidence", "experimental_validation",
            "pathway_relevance", "drug_target_interaction", "druggability",
            "safety_profile", "clinical_evidence", "evidence_consistency",
        )
    }
    for association in disease_associations:
        disease_id = _text(association.get("disease_id"), 80)
        source_url = _text(association.get("source_url") or target.get("source_url"), 1000)
        source_record_id = f"{target_id or target.get('id')}:{disease_id}"
        association_score = association.get("association_score")
        if disease_id and source_url.startswith("https://") and isinstance(association_score, (int, float)):
            reference = {
                "provider": "Open Targets Platform", "source_record_id": source_record_id,
                "source_url": source_url, "scope": {"disease_id": disease_id},
            }
            priority_dimension_evidence["disease_relevance"]["scored_evidence"].append({
                "value": float(association_score), "evidence_ref": reference,
            })
            for datatype in association.get("datatype_scores") or []:
                if not isinstance(datatype, dict) or datatype.get("id") != "genetic_association":
                    continue
                genetic_score = datatype.get("score")
                if isinstance(genetic_score, (int, float)) and 0 <= genetic_score <= 1:
                    priority_dimension_evidence["human_genetic_evidence"]["scored_evidence"].append({
                        "value": float(genetic_score), "evidence_ref": reference,
                        "source_datatype": "genetic_association",
                    })
    if priority_dimension_evidence["disease_relevance"]["scored_evidence"]:
        priority_dimension_evidence["disease_relevance"]["status"] = "source_scored_by_provider"
    if priority_dimension_evidence["human_genetic_evidence"]["scored_evidence"]:
        priority_dimension_evidence["human_genetic_evidence"]["status"] = "source_scored_by_provider"
    for pathway in (target.get("pathways") or []) if target else []:
        if (isinstance(pathway, dict) and pathway.get("id")
                and isinstance(pathway.get("url"), str) and pathway["url"].startswith("https://")):
            priority_dimension_evidence["pathway_relevance"]["unscored_evidence"].append({
                "provider": "Reactome", "source_record_id": str(pathway["id"]),
                "source_url": str(pathway["url"]),
            })
    if priority_dimension_evidence["pathway_relevance"]["unscored_evidence"]:
        priority_dimension_evidence["pathway_relevance"]["status"] = "source_records_available_score_unavailable"
    for edge in edges:
        if edge.get("relationship") == "drug_mechanism_target" and edge.get("target") == f"target:{target_id}":
            priority_dimension_evidence["drug_target_interaction"]["unscored_evidence"].append({
                "provider": edge.get("provider"), "source_record_id": edge.get("source"),
                "source_url": edge.get("source_url"),
            })
    if priority_dimension_evidence["drug_target_interaction"]["unscored_evidence"]:
        priority_dimension_evidence["drug_target_interaction"]["status"] = "source_records_available_score_unavailable"
    priority_dimensions_available = [
        dimension for dimension, item in priority_dimension_evidence.items()
        if item["status"] == "source_scored_by_provider"
    ]
    priority_dimensions_missing = [
        dimension for dimension, item in priority_dimension_evidence.items()
        if item["status"] == "not_assessed"
    ]
    priority_dimensions_unscored = [
        dimension for dimension, item in priority_dimension_evidence.items()
        if item["status"] == "source_records_available_score_unavailable"
    ]
    return {
        "schema": SCHEMA,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "research_question": _text(research_question, 500),
        "query": {"target_id": target_id, "compound_id": compound_id, "trial_ids": trial_ids},
        "graph": {"nodes": nodes, "edges": edges},
        "evidence_records": evidence_records,
        "evidence_record_count": len(evidence_records),
        "evidence_assessments": evidence_assessments,
        "contradiction_assessment": contradiction_assessment,
        "sources": sources,
        "coverage": {
            "node_count": len(nodes), "edge_count": len(edges),
            "trial_records": sum(1 for node in nodes if node["type"] == "clinical_trial"),
            "publication_records": sum(1 for node in nodes if node["type"] == "publication"),
            "activity_records": sum(1 for node in nodes if node["type"] == "assay_activity"),
        },
        "research_gaps": gaps,
        "hypothesis_candidates": hypothesis_candidates,
        "follow_up_queue": follow_up_queue,
        "target_review": {
            "target_id": target_id or None,
            "status": "source_context_available" if target else ("identifier_only" if target_id else "not_requested"),
            "pathway_records": len(target.get("pathways") or []) if target else 0,
            "drug_mechanism_links": sum(1 for edge in edges if edge["relationship"] == "drug_mechanism_target"),
            "biological_priority_score": None,
            "disease_association_count": len(disease_associations),
            "top_disease_associations": sorted(
                disease_associations,
                key=lambda item: (-float(item.get("association_score") or 0), str(item.get("disease_id") or "")),
            )[:10],
            "priority_assessment": {
                "status": "insufficient_evidence",
                "available_dimensions": priority_dimensions_available,
                "missing_dimensions": priority_dimensions_missing,
                "unscored_dimensions": priority_dimensions_unscored,
                "dimension_evidence": priority_dimension_evidence,
                "composite_score": None,
                "note": (
                    "Open Targets disease-association scores are exposed as one source-specific dimension. "
                    "A composite therapeutic target-priority score is withheld until the remaining dimensions "
                    "have independently assessed, source-backed values."
                ),
            },
            "priority_note": "Disease association is not a complete therapeutic target-prioritization score.",
        },
        "interpretation_boundary": (
            "This dossier organizes public source records and explicit provider relationships. "
            "Search matches, database associations and assay records do not establish causality, "
            "clinical efficacy, safety, target validity or treatment recommendations."
        ),
    }

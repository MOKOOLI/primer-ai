import asyncio
import unittest
from unittest.mock import patch

from fastapi import APIRouter, HTTPException

from pharma_dossier import build_intelligence_dossier
from pharma_routes_research import register_research_routes
from pharma_normalize import normalize_publications, normalize_target_associations


class PharmaDossierTests(unittest.TestCase):
    def test_open_targets_associations_are_normalized_and_sorted(self):
        result = normalize_target_associations({"target": {
            "id": "ENSG00000141510", "approvedSymbol": "TP53",
            "associatedDiseases": {"rows": [
                {"score": 0.4, "disease": {"id": "EFO_0001", "name": "Disease A"},
                 "datatypeScores": [{"id": "genetic_association", "score": 0.3}]},
                {"score": 0.9, "disease": {"id": "EFO_0002", "name": "Disease B"},
                 "datatypeScores": [{"id": "somatic_mutation", "score": 0.8}]},
                {"score": 1.4, "disease": {"id": "EFO_BAD", "name": "Invalid"}},
            ]},
        }})
        self.assertEqual(result["association_count"], 2)
        self.assertEqual(result["associated_diseases"][0]["disease_id"], "EFO_0002")
        self.assertEqual(result["associated_diseases"][0]["association_score"], 0.9)
        self.assertTrue(result["associated_diseases"][0]["source_url"].startswith(
            "https://platform.opentargets.org/target/"))

    def test_only_explicit_provider_relationships_become_edges(self):
        dossier = build_intelligence_dossier(
            target_id="ENSG00000141510",
            compound_id="CHEMBL25",
            target={"id": "ENSG00000141510", "symbol": "TP53",
                    "retrieved_at": "2026-12-22T09:00:00Z", "license": "CC0",
                    "source_url": "https://platform.opentargets.org/target/ENSG00000141510",
                    "protein_accessions": [{"accession": "P04637", "source": "uniprot_swissprot"}],
                    "pathways": [
                {"id": "R-HSA-12345", "name": "Example pathway", "url": "https://reactome.org/content/detail/R-HSA-12345"}
            ]},
            drug={"id": "CHEMBL25", "name": "Example", "targets": [
                {"ensembl_id": "ENSG00000141510", "symbol": "TP53", "url": "https://platform.opentargets.org/target/ENSG00000141510"}
            ]},
            compound={"id": "CHEMBL25", "name": "Example compound"},
            activities={"items": [{"activity_id": 9, "standard_type": "IC50", "standard_value": "10",
                                   "standard_units": "nM", "target_chembl_id": "CHEMBL240",
                                   "target_pref_name": "Example protein", "target_url": "https://www.ebi.ac.uk/chembl/api/data/target/CHEMBL240.json",
                                   "source_url": "https://www.ebi.ac.uk/chembl/api/data/activity.json"}]},
            trials=[{"id": "NCT00000001", "title": "Trial record", "status": "RECRUITING"}],
            publications=[{"id": "12345", "title": "Publication", "url": "https://europepmc.org/article/MED/12345"}],
            source_status={key: {"status": "available"} for key in
                           ("open_targets", "chembl", "clinical_trials", "europe_pmc")},
        )
        edges = dossier["graph"]["edges"]
        node_ids = {node["id"] for node in dossier["graph"]["nodes"]}
        self.assertTrue(all(edge["source"] in node_ids and edge["target"] in node_ids for edge in edges))
        relationships = {edge["relationship"] for edge in edges}
        self.assertIn("drug_mechanism_target", relationships)
        self.assertIn("target_has_pathway", relationships)
        self.assertIn("target_maps_to_uniprot_accession", relationships)
        protein_node = next(node for node in dossier["graph"]["nodes"] if node["id"] == "protein:P04637")
        self.assertEqual(protein_node["metadata"]["uniprot_url"], "https://www.uniprot.org/uniprotkb/P04637")
        self.assertTrue(any(item["source_record_id"] == "ENSG00000141510:P04637"
                            for item in dossier["evidence_records"]))
        target_node = next(node for node in dossier["graph"]["nodes"] if node["id"] == "target:ENSG00000141510")
        self.assertEqual(target_node["provenance"]["retrieved_at"], "2026-12-22T09:00:00Z")
        self.assertEqual(target_node["provenance"]["license"], "CC0")
        self.assertEqual(target_node["provenance"]["source_record_id"], "ENSG00000141510")
        self.assertIn("compound_has_recorded_activity", relationships)
        self.assertIn("assay_record_targets", relationships)
        self.assertTrue(all(edge["basis"] in {
            "explicit_provider_record", "open_targets_protein_identifier_cross_reference"
        } for edge in edges))
        self.assertFalse(any(edge["target"] == "clinical_trial:NCT00000001" for edge in edges))
        self.assertFalse(any(edge["target"] == "publication:12345" for edge in edges))

    def test_dossier_includes_only_evidence_grounded_hypothesis_leads(self):
        dossier = build_intelligence_dossier(
            target_id="ENSG00000141510",
            compound_id="CHEMBL25",
            target={"id": "ENSG00000141510", "symbol": "TP53", "pathways": [
                {"id": "R-HSA-1", "name": "Cell cycle", "url": "https://reactome.org/content/detail/R-HSA-1"}
            ]},
            drug={"id": "CHEMBL25", "name": "Example drug", "targets": [
                {"ensembl_id": "ENSG00000141510", "symbol": "TP53",
                 "url": "https://platform.opentargets.org/target/ENSG00000141510"}
            ]},
            compound={"id": "CHEMBL25", "name": "Example compound"},
            activities={"items": [{"activity_id": 123, "standard_type": "IC50",
                                   "standard_value": "10", "standard_units": "nM",
                                   "target_chembl_id": "CHEMBL240", "target_pref_name": "Kinase",
                                   "source_url": "https://www.ebi.ac.uk/chembl/api/data/activity/123"}]},
        )
        self.assertEqual(len(dossier["hypothesis_candidates"]), 2)
        self.assertTrue(all(item["review_required"] for item in dossier["hypothesis_candidates"]))
        self.assertTrue(all(item["evidence"] and item["validation_requirements"]
                            for item in dossier["hypothesis_candidates"]))

    def test_partial_source_failures_are_visible_as_gaps(self):
        dossier = build_intelligence_dossier(
            target_id="ENSG00000141510",
            source_status={
                "open_targets": {"status": "available"},
                "chembl": {"status": "failed", "error": "timeout"},
                "clinical_trials": {"status": "not_requested"},
                "europe_pmc": {"status": "available"},
            },
        )
        gaps = {item["source"]: item for item in dossier["research_gaps"]}
        self.assertEqual(gaps["chembl"]["status"], "failed")
        self.assertEqual(gaps["clinical_trials"]["status"], "not_requested")
        self.assertEqual(dossier["coverage"]["node_count"], 0)

    def test_partial_target_context_is_not_reported_as_fully_available(self):
        dossier = build_intelligence_dossier(
            target_id="ENSG00000141510",
            target={
                "id": "ENSG00000141510", "symbol": "TP53",
                "source_url": "https://platform.opentargets.org/target/ENSG00000141510",
                "retrieved_at": "2026-12-30T12:00:00Z",
                "pathways": [], "associated_diseases": [], "protein_accessions": [],
                "target_context_status": {
                    "pathways": "available",
                    "disease_associations": "failed",
                    "protein_cross_references": "available",
                },
            },
            source_status={"open_targets": {"status": "available"}},
        )
        source = next(item for item in dossier["sources"] if item["provider"] == "Open Targets Platform")
        self.assertEqual(source["status"], "partial")
        gap = next(item for item in dossier["research_gaps"] if item["source"] == "open_targets")
        self.assertEqual(gap["status"], "partial")
        self.assertIn("one_or_more_target_context_components_unavailable", source["error"])

    def test_duplicate_records_are_deduplicated_and_counts_are_derived(self):
        dossier = build_intelligence_dossier(
            compound_id="CHEMBL25",
            compound={"id": "CHEMBL25", "name": "Example"},
            activities={"items": [
                {"activity_id": 9, "standard_type": "IC50"},
                {"activity_id": 9, "standard_type": "IC50"},
            ]},
        )
        nodes = dossier["graph"]["nodes"]
        self.assertEqual(sum(node["type"] == "assay_activity" for node in nodes), 1)
        self.assertEqual(dossier["coverage"]["activity_records"], 1)
        self.assertEqual(sum(edge["relationship"] == "compound_has_recorded_activity"
                             for edge in dossier["graph"]["edges"]), 1)
        self.assertEqual(len(dossier["research_gaps"]), 5)

    def test_partial_provider_records_never_create_dangling_edges(self):
        dossier = build_intelligence_dossier(
            compound_id="CHEMBL25",
            # The selected compound record is absent, but activity rows exist.
            activities={"items": [
                {"activity_id": 11, "standard_type": "IC50", "target_chembl_id": "CHEMBL240"},
            ]},
            target_id="ENSG00000141510",
            target={"id": "ENSG00000141510", "symbol": "TP53",
                    "pathways": [{"name": "Pathway with missing identifier"}]},
        )
        node_ids = {node["id"] for node in dossier["graph"]["nodes"]}
        self.assertTrue(all(edge["source"] in node_ids and edge["target"] in node_ids
                            for edge in dossier["graph"]["edges"]))
        self.assertFalse(any(edge["relationship"] == "compound_has_recorded_activity"
                             for edge in dossier["graph"]["edges"]))
        self.assertFalse(any(edge["relationship"] == "target_has_pathway"
                             for edge in dossier["graph"]["edges"]))


    def test_dossier_includes_open_targets_disease_associations_and_metadata_assessments(self):
        retrieved = "2026-12-30T13:00:00Z"
        dossier = build_intelligence_dossier(
            target_id="ENSG00000141510",
            target={
                "id": "ENSG00000141510", "symbol": "TP53",
                "source_url": "https://platform.opentargets.org/target/ENSG00000141510",
                "retrieved_at": retrieved,
                "pathways": [],
                "associated_diseases": [{
                    "disease_id": "EFO_0001", "disease_name": "Example disease",
                    "association_score": 0.87,
                    "datatype_scores": [{"id": "genetic_association", "score": 0.72}],
                    "source_url": "https://platform.opentargets.org/target/ENSG00000141510?tab=associations",
                    "retrieved_at": retrieved,
                }],
            },
            trials=[{
                "id": "NCT00000001", "title": "Registry record",
                "study_type": "OBSERVATIONAL", "status": "COMPLETED",
                "enrollment_count": 100, "conditions": ["Example disease"],
                "primary_outcomes": [{"measure": "Outcome"}], "sponsor": "Sponsor",
                "eligibility_criteria": "Adults",
                "source_url": "https://clinicaltrials.gov/study/NCT00000001",
                "retrieved_at": retrieved,
            }],
            source_status={"open_targets": {"status": "available"}},
        )
        disease = next(node for node in dossier["graph"]["nodes"] if node["id"] == "disease:EFO_0001")
        self.assertEqual(disease["metadata"]["association_score"], 0.87)
        edge = next(edge for edge in dossier["graph"]["edges"]
                    if edge["relationship"] == "target_associated_with_disease")
        self.assertEqual(edge["basis"], "open_targets_association_score")
        self.assertEqual(edge["evidence"]["association_score"], 0.87)
        self.assertEqual(dossier["target_review"]["top_disease_associations"][0]["disease_id"], "EFO_0001")
        association_evidence = next(
            item for item in dossier["evidence_records"]
            if item["source_record_id"] == "ENSG00000141510:EFO_0001"
        )
        self.assertIn("CC0", association_evidence["license"])
        self.assertEqual(dossier["target_review"]["priority_assessment"]["available_dimensions"],
                         ["disease_relevance", "human_genetic_evidence"])
        dimensions = dossier["target_review"]["priority_assessment"]["dimension_evidence"]
        self.assertEqual(dimensions["disease_relevance"]["scored_evidence"][0]["value"], 0.87)
        self.assertEqual(dimensions["human_genetic_evidence"]["scored_evidence"][0]["value"], 0.72)
        self.assertEqual(dimensions["pathway_relevance"]["status"], "not_assessed")
        self.assertIsNone(dossier["target_review"]["priority_assessment"]["composite_score"])
        self.assertEqual(dossier["evidence_assessments"]["clinical_trials"][0]["assessment"]["score"], 100)
        self.assertEqual(dossier["evidence_assessments"]["clinical_trials"][0]["study_characterization"]["design"]["classification"], "observational")
        self.assertEqual(dossier["contradiction_assessment"]["clusters"], [])

    def test_unrequested_sources_are_not_reported_as_success(self):
        dossier = build_intelligence_dossier()
        self.assertTrue(all(source["status"] == "not_requested" for source in dossier["sources"]))
        self.assertEqual(dossier["graph"]["edges"], [])

    def test_literal_mentions_are_review_required_and_follow_up_is_coverage_based(self):
        dossier = build_intelligence_dossier(
            target_id="ENSG00000141510",
            compound_id="CHEMBL25",
            research_question="TP53 CHEMBL25",
            target={"id": "ENSG00000141510", "symbol": "TP53", "pathways": []},
            compound={"id": "CHEMBL25", "name": "Example compound"},
            trials=[{"id": "NCT00000001", "title": "Study", "interventions": [
                {"name": "Example compound", "type": "DRUG"}
            ], "source_url": "https://clinicaltrials.gov/study/NCT00000001"}],
            publications=[{"id": "123", "title": "TP53 and Example compound", "url": "https://europepmc.org/article/MED/123"}],
            source_status={
                "open_targets": {"status": "available"},
                "chembl": {"status": "failed", "error": "timeout"},
                "clinical_trials": {"status": "available"},
                "europe_pmc": {"status": "available"},
            },
        )
        bases = {edge["basis"] for edge in dossier["graph"]["edges"]}
        self.assertIn("exact_name_match_review_required", bases)
        self.assertIn("literal_text_match_review_required", bases)
        self.assertIsNone(dossier["target_review"]["biological_priority_score"])
        self.assertEqual(dossier["target_review"]["status"], "source_context_available")
        self.assertEqual(dossier["follow_up_queue"][0]["source"], "chembl")


    def test_dossier_exposes_canonical_source_evidence_records(self):
        retrieved = "2026-12-30T12:00:00Z"
        dossier = build_intelligence_dossier(
            target_id="ENSG00000141510",
            compound_id="CHEMBL25",
            target={
                "id": "ENSG00000141510", "symbol": "TP53", "retrieved_at": retrieved,
                "source_url": "https://platform.opentargets.org/target/ENSG00000141510",
                "pathways": [{
                    "id": "R-HSA-12345", "name": "Example pathway",
                    "url": "https://reactome.org/content/detail/R-HSA-12345",
                    "retrieved_at": retrieved,
                }],
            },
            compound={
                "id": "CHEMBL25", "name": "Example compound", "retrieved_at": retrieved,
                "molecule_url": "https://www.ebi.ac.uk/chembl/explore/compound/CHEMBL25",
            },
            activities={"items": [{
                "activity_id": 99, "retrieved_at": retrieved,
                "source_url": "https://www.ebi.ac.uk/chembl/api/data/activity.json",
            }]},
            trials=[{
                "id": "NCT00000001", "retrieved_at": retrieved,
                "source_url": "https://clinicaltrials.gov/study/NCT00000001",
            }],
            publications=[{
                "id": "12345", "retrieved_at": retrieved,
                "url": "https://europepmc.org/article/MED/12345",
            }],
        )
        self.assertEqual(dossier["evidence_record_count"], 6)
        self.assertEqual(len(dossier["evidence_records"]), 6)
        self.assertTrue(all(item["schema_version"] == "bioaiflow-biomedical-evidence/v1"
                            for item in dossier["evidence_records"]))
        self.assertTrue(all(item["source_url"].startswith("https://")
                            for item in dossier["evidence_records"]))
        self.assertTrue(all(item["retrieved_at"] for item in dossier["evidence_records"]))


class PubChemCandidateDossierTests(unittest.TestCase):
    def test_name_search_candidate_is_provenanced_but_not_linked_as_identity(self):
        dossier = build_intelligence_dossier(
            compound_id="CHEMBL25",
            compound={"id": "CHEMBL25", "name": "Example molecule"},
            pubchem={"item": {
                "cid": 12345, "molecular_formula": "C10H12N2",
                "molecular_weight": "160.22", "inchikey": "ABCDEFGHIJKLMN-ABCDEFGHIJ-A",
                "source_record_id": "12345",
                "source_url": "https://pubchem.ncbi.nlm.nih.gov/compound/12345",
                "retrieved_at": "2026-12-30T18:00:00Z",
            }},
        )
        candidate = next(node for node in dossier["graph"]["nodes"] if node["id"] == "pubchem_candidate:12345")
        self.assertTrue(candidate["metadata"]["identity_review_required"])
        self.assertFalse(any(edge["source"] == "compound:CHEMBL25" and edge["target"] == candidate["id"]
                             for edge in dossier["graph"]["edges"]))
        self.assertTrue(any(item["provider"] == "PubChem" and item["source_record_id"] == "12345"
                            for item in dossier["evidence_records"]))


class EuropePmcPublicationNormalizationTests(unittest.TestCase):
    def test_publication_identifiers_types_dates_and_access_metadata_are_preserved(self):
        rows = normalize_publications({
            "resultList": {"result": [{
                "pmid": "12345678", "pmcid": "PMC7654321", "doi": "10.1000/example",
                "title": "A clinical research article", "authorString": "A Author et al.",
                "journalTitle": "Example Journal", "journalIssn": "1234-5678",
                "pubYear": "2024", "firstPublicationDate": "2024-02-03",
                "pubTypeList": {"pubType": ["Journal Article", "Clinical Trial"]},
                "isOpenAccess": "Y", "license": "CC BY",
                "abstractText": "A short abstract.",
            }]},
        }, "example query")
        self.assertEqual(len(rows), 1)
        item = rows[0]
        self.assertEqual(item["pmid"], "12345678")
        self.assertEqual(item["pmcid"], "PMC7654321")
        self.assertEqual(item["doi"], "10.1000/example")
        self.assertEqual(item["publication_types"], ["Journal Article", "Clinical Trial"])
        self.assertTrue(item["is_open_access"])
        self.assertEqual(item["open_access_status"], "CC BY")
        self.assertEqual(item["abstract"], "A short abstract.")
        self.assertTrue(item["doi_url"].startswith("https://doi.org/"))


class PharmaTargetAssociationRankingRouteTests(unittest.TestCase):
    def test_route_fetches_and_ranks_exact_target_association_scores(self):
        router = APIRouter()
        async def fake_cached(_key, loader, _ttl=None):
            from datetime import datetime, timezone
            return loader(), datetime.now(timezone.utc)

        register_research_routes(
            router, get_current_user=lambda: None, cached=fake_cached, load_drug=None
        )
        route = next(
            item.endpoint for item in router.routes
            if getattr(item, "path", None) == "/intelligence/targets/association-ranking"
        )

        def fake_query(query, variables):
            target_id = variables["id"]
            score = 0.9 if target_id.endswith("511") else 0.4
            return {"target": {
                "id": target_id, "approvedSymbol": "BRCA1" if score > 0.5 else "TP53",
                "associatedDiseases": {"rows": [{
                    "score": score, "disease": {"id": "EFO_0001", "name": "Disease"},
                    "datatypeScores": [{"id": "genetic_association", "score": score}],
                }]},
            }}

        with patch("pharma_routes_research._ot_query", side_effect=fake_query):
            result = asyncio.run(route(
                disease_id="EFO_0001",
                target_ids=["ENSG00000141510", "ENSG00000141511"],
                user={"id": 1},
            ))
        self.assertEqual(result["ranking"][0]["target_id"], "ENSG00000141511")
        self.assertEqual(result["ranking"][0]["association_score"], 0.9)
        self.assertEqual(result["retrieved_target_count"], 2)


class PharmaDossierPrivacyPropagationTests(unittest.TestCase):
    def test_private_mode_and_privacy_setting_errors_are_not_swallowed(self):
        class BlockedEgress:
            def __init__(self, status_code):
                self.status_code = status_code

            async def run_external(self, fn, provider, operation, args):
                raise HTTPException(
                    status_code=self.status_code,
                    detail="External research calls are blocked by privacy settings",
                )

        for status_code in (403, 503):
            with self.subTest(status_code=status_code):
                router = APIRouter()
                register_research_routes(
                    router,
                    get_current_user=lambda: None,
                    cached=None,
                    load_drug=None,
                    egress=BlockedEgress(status_code),
                )
                route = next(
                    item.endpoint for item in router.routes
                    if getattr(item, "path", None) == "/intelligence/dossier"
                )
                with self.assertRaises(HTTPException) as raised:
                    asyncio.run(route(
                        target_id="ENSG00000141510",
                        compound_id="",
                        trial_ids=[],
                        research_question="",
                        user={"id": 7},
                    ))
                self.assertEqual(raised.exception.status_code, status_code)


if __name__ == "__main__":
    unittest.main()

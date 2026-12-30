import unittest

from pharma_hypotheses import build_hypothesis_candidates


def node(identifier, label, provider="Open Targets Platform"):
    return {
        "id": identifier, "label": label, "provider": provider,
        "source_url": "https://example.org/" + identifier,
        "provenance": {"source_url": "https://example.org/" + identifier,
                       "source_record_id": identifier, "provider": provider},
    }


class PharmaHypothesisCandidateTests(unittest.TestCase):
    def test_only_explicit_supported_graph_paths_create_candidates(self):
        graph = {
            "nodes": [
                node("drug:CHEMBL25", "Example drug"),
                node("target:ENSG1", "TP53"),
                node("pathway:R-HSA-1", "Cell cycle", "Reactome"),
                node("compound:CHEMBL25", "Example compound", "ChEMBL"),
                {**node("assay_activity:123", "IC50", "ChEMBL"),
                 "metadata": {"value": "10", "units": "nM"}},
                node("chembl_target:CHEMBL240", "Example kinase", "ChEMBL"),
            ],
            "edges": [
                {"source": "drug:CHEMBL25", "target": "target:ENSG1",
                 "relationship": "drug_mechanism_target", "basis": "explicit_provider_record"},
                {"source": "target:ENSG1", "target": "pathway:R-HSA-1",
                 "relationship": "target_has_pathway", "basis": "explicit_provider_record"},
                {"source": "compound:CHEMBL25", "target": "assay_activity:123",
                 "relationship": "compound_has_recorded_activity", "basis": "explicit_provider_record"},
                {"source": "assay_activity:123", "target": "chembl_target:CHEMBL240",
                 "relationship": "assay_record_targets", "basis": "explicit_provider_record"},
            ],
        }
        candidates = build_hypothesis_candidates(graph, "drug resistance in lung cancer")
        self.assertEqual(len(candidates), 2)
        self.assertEqual({item["rule"] for item in candidates}, {
            "drug_mechanism_target+target_has_pathway",
            "compound_activity_assay_target",
        })
        for item in candidates:
            self.assertTrue(item["review_required"])
            self.assertEqual(item["evidence_level"], "exploratory_source_linked")
            self.assertTrue(item["evidence"])
            self.assertTrue(all(ref["source_url"].startswith("https://") for ref in item["evidence"]))
            self.assertTrue(item["validation_requirements"])
            self.assertIn("drug resistance in lung cancer", " ".join(item["validation_requirements"]))
            self.assertEqual(len(item["limitations"]), 3)

    def test_literal_mention_or_review_required_edge_never_generates_hypothesis(self):
        graph = {
            "nodes": [node("compound:CHEMBL25", "Example compound", "ChEMBL"),
                      node("publication:123", "A paper", "Europe PMC")],
            "edges": [
                {"source": "compound:CHEMBL25", "target": "publication:123",
                 "relationship": "publication_text_mentions_compound_name",
                 "basis": "literal_text_match_review_required"},
            ],
        }
        self.assertEqual(build_hypothesis_candidates(graph), [])

    def test_partial_or_dangling_paths_are_ignored_and_output_is_bounded(self):
        graph = {
            "nodes": [node("drug:1", "Drug"), node("target:1", "Target")],
            "edges": [
                {"source": "drug:1", "target": "target:1",
                 "relationship": "drug_mechanism_target", "basis": "explicit_provider_record"},
                {"source": "target:1", "target": "pathway:missing",
                 "relationship": "target_has_pathway", "basis": "explicit_provider_record"},
            ],
        }
        self.assertEqual(build_hypothesis_candidates(graph), [])
        self.assertEqual(build_hypothesis_candidates({"nodes": [], "edges": []}, limit=100), [])

    def test_candidate_ids_are_deterministic(self):
        graph = {
            "nodes": [node("drug:1", "Drug"), node("target:1", "Target"),
                      node("pathway:1", "Pathway")],
            "edges": [
                {"source": "drug:1", "target": "target:1", "relationship": "drug_mechanism_target"},
                {"source": "target:1", "target": "pathway:1", "relationship": "target_has_pathway"},
            ],
        }
        first = build_hypothesis_candidates(graph)
        second = build_hypothesis_candidates(graph)
        self.assertEqual(first[0]["id"], second[0]["id"])


if __name__ == "__main__":
    unittest.main()

import unittest

from pharma_target_prioritization import DIMENSIONS, prioritize_targets, rank_targets_for_disease, score_target


WEIGHTS = {key: 1 / len(DIMENSIONS) for key in DIMENSIONS}
REF = [{"provider": "Open Targets", "source_record_id": "record-1",
        "source_url": "https://platform.opentargets.org/target/ENSG00000141510"}]


def target(identifier, values=None):
    values = values or {}
    return {
        "target_id": identifier,
        "dimensions": {
            key: {"value": value, "evidence_refs": REF}
            for key, value in values.items()
        },
    }


class TargetPrioritizationTests(unittest.TestCase):
    def test_live_association_ranking_sorts_exact_disease_scores_and_keeps_missing_unranked(self):
        targets = [
            {"target_id": "ENSG00000141510", "status": "available", "record": {
                "symbol": "TP53", "associated_diseases": [{
                    "disease_id": "EFO_0001", "association_score": 0.42,
                    "source_url": "https://platform.opentargets.org/target/ENSG00000141510?tab=associations",
                }]
            }},
            {"target_id": "ENSG00000141511", "status": "available", "record": {
                "symbol": "BRCA1", "associated_diseases": [{
                    "disease_id": "EFO_0001", "association_score": 0.88,
                    "source_url": "https://platform.opentargets.org/target/ENSG00000141511?tab=associations",
                }]
            }},
            {"target_id": "ENSG00000141512", "status": "available", "record": {
                "symbol": "EGFR", "associated_diseases": []
            }},
            {"target_id": "ENSG00000141513", "status": "failed", "error": "timeout"},
        ]
        result = rank_targets_for_disease(targets, disease_id="EFO_0001")
        self.assertEqual(result["ranking"][0]["target_id"], "ENSG00000141511")
        self.assertEqual(result["ranking"][0]["association_score"], 0.88)
        self.assertEqual(result["ranking"][1]["target_id"], "ENSG00000141510")
        self.assertEqual(result["ranking"][2]["status"], "no_association_record_returned")
        self.assertEqual(result["ranking"][3]["status"], "provider_failed")
        self.assertIn("not a multidimensional", result["limitations"][0])

    def test_partial_provider_status_is_preserved_and_can_rank_returned_evidence(self):
        targets = [
            {"target_id": "ENSG00000141510", "status": "partial", "record": {
                "symbol": "TP53", "associated_diseases": [{
                    "disease_id": "EFO_0001", "association_score": 0.42,
                    "source_url": "https://platform.opentargets.org/target/ENSG00000141510?tab=associations",
                }]
            }},
            {"target_id": "ENSG00000141511", "status": "partial", "record": {
                "symbol": "BRCA1", "associated_diseases": None
            }},
            {"target_id": "ENSG00000141512", "status": "not_requested"},
        ]
        result = rank_targets_for_disease(targets, disease_id="EFO_0001")
        self.assertEqual(result["ranking"][0]["status"], "ranked_by_association_score_partial_data")
        self.assertEqual(result["ranking"][0]["provider_status"], "partial")
        self.assertEqual(result["ranking"][1]["status"], "partial_no_association_record_returned")
        self.assertEqual(result["ranking"][2]["status"], "provider_not_requested")
        self.assertIsNone(result["ranking"][1]["association_score"])

    def test_unknown_provider_status_is_rejected(self):
        with self.assertRaises(ValueError):
            rank_targets_for_disease(
                [{"target_id": "ENSG00000141510", "status": "mystery"}],
                disease_id="EFO_0001",
            )

    def test_full_evidence_score_is_deterministic_and_explainable(self):
        values = {key: 0.8 for key in DIMENSIONS}
        result = score_target(target("ENSG00000141510", values),
                              weights=WEIGHTS, minimum_weight_coverage=0.8)
        self.assertEqual(result["status"], "provisional_score")
        self.assertEqual(result["score_0_100"], 80.0)
        self.assertEqual(result["weight_coverage"], 1.0)
        self.assertEqual(result["methodology_version"], "bioaiflow-target-prioritization/0.1.0")

    def test_missing_dimensions_are_not_imputed(self):
        result = score_target(target("ENSG00000141510", {"disease_relevance": 1.0}),
                              weights=WEIGHTS, minimum_weight_coverage=0.5)
        self.assertIsNone(result["score_0_100"])
        self.assertEqual(len(result["missing_dimensions"]), len(DIMENSIONS) - 1)
        self.assertEqual(result["status"], "insufficient_evidence")

    def test_partial_score_requires_explicit_coverage_threshold(self):
        values = {key: 0.5 for key in DIMENSIONS[:6]}
        result = score_target(target("ENSG00000141510", values),
                              weights=WEIGHTS, minimum_weight_coverage=0.5)
        self.assertEqual(result["status"], "provisional_score")
        self.assertAlmostEqual(result["weight_coverage"], 6 / 9, places=3)

    def test_each_dimension_requires_provenance(self):
        bad = target("ENSG00000141510", {"disease_relevance": 0.7})
        bad["dimensions"]["disease_relevance"]["evidence_refs"] = []
        with self.assertRaises(ValueError):
            score_target(bad, weights=WEIGHTS, minimum_weight_coverage=0.5)

    def test_weights_must_be_explicit_and_sum_to_one(self):
        with self.assertRaises(ValueError):
            score_target(target("ENSG00000141510"), weights={}, minimum_weight_coverage=0.5)
        with self.assertRaises(ValueError):
            score_target(target("ENSG00000141510"), weights={key: 1 for key in DIMENSIONS},
                         minimum_weight_coverage=0.5)


    def test_evidence_reference_provider_host_is_validated(self):
        bad = target("ENSG00000141510", {"disease_relevance": 0.7})
        bad["dimensions"]["disease_relevance"]["evidence_refs"] = [{
            "provider": "Open Targets", "source_record_id": "fake",
            "source_url": "https://attacker.example/fake",
        }]
        with self.assertRaises(ValueError):
            score_target(bad, weights=WEIGHTS, minimum_weight_coverage=0.1)

    def test_ranking_is_stable_and_missing_scores_go_last(self):
        full_a = target("ENSG00000141510", {key: 0.9 for key in DIMENSIONS})
        full_b = target("ENSG00000141511", {key: 0.6 for key in DIMENSIONS})
        sparse = target("ENSG00000141512", {"disease_relevance": 1.0})
        results = prioritize_targets([full_b, sparse, full_a], weights=WEIGHTS,
                                     minimum_weight_coverage=0.8)
        self.assertEqual([item["target_id"] for item in results],
                         ["ENSG00000141510", "ENSG00000141511", "ENSG00000141512"])
        self.assertIsNone(results[-1]["score_0_100"])


if __name__ == "__main__":
    unittest.main()

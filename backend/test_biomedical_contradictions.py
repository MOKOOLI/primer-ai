import unittest

from biomedical_contradictions import assess_contradictions


def record(identifier, claim, context, polarity):
    return {
        "evidence_id": identifier,
        "claim_key": claim,
        "context_key": context,
        "finding_polarity": polarity,
    }


class BiomedicalContradictionTests(unittest.TestCase):
    def test_opposing_findings_same_claim_and_context_are_flagged(self):
        result = assess_contradictions([
            record("e1", "gene-x-disease-y", "human-lung-tissue", "supports"),
            record("e2", "gene-x-disease-y", "human-lung-tissue", "refutes"),
        ])
        self.assertEqual(result["clusters"][0]["status"], "conflicting_evidence")
        self.assertEqual(result["clusters"][0]["record_count"], 2)
        self.assertEqual(result["clusters"][0]["supporting_record_ids"], ["e1"])
        self.assertEqual(result["clusters"][0]["refuting_record_ids"], ["e2"])

    def test_different_contexts_are_not_called_contradictions(self):
        result = assess_contradictions([
            record("e1", "gene-x-disease-y", "human-lung-tissue", "supports"),
            record("e2", "gene-x-disease-y", "mouse-liver", "refutes"),
        ])
        self.assertEqual(len(result["clusters"]), 2)
        self.assertNotIn("conflicting_evidence", {item["status"] for item in result["clusters"]})

    def test_unknown_or_missing_context_remains_unassessable(self):
        result = assess_contradictions([
            record("e1", "", "human", "supports"),
            record("e2", "claim", "context", "unknown"),
        ])
        self.assertEqual(result["clusters"], [])
        self.assertEqual(len(result["unassessable_records"]), 2)

    def test_same_direction_is_not_reported_as_conflict(self):
        result = assess_contradictions([
            record("e1", "claim", "context", "supports"),
            record("e2", "claim", "context", "supports"),
        ])
        self.assertEqual(result["clusters"][0]["status"], "consistent_support")

    def test_identical_duplicate_evidence_ids_are_deduplicated(self):
        result = assess_contradictions([
            record("e1", "claim", "context", "supports"),
            record("e1", "claim", "context", "supports"),
        ])
        self.assertEqual(result["clusters"][0]["record_count"], 1)

    def test_conflicting_duplicate_evidence_ids_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate evidence_id"):
            assess_contradictions([
                record("e1", "claim", "context", "supports"),
                record("e1", "claim", "context", "refutes"),
            ])


if __name__ == "__main__":
    unittest.main()

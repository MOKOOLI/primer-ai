"""Research Core integrity helpers: canonical hashes and lineage graph rules."""
import unittest

from research_core import MAX_METADATA_BYTES, _canonical_json, _would_cycle


class ResearchCoreTests(unittest.TestCase):
    def test_canonical_json_is_order_independent_and_hashes_content(self):
        first, first_hash = _canonical_json({"b": 2, "a": 1})
        second, second_hash = _canonical_json({"a": 1, "b": 2})
        self.assertEqual(first, second)
        self.assertEqual(first_hash, second_hash)
        self.assertEqual(len(first_hash), 64)

    def test_rejects_non_object_nan_and_oversized_metadata(self):
        for value in ([], "text", None, {"invalid": float("nan")}):
            with self.assertRaises(ValueError):
                _canonical_json(value)
        with self.assertRaisesRegex(ValueError, "256 KB"):
            _canonical_json({"payload": "x" * MAX_METADATA_BYTES})

    def test_lineage_cycle_detection(self):
        acyclic = [
            {"source_artifact_id": "a", "target_artifact_id": "b"},
            {"source_artifact_id": "a", "target_artifact_id": "c"},
            {"source_artifact_id": "c", "target_artifact_id": "d"},
        ]
        self.assertFalse(_would_cycle(acyclic, "b", "d"))
        self.assertTrue(_would_cycle(acyclic, "d", "a"))
        self.assertTrue(_would_cycle([], "a", "a"))


if __name__ == "__main__":
    unittest.main()

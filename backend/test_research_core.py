"""Research Core integrity helpers: canonical hashes and lineage graph rules."""
import unittest

import sqlalchemy

from research_core import validate_project_status_transition, next_review_status, MAX_METADATA_BYTES, _bounded_page, _canonical_json, _would_cycle, define_research_core_tables


class ProjectLifecycleTransitionTests(unittest.TestCase):
    def test_supported_lifecycle_transitions(self):
        self.assertEqual(validate_project_status_transition("draft", "active"), "active")
        self.assertEqual(validate_project_status_transition("active", "completed"), "completed")
        self.assertEqual(validate_project_status_transition("completed", "active"), "active")
        self.assertEqual(validate_project_status_transition("active", "archived"), "archived")
        self.assertEqual(validate_project_status_transition("archived", "draft"), "draft")

    def test_rejects_invalid_or_redundant_transitions(self):
        for current, requested in (("draft", "completed"), ("archived", "active"),
                                   ("active", "active"), ("draft", "unknown")):
            with self.subTest(current=current, requested=requested):
                with self.assertRaises(ValueError):
                    validate_project_status_transition(current, requested)


class PeerReviewWorkflowTests(unittest.TestCase):
    def test_review_event_status_transitions(self):
        self.assertEqual(next_review_status("open", "reviewer_comment"), "open")
        self.assertEqual(next_review_status("open", "author_response"), "responded")
        self.assertEqual(next_review_status("responded", "reviewer_comment"), "open")
        self.assertEqual(next_review_status("open", "decision", "revision_required"), "revision_required")
        self.assertEqual(next_review_status("revision_required", "author_response"), "responded")
        self.assertEqual(next_review_status("responded", "decision", "accepted"), "accepted")
        self.assertEqual(next_review_status("open", "decision", "closed"), "closed")

    def test_review_rejects_invalid_decisions_and_terminal_events(self):
        for current, event_type, decision in (("open", "decision", None), ("open", "decision", "unknown"), ("accepted", "author_response", None), ("closed", "reviewer_comment", None), ("unknown", "author_response", None)):
            with self.subTest(current=current, event_type=event_type, decision=decision):
                with self.assertRaises(ValueError):
                    next_review_status(current, event_type, decision)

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

    def test_research_core_schema_is_additive_and_has_version_uniqueness(self):
        metadata = sqlalchemy.MetaData()
        tables = define_research_core_tables(metadata)
        engine = sqlalchemy.create_engine("sqlite:///:memory:")
        metadata.create_all(engine)
        self.assertEqual(set(tables), {"artifacts", "versions", "lineage", "audit", "lifecycle", "reviews", "review_events"})
        self.assertTrue({"research_artifacts_v1", "research_artifact_versions_v1",
                         "research_lineage_edges_v1", "research_audit_events_v1",
                         "research_project_lifecycle_v1", "research_review_cycles_v1", "research_review_events_v1"}.issubset(
                             set(sqlalchemy.inspect(engine).get_table_names())))
        constraints = sqlalchemy.inspect(engine).get_unique_constraints("research_artifact_versions_v1")
        self.assertTrue(any(set(item["column_names"]) == {"artifact_id", "version_number"} for item in constraints))
        engine.dispose()

    def test_pagination_is_bounded_and_never_negative(self):
        self.assertEqual(_bounded_page(50, 25), (50, 25))
        self.assertEqual(_bounded_page(0, -10), (1, 0))
        self.assertEqual(_bounded_page(9999, 2_000_000), (200, 1_000_000))
        self.assertEqual(_bounded_page(9999, 2_000_000, maximum=500), (500, 1_000_000))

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

"""Research Core integrity helpers: canonical hashes and lineage graph rules."""
import unittest
from contextlib import asynccontextmanager
from datetime import datetime, timezone

import sqlalchemy
from fastapi import HTTPException

from research_core import (validate_project_status_transition, next_review_status, MAX_METADATA_BYTES, _bounded_page, _canonical_json, _would_cycle, define_research_core_tables, _cockpit_next_actions, _record_to_dict, create_research_core_router)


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

class _SQLiteRowCompat:
    """Mapping row with the positional access used by the production database adapter."""
    def __init__(self, mapping):
        self._mapping = mapping

    def __getitem__(self, key):
        if isinstance(key, int):
            return tuple(self._mapping.values())[key]
        return self._mapping[key]


class _SyncSQLiteDatabaseAdapter:
    """Async-shaped SQLite adapter with transaction support for router tests."""
    def __init__(self, engine):
        self.engine = engine
        self._connection = None

    @asynccontextmanager
    async def transaction(self):
        with self.engine.begin() as connection:
            self._connection = connection
            try:
                yield
            finally:
                self._connection = None

    async def execute(self, query):
        if self._connection is not None:
            return self._connection.execute(query)
        with self.engine.begin() as connection:
            return connection.execute(query)

    async def fetch_one(self, query):
        if self._connection is not None:
            row = self._connection.execute(query).mappings().first()
        else:
            with self.engine.connect() as connection:
                row = connection.execute(query).mappings().first()
        return _SQLiteRowCompat(row) if row is not None else None

    async def fetch_all(self, query):
        if self._connection is not None:
            return self._connection.execute(query).mappings().all()
        with self.engine.connect() as connection:
            return connection.execute(query).mappings().all()


class ProjectCockpitEndpointTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.metadata = sqlalchemy.MetaData()
        self.projects = sqlalchemy.Table(
            "bio_projects", self.metadata,
            sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
            sqlalchemy.Column("user_id", sqlalchemy.Integer, nullable=False),
        )
        self.tables = define_research_core_tables(self.metadata)
        self.engine = sqlalchemy.create_engine("sqlite:///:memory:")
        self.metadata.create_all(self.engine)
        with self.engine.begin() as connection:
            connection.execute(self.projects.insert(), [
                {"id": 10, "user_id": 7}, {"id": 20, "user_id": 8},
            ])
        self.database = _SyncSQLiteDatabaseAdapter(self.engine)
        router = create_research_core_router(
            database=self.database, tables=self.tables, projects_table=self.projects,
            get_current_user=lambda: None,
        )
        self.endpoints = {route.path.rsplit("/", 1)[-1]: route.endpoint
                          for route in router.routes if hasattr(route, "endpoint")}
        self.endpoint = next(route.endpoint for route in router.routes if route.path.endswith("/cockpit"))
        self.create_claim = next(route.endpoint for route in router.routes
                                 if route.path.endswith("/claims") and "POST" in route.methods)
        self.update_claim = next(route.endpoint for route in router.routes
                                 if route.path.endswith("/claims/{claim_id}"))
        self.link_claim_evidence = next(route.endpoint for route in router.routes
                                        if route.path.endswith("/claims/{claim_id}/evidence"))
        self.list_claims = next(route.endpoint for route in router.routes
                                if route.path.endswith("/claims") and "GET" in route.methods)
        self.create_deviation = next(route.endpoint for route in router.routes
                                     if route.path.endswith("/deviations") and "POST" in route.methods)
        self.update_deviation = next(route.endpoint for route in router.routes
                                     if route.path.endswith("/deviations/{deviation_id}"))
        self.list_deviations = next(route.endpoint for route in router.routes
                                    if route.path.endswith("/deviations") and "GET" in route.methods)
        self.create_milestone = next(route.endpoint for route in router.routes
                                     if route.path.endswith("/milestones") and "POST" in route.methods)
        self.update_milestone = next(route.endpoint for route in router.routes
                                     if route.path.endswith("/milestones/{milestone_id}"))
        self.create_task = next(route.endpoint for route in router.routes
                                if route.path.endswith("/tasks") and "POST" in route.methods)
        self.update_task = next(route.endpoint for route in router.routes
                                if route.path.endswith("/tasks/{task_id}"))

    def tearDown(self):
        self.engine.dispose()

    async def test_cockpit_aggregates_persisted_project_records(self):
        now = datetime(2026, 12, 21, tzinfo=timezone.utc)
        with self.engine.begin() as connection:
            connection.execute(self.tables["lifecycle"].insert().values(
                project_id=10, user_id=7, status="active", updated_at=now, updated_by=7))
            connection.execute(self.tables["artifacts"].insert(), [
                {"id": "a1", "project_id": 10, "user_id": 7, "artifact_type": "dataset",
                 "title": "Dataset", "external_ref": "", "created_at": now},
                {"id": "a2", "project_id": 10, "user_id": 7, "artifact_type": "figure",
                 "title": "Figure", "external_ref": "", "created_at": now},
            ])
            connection.execute(self.tables["reviews"].insert(), [
                {"id": "r1", "project_id": 10, "user_id": 7, "title": "Methods",
                 "scope": "", "status": "open", "created_at": now, "updated_at": now},
                {"id": "r2", "project_id": 10, "user_id": 7, "title": "Results",
                 "scope": "", "status": "responded", "created_at": now, "updated_at": now},
                {"id": "r3", "project_id": 10, "user_id": 7, "title": "Old review",
                 "scope": "", "status": "accepted", "created_at": now, "updated_at": now},
            ])
            connection.execute(self.tables["lineage"].insert().values(
                id="edge1", project_id=10, user_id=7, source_artifact_id="a1",
                target_artifact_id="a2", relationship="generated", created_at=now))
            connection.execute(self.tables["audit"].insert().values(
                id="event1", project_id=10, user_id=7, action="test.event",
                target_type="artifact", target_id="a1", details_json='{"source":"test"}',
                created_at=now))
        result = await self.endpoint(project_id=10, user={"id": 7})
        self.assertEqual(result["lifecycle"]["status"], "active")
        self.assertEqual(result["artifacts"], {"total": 2, "by_type": {"dataset": 1, "figure": 1}})
        self.assertEqual(result["reviews"]["total"], 3)
        self.assertEqual(result["reviews"]["needs_attention"], 1)
        self.assertEqual(result["reviews"]["awaiting_decision"], 1)
        self.assertEqual(result["lineage"]["relationships"], 1)
        self.assertEqual(result["audit"]["total"], 1)
        self.assertEqual(result["audit"]["recent"][0]["details"], {"source": "test"})
        self.assertIsNone(result["progress"]["percentage"])
        self.assertEqual(result["progress"]["state"], "not_measured")

    async def test_cockpit_is_owner_scoped_and_hides_other_users_projects(self):
        with self.assertRaises(HTTPException) as raised:
            await self.endpoint(project_id=20, user={"id": 7})
        self.assertEqual(raised.exception.status_code, 404)

    async def test_empty_project_reports_unknown_progress_and_first_artifact_action(self):
        result = await self.endpoint(project_id=10, user={"id": 7})
        self.assertEqual(result["lifecycle"]["status"], "draft")
        self.assertEqual(result["artifacts"]["total"], 0)
        self.assertEqual(result["progress"]["state"], "not_measured")
        self.assertIsNone(result["progress"]["percentage"])
        self.assertEqual(result["next_actions"][0]["key"], "register_first_artifact")

    async def test_tasks_and_milestones_persist_and_drive_measured_progress(self):
        milestone = await self.create_milestone(project_id=10, payload={
            "title": "Complete validation", "due_date": "2027-01-15",
        }, user={"id": 7})
        task = await self.create_task(project_id=10, payload={
            "title": "Run assay", "milestone_id": milestone["id"],
            "priority": "high", "due_date": "2027-01-10",
        }, user={"id": 7})
        await self.update_task(project_id=10, task_id=task["id"], payload={
            "status": "completed",
        }, user={"id": 7})
        await self.create_task(project_id=10, payload={
            "title": "Analyze results", "status": "blocked",
        }, user={"id": 7})
        snapshot = await self.endpoint(project_id=10, user={"id": 7})
        self.assertEqual(snapshot["progress"]["state"], "measured")
        self.assertEqual(snapshot["progress"]["percentage"], 50)
        self.assertEqual(snapshot["progress"]["completed"], 1)
        self.assertEqual(snapshot["progress"]["total"], 2)
        self.assertEqual(snapshot["progress"]["blocked"], 1)
        self.assertEqual(snapshot["milestones"]["total"], 1)
        self.assertEqual(snapshot["capabilities"]["tasks"], "available")
        self.assertEqual(snapshot["capabilities"]["deadlines"], "available")

    async def test_tasks_reject_foreign_milestones_and_invalid_dates(self):
        foreign = await self.create_milestone(project_id=20, payload={
            "title": "Private milestone",
        }, user={"id": 8})
        with self.assertRaises(HTTPException) as raised:
            await self.create_task(project_id=10, payload={
                "title": "Cross-project task", "milestone_id": foreign["id"],
            }, user={"id": 7})
        self.assertEqual(raised.exception.status_code, 404)
        with self.assertRaises(HTTPException) as raised:
            await self.create_task(project_id=10, payload={
                "title": "Bad date", "due_date": "next Friday",
            }, user={"id": 7})
        self.assertEqual(raised.exception.status_code, 422)

    async def test_task_update_is_owner_scoped(self):
        task = await self.create_task(project_id=10, payload={"title": "Private task"},
                                      user={"id": 7})
        with self.assertRaises(HTTPException) as raised:
            await self.update_task(project_id=20, task_id=task["id"],
                                   payload={"status": "completed"}, user={"id": 8})
        self.assertEqual(raised.exception.status_code, 404)

    async def test_claims_link_only_same_project_artifacts_and_never_self_certify(self):
        now = datetime(2026, 12, 21, tzinfo=timezone.utc)
        with self.engine.begin() as connection:
            connection.execute(self.tables["artifacts"].insert(), [
                {"id": "evidence-own", "project_id": 10, "user_id": 7,
                 "artifact_type": "dataset", "title": "Assay dataset",
                 "external_ref": "", "created_at": now},
                {"id": "evidence-foreign", "project_id": 20, "user_id": 8,
                 "artifact_type": "result", "title": "Private result",
                 "external_ref": "", "created_at": now},
            ])
        claim = await self.create_claim(project_id=10, payload={
            "claim_text": "Treatment increased marker expression.",
            "claim_type": "result", "section_ref": "Results",
        }, user={"id": 7})
        linked = await self.link_claim_evidence(project_id=10, claim_id=claim["id"], payload={
            "artifact_id": "evidence-own", "relationship": "supports",
            "notes": "Primary dataset for this comparison.",
        }, user={"id": 7})
        self.assertEqual(linked["validation"], "not_assessed")
        listing = await self.list_claims(project_id=10, user={"id": 7})
        self.assertEqual(listing["total"], 1)
        self.assertEqual(listing["items"][0]["evidence"][0]["artifact_id"], "evidence-own")
        self.assertIn("do not independently validate", listing["traceability_note"])
        with self.assertRaises(HTTPException) as raised:
            await self.link_claim_evidence(project_id=10, claim_id=claim["id"], payload={
                "artifact_id": "evidence-foreign", "relationship": "supports",
            }, user={"id": 7})
        self.assertEqual(raised.exception.status_code, 404)
        await self.update_claim(project_id=10, claim_id=claim["id"], payload={
            "status": "under_review",
        }, user={"id": 7})
        with self.assertRaises(HTTPException) as raised:
            await self.update_claim(project_id=20, claim_id=claim["id"], payload={
                "status": "revised",
            }, user={"id": 8})
        self.assertEqual(raised.exception.status_code, 404)

    async def test_quality_deviations_track_corrective_action_and_project_scope(self):
        now = datetime(2026, 12, 21, tzinfo=timezone.utc)
        with self.engine.begin() as connection:
            connection.execute(self.tables["artifacts"].insert().values(
                id="deviation-artifact", project_id=10, user_id=7,
                artifact_type="protocol", title="Approved protocol",
                external_ref="", created_at=now))
        created = await self.create_deviation(project_id=10, payload={
            "title": "Temperature excursion", "category": "protocol",
            "severity": "high", "description": "Recorded temperature exceeded the protocol range.",
            "impact": "Potential sample integrity impact.",
            "artifact_id": "deviation-artifact", "owner_label": "Lab lead",
        }, user={"id": 7})
        self.assertEqual(created["status"], "open")
        snapshot = await self.endpoint(project_id=10, user={"id": 7})
        self.assertEqual(snapshot["health"]["quality"], "needs_attention")
        self.assertEqual(snapshot["quality"]["active_deviations"], 1)
        self.assertEqual(snapshot["quality"]["critical_active"], 0)
        with self.assertRaises(HTTPException) as raised:
            await self.update_deviation(project_id=10, deviation_id=created["id"], payload={
                "status": "verified",
            }, user={"id": 7})
        self.assertEqual(raised.exception.status_code, 422)
        updated = await self.update_deviation(project_id=10, deviation_id=created["id"], payload={
            "root_cause": "Alarm response was delayed.",
            "corrective_action": "Update escalation and alarm response procedure.",
            "status": "verified",
        }, user={"id": 7})
        self.assertEqual(updated["status"], "verified")
        snapshot = await self.endpoint(project_id=10, user={"id": 7})
        self.assertEqual(snapshot["health"]["quality"], "recorded")
        self.assertEqual(snapshot["quality"]["active_deviations"], 0)
        listing = await self.list_deviations(project_id=10, status="verified", user={"id": 7})
        self.assertEqual(listing["total"], 1)
        self.assertEqual(listing["items"][0]["artifact_id"], "deviation-artifact")
        with self.assertRaises(HTTPException) as raised:
            await self.update_deviation(project_id=20, deviation_id=created["id"], payload={
                "status": "closed",
            }, user={"id": 8})
        self.assertEqual(raised.exception.status_code, 404)
        with self.assertRaises(HTTPException) as raised:
            await self.create_deviation(project_id=10, payload={
                "title": "Foreign link", "description": "Cross-project artifact should be rejected.",
                "artifact_id": "not-in-this-project",
            }, user={"id": 7})
        self.assertEqual(raised.exception.status_code, 404)

    async def test_malformed_audit_details_are_returned_as_empty_object(self):
        with self.engine.begin() as connection:
            connection.execute(self.tables["audit"].insert().values(
                id="broken", project_id=10, user_id=7, action="legacy.event",
                target_type="project", target_id="10", details_json="{invalid",
                created_at=datetime(2026, 12, 21, tzinfo=timezone.utc)))
        result = await self.endpoint(project_id=10, user={"id": 7})
        self.assertEqual(result["audit"]["recent"][0]["details"], {})


class ProjectCockpitHelperTests(unittest.TestCase):
    def test_next_actions_are_deterministic_and_count_only_open_work(self):
        actions = _cockpit_next_actions(2, {
            "open": 2, "revision_required": 1, "responded": 4,
            "accepted": 7, "closed": 3,
        })
        self.assertEqual([item["key"] for item in actions],
                         ["review_attention", "review_follow_up"])
        self.assertEqual(actions[0]["count"], 3)
        self.assertEqual(actions[1]["count"], 4)

    def test_empty_project_gets_first_artifact_action(self):
        actions = _cockpit_next_actions(0, {})
        self.assertEqual([item["key"] for item in actions], ["register_first_artifact"])
        self.assertEqual(actions[0]["count"], 0)

    def test_no_action_is_created_when_all_reviews_are_terminal_and_artifacts_exist(self):
        self.assertEqual(_cockpit_next_actions(1, {"accepted": 2, "closed": 1}), [])

    def test_record_conversion_supports_mapping_rows(self):
        class Row:
            _mapping = {"id": "event-1", "action": "artifact.created"}
        self.assertEqual(_record_to_dict(Row()), {"id": "event-1", "action": "artifact.created"})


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
        self.assertEqual(set(tables), {"artifacts", "versions", "lineage", "audit", "lifecycle", "reviews", "review_events", "tasks", "milestones", "claims", "claim_evidence", "deviations"})
        self.assertTrue({"research_artifacts_v1", "research_artifact_versions_v1",
                         "research_lineage_edges_v1", "research_audit_events_v1",
                         "research_project_lifecycle_v1", "research_review_cycles_v1", "research_review_events_v1",
                         "research_project_tasks_v1", "research_project_milestones_v1",
                         "research_project_claims_v1", "research_claim_evidence_v1",
                         "research_quality_deviations_v1"}.issubset(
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

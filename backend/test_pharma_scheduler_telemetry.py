"""Isolated tests for the authenticated Pharma GitHub Actions heartbeat."""
import os
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import sqlalchemy
from fastapi import APIRouter, HTTPException
from sqlalchemy.pool import StaticPool

from pharma_scheduler_telemetry import (
    WorkflowHeartbeat,
    _workflow_health,
    register_pharma_workflow_heartbeat,
)


class _Record(dict):
    @property
    def _mapping(self):
        return self


class SQLiteAdapter:
    def __init__(self, engine):
        self.engine = engine

    async def execute(self, statement):
        with self.engine.begin() as connection:
            result = connection.execute(statement)
            if isinstance(statement, sqlalchemy.sql.dml.Insert):
                return result.inserted_primary_key[0]
            return result.rowcount

    async def fetch_one(self, statement):
        with self.engine.connect() as connection:
            row = connection.execute(statement).mappings().first()
            return _Record(row) if row is not None else None

    async def fetch_all(self, statement):
        with self.engine.connect() as connection:
            return [_Record(row) for row in connection.execute(statement).mappings().all()]


class PharmaWorkflowHeartbeatTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.engine = sqlalchemy.create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        self.metadata = sqlalchemy.MetaData()
        self.database = SQLiteAdapter(self.engine)
        self.router = APIRouter()

        async def require_admin():
            return {"id": 1}

        register_pharma_workflow_heartbeat(
            self.router, database=self.database, metadata=self.metadata,
            engine=self.engine, require_admin=require_admin,
        )
        self.routes = {route.path: route.endpoint for route in self.router.routes}
        self.record = self.routes["/alerts/internal/scheduler/workflow-heartbeat"]
        self.status = self.routes["/alerts/internal/scheduler/workflow-status"]
        self.history = self.routes["/alerts/internal/scheduler/workflow-history"]
        self.secret_patch = patch.dict(os.environ, {"PHARMA_SCHEDULER_SECRET": "test-secret"})
        self.secret_patch.start()

    async def asyncTearDown(self):
        self.secret_patch.stop()
        self.engine.dispose()

    async def test_start_and_completion_are_recorded_separately(self):
        await self.record(
            body=WorkflowHeartbeat(run_id="987654", run_attempt=1, event="started", trigger_event="schedule"),
            scheduler_token="test-secret",
        )
        running = await self.status(admin={"id": 1})
        self.assertEqual(running["latest_workflow"]["status"], "running")
        self.assertEqual(running["latest_workflow"]["run_id"], "987654")
        self.assertEqual(running["latest_workflow"]["trigger_event"], "schedule")
        self.assertEqual(running["schedule_health"]["status"], "running")
        self.assertEqual(running["health"]["status"], "running")

        await self.record(
            body=WorkflowHeartbeat(run_id="987654", run_attempt=1, event="completed", conclusion="success", trigger_event="schedule"),
            scheduler_token="test-secret",
        )
        complete = await self.status(admin={"id": 1})
        self.assertEqual(complete["latest_workflow"]["status"], "completed")
        self.assertEqual(complete["latest_workflow"]["conclusion"], "success")
        self.assertTrue(complete["latest_workflow"]["completed_at"])
        self.assertEqual(complete["health"]["status"], "healthy")
        self.assertEqual(complete["schedule_health"]["status"], "healthy")

    async def test_invalid_token_is_rejected(self):
        with self.assertRaises(HTTPException) as raised:
            await self.record(
                body=WorkflowHeartbeat(run_id="987654", run_attempt=1, event="started"),
                scheduler_token="wrong",
            )
        self.assertEqual(raised.exception.status_code, 401)

    async def test_workflow_history_is_limited_and_aggregate_only(self):
        for run_id in ("100", "101", "102"):
            await self.record(
                body=WorkflowHeartbeat(run_id=run_id, run_attempt=1, event="completed", conclusion="success"),
                scheduler_token="test-secret",
            )
        result = await self.history(limit=2, admin={"id": 1})
        self.assertEqual(len(result["items"]), 2)
        self.assertEqual(result["items"][0]["run_id"], "102")
        self.assertNotIn("user_id", result["items"][0])
        self.assertNotIn("secret", result["items"][0])
        self.assertEqual(result["items"][0]["trigger_event"], "unknown")

    async def test_status_is_aggregate_only(self):
        await self.record(
            body=WorkflowHeartbeat(run_id="987654", run_attempt=2, event="completed", conclusion="failure"),
            scheduler_token="test-secret",
        )
        result = await self.status(admin={"id": 1})
        item = result["latest_workflow"]
        self.assertEqual(item["conclusion"], "failure")
        self.assertEqual(result["health"]["status"], "last_run_failed")
        self.assertNotIn("user_id", item)
        self.assertNotIn("secret", item)
        self.assertEqual(result["schedule_health"]["status"], "no_heartbeat")

    def test_no_heartbeat_is_explicitly_unhealthy(self):
        health = _workflow_health(None)
        self.assertEqual(health["status"], "no_heartbeat")
        self.assertTrue(health["alert"])
        self.assertIsNone(health["missed_intervals_estimate"])

    async def test_recent_manual_run_does_not_mask_stale_scheduled_run(self):
        now = datetime.now(timezone.utc)
        await self.database.execute(
            self.metadata.tables["pharma_scheduler_workflow_heartbeats"].insert().values(
                workflow_run_id="555", run_attempt=1, trigger_event="schedule",
                status="completed", conclusion="success",
                started_at=(now - timedelta(minutes=50)).isoformat(),
                completed_at=(now - timedelta(minutes=46)).isoformat(),
            )
        )
        await self.record(
            body=WorkflowHeartbeat(
                run_id="556", run_attempt=1, event="completed",
                conclusion="success", trigger_event="workflow_dispatch",
            ),
            scheduler_token="test-secret",
        )
        result = await self.status(admin={"id": 1})
        self.assertEqual(result["latest_workflow"]["trigger_event"], "workflow_dispatch")
        self.assertEqual(result["health"]["status"], "healthy")
        self.assertEqual(result["latest_scheduled_workflow"]["run_id"], "555")
        self.assertEqual(result["schedule_health"]["status"], "stale")

    async def test_legacy_heartbeat_table_gets_additive_trigger_column(self):
        legacy_engine = sqlalchemy.create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        with legacy_engine.begin() as connection:
            connection.execute(sqlalchemy.text("""
                CREATE TABLE pharma_scheduler_workflow_heartbeats (
                    id INTEGER PRIMARY KEY,
                    workflow_run_id VARCHAR(24) NOT NULL,
                    run_attempt INTEGER NOT NULL,
                    status VARCHAR(20) NOT NULL,
                    conclusion VARCHAR(32),
                    started_at VARCHAR(40) NOT NULL,
                    completed_at VARCHAR(40),
                    CONSTRAINT uq_pharma_workflow_run_attempt UNIQUE (workflow_run_id, run_attempt)
                )
            """))
        legacy_metadata = sqlalchemy.MetaData()
        legacy_database = SQLiteAdapter(legacy_engine)
        register_pharma_workflow_heartbeat(
            APIRouter(), database=legacy_database, metadata=legacy_metadata,
            engine=legacy_engine, require_admin=lambda: {"id": 1},
        )
        columns = {column["name"] for column in sqlalchemy.inspect(legacy_engine).get_columns(
            "pharma_scheduler_workflow_heartbeats"
        )}
        self.assertIn("trigger_event", columns)
        legacy_engine.dispose()


    def test_stale_completed_heartbeat_is_detected(self):
        now = datetime.now(timezone.utc)
        item = {
            "started_at": (now - timedelta(hours=2)).isoformat(),
            "completed_at": (now - timedelta(minutes=46)).isoformat(),
            "status": "completed",
            "conclusion": "success",
        }
        result = _workflow_health(item, now=now)
        self.assertEqual(result["status"], "stale")
        self.assertTrue(result["alert"])
        self.assertGreater(result["age_seconds"], result["stale_after_seconds"])
        self.assertGreaterEqual(result["missed_intervals_estimate"], 2)

    def test_recently_completed_long_running_workflow_is_healthy(self):
        now = datetime.now(timezone.utc)
        item = {
            "started_at": (now - timedelta(hours=2)).isoformat(),
            "completed_at": (now - timedelta(minutes=2)).isoformat(),
            "status": "completed",
            "conclusion": "success",
        }
        result = _workflow_health(item, now=now)
        self.assertEqual(result["status"], "healthy")
        self.assertLess(result["age_seconds"], result["stale_after_seconds"])

    def test_long_running_workflow_is_detected_as_stalled(self):
        now = datetime.now(timezone.utc)
        item = {
            "started_at": (now - timedelta(minutes=21)).isoformat(),
            "status": "running",
            "conclusion": None,
        }
        self.assertEqual(_workflow_health(item, now=now)["status"], "stalled")

    def test_invalid_timestamp_does_not_claim_healthy(self):
        item = {"started_at": "not-a-date", "status": "completed", "conclusion": "success"}
        self.assertEqual(_workflow_health(item, now=datetime.now(timezone.utc))["status"], "invalid_heartbeat_timestamp")


if __name__ == "__main__":
    unittest.main()

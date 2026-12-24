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
    initialize_pharma_scheduler_telemetry_schema,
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
        self.assertNotIn(
            "pharma_scheduler_workflow_heartbeats",
            sqlalchemy.inspect(self.engine).get_table_names(),
            "registering the router must not create database tables",
        )
        initialize_pharma_scheduler_telemetry_schema(self.engine, self.metadata)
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
            body=WorkflowHeartbeat(run_id="987654", run_attempt=1, event="started"),
            scheduler_token="test-secret",
        )
        running = await self.status(admin={"id": 1})
        self.assertEqual(running["latest_workflow"]["status"], "running")
        self.assertEqual(running["latest_workflow"]["run_id"], "987654")
        self.assertEqual(running["health"]["status"], "running")

        await self.record(
            body=WorkflowHeartbeat(run_id="987654", run_attempt=1, event="completed", conclusion="success"),
            scheduler_token="test-secret",
        )
        complete = await self.status(admin={"id": 1})
        self.assertEqual(complete["latest_workflow"]["status"], "completed")
        self.assertEqual(complete["latest_workflow"]["conclusion"], "success")
        self.assertTrue(complete["latest_workflow"]["completed_at"])
        self.assertEqual(complete["health"]["status"], "healthy")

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

    def test_no_heartbeat_is_explicitly_unhealthy(self):
        self.assertEqual(_workflow_health(None)["status"], "no_heartbeat")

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
        self.assertGreater(result["age_seconds"], result["stale_after_seconds"])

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

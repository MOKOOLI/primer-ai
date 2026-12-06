"""Isolated tests for the authenticated Pharma GitHub Actions heartbeat."""
import os
import unittest
from unittest.mock import patch

import sqlalchemy
from fastapi import APIRouter, HTTPException
from sqlalchemy.pool import StaticPool

from pharma_scheduler_telemetry import WorkflowHeartbeat, register_pharma_workflow_heartbeat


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
        self.record = self.routes["/pharma/alerts/internal/scheduler/workflow-heartbeat"]
        self.status = self.routes["/pharma/alerts/internal/scheduler/workflow-status"]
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

        await self.record(
            body=WorkflowHeartbeat(run_id="987654", run_attempt=1, event="completed", conclusion="success"),
            scheduler_token="test-secret",
        )
        complete = await self.status(admin={"id": 1})
        self.assertEqual(complete["latest_workflow"]["status"], "completed")
        self.assertEqual(complete["latest_workflow"]["conclusion"], "success")
        self.assertTrue(complete["latest_workflow"]["completed_at"])

    async def test_invalid_token_is_rejected(self):
        with self.assertRaises(HTTPException) as raised:
            await self.record(
                body=WorkflowHeartbeat(run_id="987654", run_attempt=1, event="started"),
                scheduler_token="wrong",
            )
        self.assertEqual(raised.exception.status_code, 401)

    async def test_status_is_aggregate_only(self):
        await self.record(
            body=WorkflowHeartbeat(run_id="987654", run_attempt=2, event="completed", conclusion="failure"),
            scheduler_token="test-secret",
        )
        result = await self.status(admin={"id": 1})
        item = result["latest_workflow"]
        self.assertEqual(item["conclusion"], "failure")
        self.assertNotIn("user_id", item)
        self.assertNotIn("secret", item)


if __name__ == "__main__":
    unittest.main()

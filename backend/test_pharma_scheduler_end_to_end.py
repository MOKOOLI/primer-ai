"""Isolated end-to-end tests for the Pharma scheduler API cycle.

These tests use an in-memory SQLite database and mocked regulator sources. They
exercise the real scheduler route and refresh path without touching production
users, production databases, or external regulator APIs.
"""
import os
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import sqlalchemy
from fastapi import APIRouter, HTTPException
from sqlalchemy.pool import StaticPool

from pharma_alerts import register_safety_alert_routes, initialize_alert_schema


class _Record(dict):
    @property
    def _mapping(self):
        return self


class SQLiteAsyncAdapter:
    """Small async-shaped adapter over a synchronous in-memory SQLite engine."""

    def __init__(self, engine):
        self.engine = engine

    async def execute(self, statement):
        with self.engine.begin() as connection:
            result = connection.execute(statement)
            if isinstance(statement, sqlalchemy.sql.dml.Insert):
                return result.inserted_primary_key[0]
            return result.rowcount

    async def fetch_all(self, statement):
        with self.engine.connect() as connection:
            rows = connection.execute(statement).mappings().all()
            return [_Record(row) for row in rows]

    async def fetch_one(self, statement):
        # The scheduler uses fetch_one(update.returning(...)) to claim a due
        # schedule. Commit that DML statement just like the production adapter.
        with self.engine.begin() as connection:
            row = connection.execute(statement).mappings().first()
            return _Record(row) if row is not None else None

    async def fetch_val(self, statement):
        with self.engine.connect() as connection:
            return connection.execute(statement).scalar()


class PharmaSchedulerEndToEndTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.engine = sqlalchemy.create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        self.metadata = sqlalchemy.MetaData()
        self.database = SQLiteAsyncAdapter(self.engine)
        self.router = APIRouter()

        async def require_admin():
            return {"id": 71001}

        register_safety_alert_routes(
            self.router,
            database=self.database,
            metadata=self.metadata,
            engine=self.engine,
            get_current_user=lambda: {"id": 71001},
            require_admin=require_admin,
        )
        self.assertEqual(
            sqlalchemy.inspect(self.engine).get_table_names(),
            [],
            "registering safety routes must not create database tables",
        )
        initialize_alert_schema(self.engine, self.metadata)
        self.routes = {
            route.path: route.endpoint
            for route in self.router.routes
            if hasattr(route, "endpoint")
        }
        self.scheduler_endpoint = self.routes["/alerts/internal/scheduler/run"]
        self.scheduler_status_endpoint = self.routes["/alerts/internal/scheduler/status"]
        (
            self.watchlist,
            self.alerts,
            self.refresh_runs,
            self.versions,
            self.schedules,
            self.scheduler_runs,
        ) = (
            self.metadata.tables["pharma_safety_watchlist"],
            self.metadata.tables["pharma_safety_alerts"],
            self.metadata.tables["pharma_safety_refresh_runs"],
            self.metadata.tables["pharma_safety_alert_versions"],
            self.metadata.tables["pharma_safety_schedule_preferences"],
            self.metadata.tables["pharma_safety_scheduler_runs"],
        )
        self.secret_patch = patch.dict(
            os.environ, {"PHARMA_SCHEDULER_SECRET": "isolated-test-secret"}
        )
        self.secret_patch.start()

    async def asyncTearDown(self):
        self.secret_patch.stop()
        self.engine.dispose()

    async def _seed_due_user(self):
        now = datetime.now(timezone.utc)
        await self.database.execute(
            self.watchlist.insert().values(
                user_id=71001,
                drug_name="Example medicine",
                normalized_name="example medicine",
                created_at=now.isoformat(),
            )
        )
        await self.database.execute(
            self.schedules.insert().values(
                user_id=71001,
                enabled=True,
                interval_hours=6,
                next_run_at=(now - timedelta(minutes=5)).isoformat(),
                last_run_at="",
                created_at=now.isoformat(),
                updated_at=now.isoformat(),
            )
        )

    async def test_due_user_is_refreshed_and_next_run_is_claimed(self):
        await self._seed_due_user()

        # Exercise the real refresh orchestration without calling EMA/FDA or
        # creating fabricated alerts.
        with (
            patch("pharma_alerts._load_ema", return_value={}),
            patch("pharma_alerts.search_ema_records", return_value=[]),
            patch("pharma_alerts._fetch_fda_events", return_value=[]),
        ):
            result = await self.scheduler_endpoint(
                scheduler_token="isolated-test-secret"
            )

        self.assertEqual(result["status"], "completed")
        self.assertEqual(result["users_due"], 1)
        self.assertEqual(result["users_checked"], 1)
        self.assertEqual(result["errors"], [])

        schedule = await self.database.fetch_one(
            self.schedules.select().where(self.schedules.c.user_id == 71001)
        )
        self.assertTrue(schedule["last_run_at"])
        self.assertGreater(
            datetime.fromisoformat(schedule["next_run_at"]),
            datetime.now(timezone.utc),
        )

        scheduler_run = await self.database.fetch_one(
            self.scheduler_runs.select().where(
                self.scheduler_runs.c.id == result["run_id"]
            )
        )
        self.assertEqual(scheduler_run["status"], "completed")
        self.assertEqual(scheduler_run["users_due"], 1)
        self.assertEqual(scheduler_run["users_checked"], 1)

        refresh_run = await self.database.fetch_one(
            self.refresh_runs.select().where(
                self.refresh_runs.c.user_id == 71001
            )
        )
        self.assertEqual(refresh_run["status"], "completed")
        self.assertEqual(refresh_run["checked_drugs"], 1)

    async def test_admin_scheduler_status_exposes_aggregates_only(self):
        now = datetime.now(timezone.utc).isoformat()
        await self.database.execute(
            self.schedules.insert().values(
                user_id=71001,
                enabled=True,
                interval_hours=6,
                next_run_at=now,
                last_run_at="",
                created_at=now,
                updated_at=now,
            )
        )
        await self.database.execute(
            self.scheduler_runs.insert().values(
                status="partial",
                users_due=3,
                users_checked=2,
                errors='[{"user_id":71001,"error":"refresh_failed"}]',
                started_at=now,
                finished_at=now,
                duration_ms=1250,
            )
        )

        result = await self.scheduler_status_endpoint(admin={"id": 71001})

        self.assertTrue(result["scheduler_configured"])
        self.assertEqual(result["enabled_schedules"], 1)
        self.assertEqual(result["latest_run"]["status"], "partial")
        self.assertEqual(result["latest_run"]["users_due"], 3)
        self.assertEqual(result["latest_run"]["users_checked"], 2)
        self.assertEqual(result["latest_run"]["error_count"], 1)
        self.assertNotIn("errors", result["latest_run"])
        self.assertNotIn("user_id", result["latest_run"])

    async def test_admin_scheduler_history_returns_aggregate_runs_only(self):
        now = datetime.now(timezone.utc).isoformat()
        await self.database.execute(
            self.scheduler_runs.insert().values(
                status="partial",
                users_due=4,
                users_checked=3,
                errors='[{"user_id":71001,"error":"refresh_failed"}]',
                started_at=now,
                finished_at=now,
                duration_ms=2400,
            )
        )

        history_endpoint = self.routes["/alerts/internal/scheduler/history"]
        result = await history_endpoint(limit=12, admin={"id": 71001})

        self.assertEqual(len(result["items"]), 1)
        item = result["items"][0]
        self.assertEqual(item["status"], "partial")
        self.assertEqual(item["users_due"], 4)
        self.assertEqual(item["users_checked"], 3)
        self.assertEqual(item["error_count"], 1)
        self.assertNotIn("errors", item)
        self.assertNotIn("user_id", item)

    async def test_invalid_scheduler_token_does_not_create_a_run(self):
        with self.assertRaises(HTTPException) as raised:
            await self.scheduler_endpoint(scheduler_token="wrong-token")

        self.assertEqual(raised.exception.status_code, 401)
        count = await self.database.fetch_val(
            sqlalchemy.select(sqlalchemy.func.count()).select_from(
                self.scheduler_runs
            )
        )
        self.assertEqual(count, 0)

    async def test_future_schedule_is_not_claimed(self):
        now = datetime.now(timezone.utc)
        await self.database.execute(
            self.schedules.insert().values(
                user_id=71002,
                enabled=True,
                interval_hours=12,
                next_run_at=(now + timedelta(hours=2)).isoformat(),
                last_run_at="",
                created_at=now.isoformat(),
                updated_at=now.isoformat(),
            )
        )

        result = await self.scheduler_endpoint(
            scheduler_token="isolated-test-secret"
        )

        self.assertEqual(result["status"], "completed")
        self.assertEqual(result["users_due"], 0)
        self.assertEqual(result["users_checked"], 0)
        schedule = await self.database.fetch_one(
            self.schedules.select().where(self.schedules.c.user_id == 71002)
        )
        self.assertEqual(schedule["last_run_at"], "")


if __name__ == "__main__":
    unittest.main()

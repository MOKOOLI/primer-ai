""""Authenticated GitHub Actions heartbeat for Pharma scheduler operations."""
from __future__ import annotations

import hmac
import os
from datetime import datetime, timedelta, timezone

import sqlalchemy
from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import BaseModel, Field


WORKFLOW_EXPECTED_INTERVAL = timedelta(minutes=15)
WORKFLOW_STALE_AFTER = timedelta(minutes=45)
WORKFLOW_STUCK_AFTER = timedelta(minutes=20)


def _parse_timestamp(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(timezone.utc)
    except (TypeError, ValueError):
        return None


def _workflow_health(latest: dict | None, *, now: datetime | None = None) -> dict:
    """Classify heartbeat freshness without exposing workflow secrets or user data."""
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)
    if not latest:
        return {
            "status": "no_heartbeat",
            "age_seconds": None,
            "stale_after_seconds": int(WORKFLOW_STALE_AFTER.total_seconds()),
            "expected_interval_seconds": int(WORKFLOW_EXPECTED_INTERVAL.total_seconds()),
        }
    state = str(latest.get("status") or "")
    # Completed runs are fresh relative to completion, not their start time.
    # Otherwise a long-running but recently completed job could be marked stale
    # immediately after it finishes.
    freshness_timestamp = latest.get("completed_at") if state == "completed" else latest.get("started_at")
    if state == "completed" and not freshness_timestamp:
        freshness_timestamp = latest.get("started_at")
    reference = _parse_timestamp(freshness_timestamp)
    if reference is None:
        return {
            "status": "invalid_heartbeat_timestamp",
            "age_seconds": None,
            "stale_after_seconds": int(WORKFLOW_STALE_AFTER.total_seconds()),
            "expected_interval_seconds": int(WORKFLOW_EXPECTED_INTERVAL.total_seconds()),
        }
    age = max(0, int((current.astimezone(timezone.utc) - reference).total_seconds()))
    conclusion = str(latest.get("conclusion") or "")
    if state == "running":
        status = "stalled" if age > WORKFLOW_STUCK_AFTER.total_seconds() else "running"
    elif age > WORKFLOW_STALE_AFTER.total_seconds():
        status = "stale"
    elif conclusion and conclusion != "success":
        status = "last_run_failed"
    else:
        status = "healthy"
    return {
        "status": status,
        "age_seconds": age,
        "stale_after_seconds": int(WORKFLOW_STALE_AFTER.total_seconds()),
        "expected_interval_seconds": int(WORKFLOW_EXPECTED_INTERVAL.total_seconds()),
    }


class WorkflowHeartbeat(BaseModel):
    run_id: str = Field(pattern=r"^[0-9]{1,24}$")
    run_attempt: int = Field(ge=1, le=100)
    event: str = Field(pattern=r"^(started|completed)$")
    conclusion: str | None = Field(default=None, pattern=r"^(success|failure|cancelled|skipped|timed_out|action_required|stale)$")


def define_pharma_scheduler_heartbeat_table(metadata):
    """Register the scheduler heartbeat table without executing DDL."""
    existing = metadata.tables.get("pharma_scheduler_workflow_heartbeats")
    if existing is not None:
        return existing
    table = sqlalchemy.Table(
        "pharma_scheduler_workflow_heartbeats", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("workflow_run_id", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("run_attempt", sqlalchemy.Integer, nullable=False),
        sqlalchemy.Column("status", sqlalchemy.String(20), nullable=False),
        sqlalchemy.Column("conclusion", sqlalchemy.String(32), nullable=True),
        sqlalchemy.Column("started_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.Column("completed_at", sqlalchemy.String(40), nullable=True),
        sqlalchemy.UniqueConstraint("workflow_run_id", "run_attempt", name="uq_pharma_workflow_run_attempt"),
    )
    return table


def initialize_pharma_scheduler_telemetry_schema(engine, metadata):
    """Create scheduler telemetry storage during explicit application startup."""
    table = define_pharma_scheduler_heartbeat_table(metadata)
    metadata.create_all(bind=engine, tables=[table])


def register_pharma_workflow_heartbeat(scheduler_router: APIRouter, *, database, metadata, engine=None, require_admin):
    table = define_pharma_scheduler_heartbeat_table(metadata)

    @scheduler_router.post("/alerts/internal/scheduler/workflow-heartbeat")
    async def record_workflow_heartbeat(
        body: WorkflowHeartbeat,
        scheduler_token: str | None = Header(default=None, alias="X-Pharma-Scheduler-Token"),
    ):
        configured = os.getenv("PHARMA_SCHEDULER_SECRET", "")
        if not configured:
            raise HTTPException(503, "Scheduler telemetry is not configured")
        if not scheduler_token or not hmac.compare_digest(scheduler_token, configured):
            raise HTTPException(401, "Invalid scheduler credentials")
        now = datetime.now(timezone.utc).isoformat()
        existing = await database.fetch_one(table.select().where(
            (table.c.workflow_run_id == body.run_id) &
            (table.c.run_attempt == body.run_attempt)
        ))
        if body.event == "started":
            if existing:
                await database.execute(table.update().where(table.c.id == existing["id"]).values(
                    status="running", conclusion=None, started_at=now, completed_at=None
                ))
            else:
                await database.execute(table.insert().values(
                    workflow_run_id=body.run_id, run_attempt=body.run_attempt,
                    status="running", conclusion=None, started_at=now, completed_at=None,
                ))
        else:
            if not existing:
                await database.execute(table.insert().values(
                    workflow_run_id=body.run_id, run_attempt=body.run_attempt,
                    status="completed", conclusion=body.conclusion or "unknown",
                    started_at=now, completed_at=now,
                ))
            else:
                await database.execute(table.update().where(table.c.id == existing["id"]).values(
                    status="completed", conclusion=body.conclusion or "unknown", completed_at=now
                ))
        return {"recorded": True}

    @scheduler_router.get("/alerts/internal/scheduler/workflow-status")
    async def workflow_status(admin=Depends(require_admin)):
        latest = await database.fetch_one(
            table.select().order_by(table.c.started_at.desc(), table.c.id.desc()).limit(1)
        )
        if not latest:
            return {"latest_workflow": None, "health": _workflow_health(None)}
        item = dict(latest._mapping)
        public_item = {
            "run_id": item["workflow_run_id"],
            "run_attempt": item["run_attempt"],
            "status": item["status"],
            "conclusion": item["conclusion"],
            "started_at": item["started_at"],
            "completed_at": item["completed_at"],
        }
        return {"latest_workflow": public_item, "health": _workflow_health(public_item)}

    @scheduler_router.get("/alerts/internal/scheduler/workflow-history")
    async def workflow_history(
        limit: int = Query(default=8, ge=1, le=20),
        admin=Depends(require_admin),
    ):
        rows = await database.fetch_all(
            table.select().order_by(table.c.started_at.desc(), table.c.id.desc()).limit(limit)
        )
        return {"items": [
            {
                "run_id": row["workflow_run_id"],
                "run_attempt": row["run_attempt"],
                "status": row["status"],
                "conclusion": row["conclusion"],
                "started_at": row["started_at"],
                "completed_at": row["completed_at"],
            }
            for row in rows
        ]}

"""Authenticated GitHub Actions heartbeat for Pharma scheduler operations."""
from __future__ import annotations

import hmac
import os
import re
from datetime import datetime, timezone

import sqlalchemy
from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import BaseModel, Field


class WorkflowHeartbeat(BaseModel):
    run_id: str = Field(pattern=r"^[0-9]{1,24}$")
    run_attempt: int = Field(ge=1, le=100)
    event: str = Field(pattern=r"^(started|completed)$")
    conclusion: str | None = Field(default=None, pattern=r"^(success|failure|cancelled|skipped|timed_out|action_required|stale)$")


def register_pharma_workflow_heartbeat(scheduler_router: APIRouter, *, database, metadata, engine, require_admin):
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
    metadata.create_all(bind=engine, tables=[table])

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
            return {"latest_workflow": None}
        item = dict(latest._mapping)
        return {"latest_workflow": {
            "run_id": item["workflow_run_id"],
            "run_attempt": item["run_attempt"],
            "status": item["status"],
            "conclusion": item["conclusion"],
            "started_at": item["started_at"],
            "completed_at": item["completed_at"],
        }}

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

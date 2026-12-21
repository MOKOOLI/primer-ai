"""Persistent, account-scoped research artifacts, immutable versions and provenance.

This is a first vertical slice built on the existing BioAIFlow account/project model.
It deliberately stores structured metadata only; binary files and patient data are
out of scope until a separately secured object-storage policy exists.
"""
from __future__ import annotations

import hashlib
import json
import uuid
from datetime import date, datetime, timezone
from typing import Any

import sqlalchemy
from fastapi import APIRouter, Depends, HTTPException


ARTIFACT_TYPES = {"dataset", "protocol", "analysis", "result", "figure", "table", "manuscript", "other"}
RELATIONSHIPS = {"derived", "used", "generated", "supports"}
MAX_METADATA_BYTES = 256_000
PROJECT_STATUSES = {"draft", "active", "completed", "archived"}
PROJECT_TRANSITIONS = {
    "draft": {"active", "archived"},
    "active": {"completed", "archived"},
    "completed": {"active", "archived"},
    "archived": {"draft"},
}

REVIEW_EVENT_TYPES = {"reviewer_comment", "author_response", "decision"}
REVIEW_DECISIONS = {"revision_required", "accepted", "closed"}
REVIEW_STATUSES = {"open", "responded", "revision_required", "accepted", "closed"}
TASK_STATUSES = {"todo", "in_progress", "blocked", "completed", "cancelled"}
TASK_PRIORITIES = {"low", "normal", "high"}
MILESTONE_STATUSES = {"planned", "in_progress", "completed", "at_risk"}


def next_review_status(current: str, event_type: str, decision: str | None = None) -> str:
    """Return the next single-owner review-tracking status for an appended event."""
    if current not in REVIEW_STATUSES or event_type not in REVIEW_EVENT_TYPES:
        raise ValueError("Unsupported review state or event type.")
    if current in {"accepted", "closed"}:
        raise ValueError("This review is closed to further events.")
    if event_type == "reviewer_comment":
        return "revision_required" if current == "revision_required" else "open"
    if event_type == "author_response":
        return "responded"
    if event_type == "decision":
        if decision not in REVIEW_DECISIONS:
            raise ValueError("A valid decision is required.")
        return decision
    raise ValueError("Unsupported review event.")


def validate_project_status_transition(current: str, requested: str) -> str:
    """Validate an explicit project lifecycle transition."""
    if requested not in PROJECT_STATUSES:
        raise ValueError("Unsupported project status.")
    if requested == current:
        raise ValueError("Project is already in that status.")
    if requested not in PROJECT_TRANSITIONS.get(current, set()):
        raise ValueError(f"Transition from {current} to {requested} is not allowed.")
    return requested


def define_research_core_tables(metadata: sqlalchemy.MetaData) -> dict[str, sqlalchemy.Table]:
    """Attach additive Research Core tables to the application's existing metadata."""
    artifacts = sqlalchemy.Table(
        "research_artifacts_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("artifact_type", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("title", sqlalchemy.String(200), nullable=False),
        sqlalchemy.Column("external_ref", sqlalchemy.String(255), nullable=False, default=""),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    versions = sqlalchemy.Table(
        "research_artifact_versions_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("artifact_id", sqlalchemy.String(36), index=True, nullable=False),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("version_number", sqlalchemy.Integer, nullable=False),
        sqlalchemy.Column("metadata_json", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("content_hash", sqlalchemy.String(64), nullable=False),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("created_by", sqlalchemy.Integer, nullable=False),
        sqlalchemy.UniqueConstraint("artifact_id", "version_number", name="uq_research_artifact_version"),
    )
    lineage = sqlalchemy.Table(
        "research_lineage_edges_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("source_artifact_id", sqlalchemy.String(36), nullable=False),
        sqlalchemy.Column("target_artifact_id", sqlalchemy.String(36), nullable=False),
        sqlalchemy.Column("relationship", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.UniqueConstraint("project_id", "source_artifact_id", "target_artifact_id", "relationship",
                                    name="uq_research_lineage_edge"),
    )
    lifecycle = sqlalchemy.Table(
        "research_project_lifecycle_v1", metadata,
        sqlalchemy.Column("project_id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("status", sqlalchemy.String(16), nullable=False, default="draft"),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_by", sqlalchemy.Integer, nullable=False),
    )
    audit = sqlalchemy.Table(
        "research_audit_events_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("action", sqlalchemy.String(48), nullable=False),
        sqlalchemy.Column("target_type", sqlalchemy.String(32), nullable=False),
        sqlalchemy.Column("target_id", sqlalchemy.String(64), nullable=False),
        sqlalchemy.Column("details_json", sqlalchemy.Text, nullable=False, default="{}"),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    reviews = sqlalchemy.Table(
        "research_review_cycles_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("title", sqlalchemy.String(200), nullable=False),
        sqlalchemy.Column("scope", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="open"),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    review_events = sqlalchemy.Table(
        "research_review_events_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("review_id", sqlalchemy.String(36), index=True, nullable=False),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("event_type", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("content", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("section_ref", sqlalchemy.String(200), nullable=False, default=""),
        sqlalchemy.Column("severity", sqlalchemy.String(12), nullable=False, default=""),
        sqlalchemy.Column("status_after", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("created_by", sqlalchemy.Integer, nullable=False),
    )
    milestones = sqlalchemy.Table(
        "research_project_milestones_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("title", sqlalchemy.String(200), nullable=False),
        sqlalchemy.Column("description", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("due_date", sqlalchemy.String(10), nullable=False, default=""),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="planned"),
        sqlalchemy.Column("position", sqlalchemy.Integer, nullable=False, default=0),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    tasks = sqlalchemy.Table(
        "research_project_tasks_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("milestone_id", sqlalchemy.String(36), index=True, nullable=True),
        sqlalchemy.Column("title", sqlalchemy.String(200), nullable=False),
        sqlalchemy.Column("description", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="todo"),
        sqlalchemy.Column("priority", sqlalchemy.String(12), nullable=False, default="normal"),
        sqlalchemy.Column("due_date", sqlalchemy.String(10), nullable=False, default=""),
        sqlalchemy.Column("position", sqlalchemy.Integer, nullable=False, default=0),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    claims = sqlalchemy.Table(
        "research_project_claims_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("claim_text", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("claim_type", sqlalchemy.String(40), nullable=False, default="general"),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="draft"),
        sqlalchemy.Column("section_ref", sqlalchemy.String(200), nullable=False, default=""),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    claim_evidence = sqlalchemy.Table(
        "research_claim_evidence_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("claim_id", sqlalchemy.String(36), index=True, nullable=False),
        sqlalchemy.Column("artifact_id", sqlalchemy.String(36), index=True, nullable=False),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("relationship", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("notes", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.UniqueConstraint("claim_id", "artifact_id", "relationship",
                                    name="uq_research_claim_evidence"),
    )
    deviations = sqlalchemy.Table(
        "research_quality_deviations_v1", metadata,
        sqlalchemy.Column("id", sqlalchemy.String(36), primary_key=True),
        sqlalchemy.Column("project_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, index=True, nullable=False),
        sqlalchemy.Column("title", sqlalchemy.String(200), nullable=False),
        sqlalchemy.Column("category", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("severity", sqlalchemy.String(12), nullable=False),
        sqlalchemy.Column("description", sqlalchemy.Text, nullable=False),
        sqlalchemy.Column("impact", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("root_cause", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("corrective_action", sqlalchemy.Text, nullable=False, default=""),
        sqlalchemy.Column("status", sqlalchemy.String(24), nullable=False, default="open"),
        sqlalchemy.Column("owner_label", sqlalchemy.String(120), nullable=False, default=""),
        sqlalchemy.Column("due_date", sqlalchemy.String(10), nullable=False, default=""),
        sqlalchemy.Column("artifact_id", sqlalchemy.String(36), nullable=True),
        sqlalchemy.Column("claim_id", sqlalchemy.String(36), nullable=True),
        sqlalchemy.Column("created_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    return {"artifacts": artifacts, "versions": versions, "lineage": lineage, "audit": audit,
            "lifecycle": lifecycle, "reviews": reviews, "review_events": review_events,
            "tasks": tasks, "milestones": milestones, "claims": claims, "claim_evidence": claim_evidence, "deviations": deviations}


def _canonical_json(value: Any) -> tuple[str, str]:
    if not isinstance(value, dict):
        raise ValueError("metadata must be a JSON object")
    encoded = json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False)
    if len(encoded.encode("utf-8")) > MAX_METADATA_BYTES:
        raise ValueError("metadata exceeds the 256 KB limit")
    return encoded, hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def _bounded_page(limit: int, offset: int, maximum: int = 200) -> tuple[int, int]:
    """Clamp untrusted pagination inputs to predictable database work."""
    return max(1, min(int(limit), maximum)), max(0, min(int(offset), 1_000_000))


def _record_to_dict(row: Any) -> dict[str, Any]:
    """Convert database rows across SQLAlchemy/databases result implementations."""
    mapping = getattr(row, "_mapping", None)
    return dict(mapping if mapping is not None else row)


def _cockpit_next_actions(artifact_total: int, review_counts: dict[str, int]) -> list[dict[str, Any]]:
    """Build deterministic actions only from persisted artifact and review counts."""
    needs_attention = int(review_counts.get("open", 0)) + int(review_counts.get("revision_required", 0))
    awaiting_decision = int(review_counts.get("responded", 0))
    actions = []
    if needs_attention:
        actions.append({"key": "review_attention", "priority": "high", "count": needs_attention,
                        "reason": "Review cycles require author attention."})
    if awaiting_decision:
        actions.append({"key": "review_follow_up", "priority": "normal", "count": awaiting_decision,
                        "reason": "Review responses are awaiting a decision."})
    if artifact_total == 0:
        actions.append({"key": "register_first_artifact", "priority": "normal", "count": 0,
                        "reason": "No research artifacts have been registered yet."})
    return actions


def _would_cycle(edges: list[dict], source: str, target: str) -> bool:
    graph: dict[str, list[str]] = {}
    for edge in edges:
        graph.setdefault(str(edge["source_artifact_id"]), []).append(str(edge["target_artifact_id"]))
    graph.setdefault(source, []).append(target)
    visiting: set[str] = set()
    visited: set[str] = set()

    def visit(node: str) -> bool:
        if node in visiting:
            return True
        if node in visited:
            return False
        visiting.add(node)
        for child in graph.get(node, []):
            if visit(child):
                return True
        visiting.remove(node)
        visited.add(node)
        return False

    return any(visit(node) for node in graph)


def create_research_core_router(*, database, tables: dict[str, sqlalchemy.Table],
                                projects_table: sqlalchemy.Table, get_current_user) -> APIRouter:
    router = APIRouter(prefix="/bio/projects/{project_id}/research-core", tags=["Research Core"])
    artifacts, versions, lineage, audit, lifecycle = (tables[k] for k in ("artifacts", "versions", "lineage", "audit", "lifecycle"))
    reviews, review_events = tables["reviews"], tables["review_events"]
    tasks, milestones = tables["tasks"], tables["milestones"]
    claims, claim_evidence = tables["claims"], tables["claim_evidence"]
    deviations = tables["deviations"]

    async def owned_project(project_id: int, user: dict):
        row = await database.fetch_one(sqlalchemy.select(projects_table.c.id).where(
            (projects_table.c.id == project_id) & (projects_table.c.user_id == user["id"])))
        if not row:
            raise HTTPException(404, "Research project not found.")
        return int(user["id"])

    async def record_event(project_id: int, user_id: int, action: str,
                           target_type: str, target_id: str, details: dict | None = None):
        encoded = json.dumps(details or {}, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
        await database.execute(audit.insert().values(
            id=str(uuid.uuid4()), project_id=project_id, user_id=user_id, action=action,
            target_type=target_type, target_id=target_id, details_json=encoded,
            created_at=datetime.now(timezone.utc)))

    def _validated_due_date(value: Any) -> str:
        raw = str(value or "").strip()
        if not raw:
            return ""
        try:
            date.fromisoformat(raw)
        except ValueError as exc:
            raise HTTPException(422, "due_date must be an ISO date (YYYY-MM-DD).") from exc
        if len(raw) != 10:
            raise HTTPException(422, "due_date must use YYYY-MM-DD format.")
        return raw

    async def _owned_milestone(project_id: int, uid: int, milestone_id: str):
        row = await database.fetch_one(milestones.select().where(
            (milestones.c.id == milestone_id) & (milestones.c.project_id == project_id) &
            (milestones.c.user_id == uid)))
        if not row:
            raise HTTPException(404, "Project milestone not found.")
        return row

    @router.get("/milestones")
    async def list_milestones(project_id: int, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        rows = await database.fetch_all(milestones.select().where(
            (milestones.c.project_id == project_id) & (milestones.c.user_id == uid)
        ).order_by(milestones.c.position.asc(), milestones.c.created_at.asc(), milestones.c.id.asc()))
        return {"items": [{**dict(row), "created_at": str(row["created_at"]),
                           "updated_at": str(row["updated_at"])} for row in rows]}

    @router.post("/milestones", status_code=201)
    async def create_milestone(project_id: int, payload: dict, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        title = str(payload.get("title") or "").strip()
        description = str(payload.get("description") or "").strip()
        status = str(payload.get("status") or "planned").strip()
        if not title or len(title) > 200 or len(description) > 4000 or status not in MILESTONE_STATUSES:
            raise HTTPException(422, "Provide a milestone title (1–200 chars), description (up to 4000 chars), and supported status.")
        due_date = _validated_due_date(payload.get("due_date"))
        try:
            position = max(0, min(int(payload.get("position", 0)), 100000))
        except (TypeError, ValueError) as exc:
            raise HTTPException(422, "position must be an integer.") from exc
        now, milestone_id = datetime.now(timezone.utc), str(uuid.uuid4())
        async with database.transaction():
            await database.execute(milestones.insert().values(
                id=milestone_id, project_id=project_id, user_id=uid, title=title,
                description=description, due_date=due_date, status=status,
                position=position, created_at=now, updated_at=now))
            await record_event(project_id, uid, "milestone.created", "milestone", milestone_id,
                               {"title": title, "status": status, "due_date": due_date})
        return {"id": milestone_id, "status": status, "created_at": now.isoformat()}

    @router.patch("/milestones/{milestone_id}")
    async def update_milestone(project_id: int, milestone_id: str, payload: dict,
                               user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        current = await _owned_milestone(project_id, uid, milestone_id)
        updates = {}
        if "title" in payload:
            title = str(payload.get("title") or "").strip()
            if not title or len(title) > 200:
                raise HTTPException(422, "title must contain 1–200 characters.")
            updates["title"] = title
        if "description" in payload:
            description = str(payload.get("description") or "").strip()
            if len(description) > 4000:
                raise HTTPException(422, "description must be at most 4000 characters.")
            updates["description"] = description
        if "due_date" in payload:
            updates["due_date"] = _validated_due_date(payload.get("due_date"))
        if "status" in payload:
            status = str(payload.get("status") or "").strip()
            if status not in MILESTONE_STATUSES:
                raise HTTPException(422, "Unsupported milestone status.")
            updates["status"] = status
        if "position" in payload:
            try:
                updates["position"] = max(0, min(int(payload["position"]), 100000))
            except (TypeError, ValueError) as exc:
                raise HTTPException(422, "position must be an integer.") from exc
        if not updates:
            raise HTTPException(422, "Provide at least one milestone field to update.")
        now = datetime.now(timezone.utc)
        updates["updated_at"] = now
        async with database.transaction():
            result = await database.execute(milestones.update().where(
                (milestones.c.id == milestone_id) & (milestones.c.project_id == project_id) &
                (milestones.c.user_id == uid)).values(**updates))
            if result == 0:
                raise HTTPException(409, "Milestone changed. Reload and retry.")
            await record_event(project_id, uid, "milestone.updated", "milestone", milestone_id,
                               {"fields": sorted(k for k in updates if k != "updated_at")})
        return {"id": milestone_id, "updated_at": now.isoformat(), **{k: v for k, v in updates.items() if k != "updated_at"}}

    @router.get("/tasks")
    async def list_tasks(project_id: int, limit: int = 100, offset: int = 0,
                         status: str | None = None, milestone_id: str | None = None,
                         user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        limit, offset = _bounded_page(limit, offset)
        conditions = [tasks.c.project_id == project_id, tasks.c.user_id == uid]
        if status:
            if status not in TASK_STATUSES:
                raise HTTPException(422, "Unsupported task status filter.")
            conditions.append(tasks.c.status == status)
        if milestone_id:
            await _owned_milestone(project_id, uid, milestone_id)
            conditions.append(tasks.c.milestone_id == milestone_id)
        where = sqlalchemy.and_(*conditions)
        total_row = await database.fetch_one(sqlalchemy.select(sqlalchemy.func.count()).select_from(tasks).where(where))
        rows = await database.fetch_all(tasks.select().where(where)
            .order_by(tasks.c.position.asc(), tasks.c.created_at.asc(), tasks.c.id.asc())
            .limit(limit).offset(offset))
        total = int(total_row[0] or 0)
        return {"items": [{**dict(row), "created_at": str(row["created_at"]),
                           "updated_at": str(row["updated_at"])} for row in rows],
                "total": total, "limit": limit, "offset": offset, "has_more": offset + len(rows) < total}

    @router.post("/tasks", status_code=201)
    async def create_task(project_id: int, payload: dict, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        title = str(payload.get("title") or "").strip()
        description = str(payload.get("description") or "").strip()
        status = str(payload.get("status") or "todo").strip()
        priority = str(payload.get("priority") or "normal").strip()
        milestone_id = str(payload.get("milestone_id") or "").strip() or None
        if not title or len(title) > 200 or len(description) > 4000:
            raise HTTPException(422, "Provide a task title (1–200 characters) and description (up to 4000 characters).")
        if status not in TASK_STATUSES or priority not in TASK_PRIORITIES:
            raise HTTPException(422, "Unsupported task status or priority.")
        if milestone_id:
            await _owned_milestone(project_id, uid, milestone_id)
        due_date = _validated_due_date(payload.get("due_date"))
        try:
            position = max(0, min(int(payload.get("position", 0)), 100000))
        except (TypeError, ValueError) as exc:
            raise HTTPException(422, "position must be an integer.") from exc
        now, task_id = datetime.now(timezone.utc), str(uuid.uuid4())
        async with database.transaction():
            await database.execute(tasks.insert().values(
                id=task_id, project_id=project_id, user_id=uid, milestone_id=milestone_id,
                title=title, description=description, status=status, priority=priority,
                due_date=due_date, position=position, created_at=now, updated_at=now))
            await record_event(project_id, uid, "task.created", "task", task_id,
                               {"title": title, "status": status, "priority": priority, "due_date": due_date})
        return {"id": task_id, "status": status, "created_at": now.isoformat()}

    @router.patch("/tasks/{task_id}")
    async def update_task(project_id: int, task_id: str, payload: dict,
                          user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        current = await database.fetch_one(tasks.select().where(
            (tasks.c.id == task_id) & (tasks.c.project_id == project_id) &
            (tasks.c.user_id == uid)))
        if not current:
            raise HTTPException(404, "Project task not found.")
        updates = {}
        if "title" in payload:
            title = str(payload.get("title") or "").strip()
            if not title or len(title) > 200:
                raise HTTPException(422, "title must contain 1–200 characters.")
            updates["title"] = title
        if "description" in payload:
            description = str(payload.get("description") or "").strip()
            if len(description) > 4000:
                raise HTTPException(422, "description must be at most 4000 characters.")
            updates["description"] = description
        if "status" in payload:
            status = str(payload.get("status") or "").strip()
            if status not in TASK_STATUSES:
                raise HTTPException(422, "Unsupported task status.")
            updates["status"] = status
        if "priority" in payload:
            priority = str(payload.get("priority") or "").strip()
            if priority not in TASK_PRIORITIES:
                raise HTTPException(422, "Unsupported task priority.")
            updates["priority"] = priority
        if "due_date" in payload:
            updates["due_date"] = _validated_due_date(payload.get("due_date"))
        if "milestone_id" in payload:
            milestone_id = str(payload.get("milestone_id") or "").strip() or None
            if milestone_id:
                await _owned_milestone(project_id, uid, milestone_id)
            updates["milestone_id"] = milestone_id
        if "position" in payload:
            try:
                updates["position"] = max(0, min(int(payload["position"]), 100000))
            except (TypeError, ValueError) as exc:
                raise HTTPException(422, "position must be an integer.") from exc
        if not updates:
            raise HTTPException(422, "Provide at least one task field to update.")
        now = datetime.now(timezone.utc)
        updates["updated_at"] = now
        async with database.transaction():
            result = await database.execute(tasks.update().where(
                (tasks.c.id == task_id) & (tasks.c.project_id == project_id) &
                (tasks.c.user_id == uid)).values(**updates))
            if result == 0:
                raise HTTPException(409, "Task changed. Reload and retry.")
            await record_event(project_id, uid, "task.updated", "task", task_id,
                               {"fields": sorted(k for k in updates if k != "updated_at"),
                                "status": updates.get("status", current["status"])})
        return {"id": task_id, "updated_at": now.isoformat(), **{k: v for k, v in updates.items() if k != "updated_at"}}

    @router.get("/cockpit")
    async def get_project_cockpit(project_id: int, user=Depends(get_current_user)):
        """Return an owner-scoped operational snapshot from persisted Research Core records."""
        uid = await owned_project(project_id, user)

        lifecycle_row = await database.fetch_one(lifecycle.select().where(
            (lifecycle.c.project_id == project_id) & (lifecycle.c.user_id == uid)))
        lifecycle_status = str(lifecycle_row["status"]) if lifecycle_row else "draft"

        artifact_rows = await database.fetch_all(
            sqlalchemy.select(artifacts.c.artifact_type, sqlalchemy.func.count().label("count"))
            .where((artifacts.c.project_id == project_id) & (artifacts.c.user_id == uid))
            .group_by(artifacts.c.artifact_type))
        artifact_counts = {str(row["artifact_type"]): int(row["count"]) for row in artifact_rows}
        artifact_total = sum(artifact_counts.values())

        review_rows = await database.fetch_all(
            sqlalchemy.select(reviews.c.status, sqlalchemy.func.count().label("count"))
            .where((reviews.c.project_id == project_id) & (reviews.c.user_id == uid))
            .group_by(reviews.c.status))
        review_counts = {str(row["status"]): int(row["count"]) for row in review_rows}
        needs_attention = review_counts.get("open", 0) + review_counts.get("revision_required", 0)
        awaiting_decision = review_counts.get("responded", 0)

        lineage_row = await database.fetch_one(
            sqlalchemy.select(sqlalchemy.func.count()).select_from(lineage).where(
                (lineage.c.project_id == project_id) & (lineage.c.user_id == uid)))
        audit_total_row = await database.fetch_one(
            sqlalchemy.select(sqlalchemy.func.count()).select_from(audit).where(
                (audit.c.project_id == project_id) & (audit.c.user_id == uid)))
        recent_rows = await database.fetch_all(audit.select().where(
            (audit.c.project_id == project_id) & (audit.c.user_id == uid))
            .order_by(audit.c.created_at.desc(), audit.c.id.desc()).limit(10))

        task_rows = await database.fetch_all(tasks.select().where(
            (tasks.c.project_id == project_id) & (tasks.c.user_id == uid) &
            (tasks.c.status != "cancelled")))
        task_total = len(task_rows)
        task_completed = sum(1 for row in task_rows if row["status"] == "completed")
        task_blocked = sum(1 for row in task_rows if row["status"] == "blocked")
        milestone_rows = await database.fetch_all(milestones.select().where(
            (milestones.c.project_id == project_id) & (milestones.c.user_id == uid)))
        milestone_total = len(milestone_rows)
        milestone_completed = sum(1 for row in milestone_rows if row["status"] == "completed")
        deviation_rows = await database.fetch_all(deviations.select().where(
            (deviations.c.project_id == project_id) & (deviations.c.user_id == uid)))
        active_deviations = [row for row in deviation_rows if row["status"] not in {"verified", "closed"}]
        critical_deviations = sum(1 for row in active_deviations if row["severity"] == "critical")
        elevated_deviations = sum(1 for row in active_deviations if row["severity"] in {"high", "critical"})
        today = datetime.now(timezone.utc).date().isoformat()
        overdue_deviations = sum(
            1 for row in active_deviations
            if row["due_date"] and str(row["due_date"]) < today
        )
        quality_state = (
            "not_assessed" if not deviation_rows else
            "needs_attention" if elevated_deviations or overdue_deviations else "recorded"
        )
        next_actions = _cockpit_next_actions(artifact_total, review_counts)

        recent_activity = []
        for row in recent_rows:
            item = _record_to_dict(row)
            raw_details = item.pop("details_json", "{}")
            try:
                details = json.loads(raw_details) if isinstance(raw_details, str) else (raw_details or {})
            except (TypeError, ValueError):
                details = {}
            if not isinstance(details, dict):
                details = {}
            recent_activity.append({
                "id": str(item.get("id")),
                "action": item.get("action"),
                "target_type": item.get("target_type"),
                "target_id": item.get("target_id"),
                "details": details,
                "created_at": str(item.get("created_at")) if item.get("created_at") else None,
            })

        lineage_count = int(lineage_row[0] or 0) if lineage_row else 0
        audit_count = int(audit_total_row[0] or 0) if audit_total_row else 0
        return {
            "project_id": project_id,
            "lifecycle": {
                "status": lifecycle_status,
                "updated_at": str(lifecycle_row["updated_at"]) if lifecycle_row else None,
            },
            "progress": {
                "percentage": round(task_completed * 100 / task_total) if task_total else None,
                "completed": task_completed if task_total else None,
                "total": task_total if task_total else None,
                "blocked": task_blocked, "state": "measured" if task_total else "not_measured",
                "reason": None if task_total else "No non-cancelled project tasks have been recorded.",
            },
            "health": {"execution": "unknown", "quality": quality_state, "publication": "unknown"},
            "quality": {
                "total_deviations": len(deviation_rows),
                "active_deviations": len(active_deviations),
                "high_or_critical_active": elevated_deviations,
                "critical_active": critical_deviations,
                "overdue_active": overdue_deviations,
            },
            "artifacts": {"total": artifact_total, "by_type": artifact_counts},
            "lineage": {"relationships": lineage_count},
            "milestones": {"total": milestone_total, "completed": milestone_completed},
            "reviews": {
                "total": sum(review_counts.values()), "by_status": review_counts,
                "needs_attention": needs_attention, "awaiting_decision": awaiting_decision,
            },
            "audit": {"total": audit_count, "recent": recent_activity},
            "next_actions": next_actions,
            "capabilities": {
                "tasks": "available", "milestones": "available", "deadlines": "available",
                "evidence_claim_links": "available", "quality_deviations": "available",
            },
        }

    @router.get("/lifecycle")
    async def get_project_lifecycle(project_id: int, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        row = await database.fetch_one(lifecycle.select().where(
            (lifecycle.c.project_id == project_id) & (lifecycle.c.user_id == uid)))
        if not row:
            return {"project_id": project_id, "status": "draft", "updated_at": None}
        return {"project_id": project_id, "status": row["status"],
                "updated_at": str(row["updated_at"]), "updated_by": row["updated_by"]}

    @router.post("/lifecycle")
    async def update_project_lifecycle(project_id: int, payload: dict, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        expected = str(payload.get("expected_status") or "").strip()
        requested = str(payload.get("status") or "").strip()
        current_row = await database.fetch_one(lifecycle.select().where(
            (lifecycle.c.project_id == project_id) & (lifecycle.c.user_id == uid)))
        current = str(current_row["status"]) if current_row else "draft"
        if expected != current:
            raise HTTPException(409, "Project status changed. Reload and retry.")
        try:
            validate_project_status_transition(current, requested)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        now = datetime.now(timezone.utc)
        try:
            async with database.transaction():
                if current_row:
                    result = await database.execute(lifecycle.update().where(
                        (lifecycle.c.project_id == project_id) & (lifecycle.c.user_id == uid) &
                        (lifecycle.c.status == expected)).values(
                            status=requested, updated_at=now, updated_by=uid))
                    if result == 0:
                        raise HTTPException(409, "Project status changed. Reload and retry.")
                else:
                    await database.execute(lifecycle.insert().values(
                        project_id=project_id, user_id=uid, status=requested,
                        updated_at=now, updated_by=uid))
                await record_event(project_id, uid, "project.status_changed", "project", str(project_id),
                                   {"from": current, "to": requested})
        except sqlalchemy.exc.IntegrityError as exc:
            # Two first-time transitions can both observe the implicit draft state.
            # The project_id primary key makes the losing insert a conflict; translate
            # it into a retryable response instead of leaking a database error.
            raise HTTPException(409, "Project status changed concurrently. Reload and retry.") from exc
        return {"project_id": project_id, "status": requested, "updated_at": now.isoformat()}

    @router.get("/artifacts")
    async def list_artifacts(project_id: int, limit: int = 100, offset: int = 0,
                             artifact_type: str | None = None, q: str | None = None,
                             user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        limit, offset = _bounded_page(limit, offset)
        conditions = [artifacts.c.project_id == project_id, artifacts.c.user_id == uid]
        if artifact_type:
            if artifact_type not in ARTIFACT_TYPES:
                raise HTTPException(422, "Unsupported artifact_type filter.")
            conditions.append(artifacts.c.artifact_type == artifact_type)
        if q and q.strip():
            term = q.strip()[:100]
            conditions.append(artifacts.c.title.ilike(f"%{term}%"))
        where = sqlalchemy.and_(*conditions)
        total_row = await database.fetch_one(sqlalchemy.select(sqlalchemy.func.count()).select_from(
            artifacts).where(where))
        rows = await database.fetch_all(artifacts.select().where(where)
            .order_by(artifacts.c.created_at.desc(), artifacts.c.id.desc())
            .limit(limit).offset(offset))
        latest_by_artifact: dict[str, dict] = {}
        artifact_ids = [str(row["id"]) for row in rows]
        if artifact_ids:
            latest_rows = await database.fetch_all(versions.select().where(
                versions.c.project_id == project_id, versions.c.user_id == uid,
                versions.c.artifact_id.in_(artifact_ids)
            ).order_by(versions.c.version_number.desc()))
            for version in latest_rows:
                artifact_id = str(version["artifact_id"])
                if artifact_id in latest_by_artifact:
                    continue
                encoded = version["metadata_json"]
                latest_by_artifact[artifact_id] = {
                    "version_number": version["version_number"],
                    "metadata": json.loads(encoded),
                    "content_hash": version["content_hash"],
                    "integrity_verified": hashlib.sha256(encoded.encode("utf-8")).hexdigest() == version["content_hash"],
                }
        items = []
        for row in rows:
            item = {**dict(row), "created_at": str(row["created_at"])}
            item["latest_version"] = latest_by_artifact.get(str(row["id"]))
            items.append(item)
        total = int(total_row[0] or 0)
        return {"items": items, "total": total, "limit": limit, "offset": offset,
                "has_more": offset + len(rows) < total}

    @router.post("/artifacts", status_code=201)
    async def create_artifact(project_id: int, payload: dict, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        kind = str(payload.get("artifact_type") or "").strip()
        title = str(payload.get("title") or "").strip()
        external_ref = str(payload.get("external_ref") or "").strip()
        if kind not in ARTIFACT_TYPES:
            raise HTTPException(422, "Unsupported artifact_type.")
        if not title or len(title) > 200 or len(external_ref) > 255:
            raise HTTPException(422, "Provide a title (1–200 characters) and a valid external_ref.")
        try:
            encoded, digest = _canonical_json(payload.get("metadata", {}))
        except (ValueError, TypeError) as exc:
            raise HTTPException(422, str(exc)) from exc
        now, artifact_id, version_id = datetime.now(timezone.utc), str(uuid.uuid4()), str(uuid.uuid4())
        async with database.transaction():
            await database.execute(artifacts.insert().values(
                id=artifact_id, project_id=project_id, user_id=uid, artifact_type=kind,
                title=title, external_ref=external_ref, created_at=now))
            await database.execute(versions.insert().values(
                id=version_id, artifact_id=artifact_id, project_id=project_id, user_id=uid,
                version_number=1, metadata_json=encoded, content_hash=digest,
                created_at=now, created_by=uid))
            await record_event(project_id, uid, "artifact.created", "artifact", artifact_id,
                               {"artifact_type": kind, "version": 1, "content_hash": digest})
        return {"id": artifact_id, "version_id": version_id, "version": 1,
                "content_hash": digest, "created_at": now.isoformat()}

    @router.get("/artifacts/{artifact_id}")
    async def get_artifact(project_id: int, artifact_id: str, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        row = await database.fetch_one(artifacts.select().where(
            (artifacts.c.id == artifact_id) & (artifacts.c.project_id == project_id) &
            (artifacts.c.user_id == uid)))
        if not row:
            raise HTTPException(404, "Research artifact not found.")
        item = dict(row)
        item["created_at"] = str(item["created_at"])
        version_rows = await database.fetch_all(versions.select().where(
            (versions.c.artifact_id == artifact_id) & (versions.c.project_id == project_id) &
            (versions.c.user_id == uid)
        ).order_by(versions.c.version_number.desc()).limit(100))
        item["versions"] = []
        for version in version_rows:
            entry = dict(version)
            encoded = entry.pop("metadata_json")
            entry["metadata"] = json.loads(encoded)
            entry["integrity_verified"] = hashlib.sha256(encoded.encode("utf-8")).hexdigest() == entry["content_hash"]
            entry["created_at"] = str(entry["created_at"])
            item["versions"].append(entry)
        return item

    @router.get("/artifacts/{artifact_id}/versions")
    async def list_artifact_versions(project_id: int, artifact_id: str, limit: int = 100,
                                     offset: int = 0, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        artifact = await database.fetch_one(sqlalchemy.select(artifacts.c.id).where(
            (artifacts.c.id == artifact_id) & (artifacts.c.project_id == project_id) &
            (artifacts.c.user_id == uid)))
        if not artifact:
            raise HTTPException(404, "Research artifact not found.")
        limit, offset = _bounded_page(limit, offset, maximum=200)
        where = sqlalchemy.and_(versions.c.artifact_id == artifact_id,
                                versions.c.project_id == project_id, versions.c.user_id == uid)
        total_row = await database.fetch_one(sqlalchemy.select(sqlalchemy.func.count()).select_from(
            versions).where(where))
        rows = await database.fetch_all(versions.select().where(where)
            .order_by(versions.c.version_number.desc()).limit(limit).offset(offset))
        items = []
        for row in rows:
            entry = dict(row)
            encoded = entry.pop("metadata_json")
            entry["metadata"] = json.loads(encoded)
            entry["integrity_verified"] = hashlib.sha256(encoded.encode("utf-8")).hexdigest() == entry["content_hash"]
            entry["created_at"] = str(entry["created_at"])
            items.append(entry)
        total = int(total_row[0] or 0)
        return {"items": items, "total": total, "limit": limit, "offset": offset,
                "has_more": offset + len(items) < total}

    @router.post("/artifacts/{artifact_id}/versions", status_code=201)
    async def add_artifact_version(project_id: int, artifact_id: str, payload: dict,
                                   user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        artifact = await database.fetch_one(artifacts.select().where(
            (artifacts.c.id == artifact_id) & (artifacts.c.project_id == project_id) &
            (artifacts.c.user_id == uid)))
        if not artifact:
            raise HTTPException(404, "Research artifact not found.")
        try:
            encoded, digest = _canonical_json(payload.get("metadata", {}))
        except (ValueError, TypeError) as exc:
            raise HTTPException(422, str(exc)) from exc
        now, version_id = datetime.now(timezone.utc), str(uuid.uuid4())
        try:
            async with database.transaction():
                latest = await database.fetch_one(sqlalchemy.select(sqlalchemy.func.max(versions.c.version_number)).where(
                    (versions.c.artifact_id == artifact_id) & (versions.c.project_id == project_id) &
                    (versions.c.user_id == uid)))
                number = int(latest[0] or 0) + 1
                await database.execute(versions.insert().values(
                    id=version_id, artifact_id=artifact_id, project_id=project_id, user_id=uid,
                    version_number=number, metadata_json=encoded, content_hash=digest,
                    created_at=now, created_by=uid))
                await record_event(project_id, uid, "artifact.version_created", "artifact_version", version_id,
                                   {"artifact_id": artifact_id, "version": number, "content_hash": digest})
    
        except sqlalchemy.exc.IntegrityError as exc:
            raise HTTPException(409, "A concurrent version was added. Reload the artifact and retry.") from exc
        return {"id": version_id, "artifact_id": artifact_id, "version": number,
                "content_hash": digest, "created_at": now.isoformat()}

    @router.get("/lineage")
    async def list_lineage(project_id: int, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        rows = await database.fetch_all(lineage.select().where(
            (lineage.c.project_id == project_id) & (lineage.c.user_id == uid)
        ).order_by(lineage.c.created_at.asc()).limit(2000))
        return {"items": [{**dict(row), "created_at": str(row["created_at"])} for row in rows]}

    @router.post("/lineage", status_code=201)
    async def create_lineage(project_id: int, payload: dict, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        source, target = str(payload.get("source_artifact_id") or ""), str(payload.get("target_artifact_id") or "")
        relation = str(payload.get("relationship") or "")
        if not source or not target or source == target or relation not in RELATIONSHIPS:
            raise HTTPException(422, "Provide distinct artifact IDs and a supported relationship.")
        ids = await database.fetch_all(sqlalchemy.select(artifacts.c.id).where(
            (artifacts.c.project_id == project_id) & (artifacts.c.user_id == uid) &
            artifacts.c.id.in_([source, target])))
        if {str(row[0]) for row in ids} != {source, target}:
            raise HTTPException(404, "Both artifacts must belong to this project.")
        existing = await database.fetch_all(lineage.select().where(lineage.c.project_id == project_id))
        edges = [dict(row) for row in existing]
        if any(e["source_artifact_id"] == source and e["target_artifact_id"] == target and e["relationship"] == relation for e in edges):
            raise HTTPException(409, "This lineage relationship already exists.")
        if _would_cycle(edges, source, target):
            raise HTTPException(422, "This relationship would create a directed lineage cycle.")
        now, edge_id = datetime.now(timezone.utc), str(uuid.uuid4())
        async with database.transaction():
            await database.execute(lineage.insert().values(
                id=edge_id, project_id=project_id, user_id=uid, source_artifact_id=source,
                target_artifact_id=target, relationship=relation, created_at=now))
            await record_event(project_id, uid, "lineage.created", "lineage_edge", edge_id,
                               {"source": source, "target": target, "relationship": relation})
        return {"id": edge_id, "created_at": now.isoformat()}

    @router.get("/audit")
    async def list_audit_events(project_id: int, limit: int = 100, offset: int = 0,
                                user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        limit, offset = _bounded_page(limit, offset, maximum=500)
        where = sqlalchemy.and_(audit.c.project_id == project_id, audit.c.user_id == uid)
        total_row = await database.fetch_one(sqlalchemy.select(sqlalchemy.func.count()).select_from(
            audit).where(where))
        rows = await database.fetch_all(audit.select().where(where)
            .order_by(audit.c.created_at.desc(), audit.c.id.desc()).limit(limit).offset(offset))
        total = int(total_row[0] or 0)
        return {"items": [{**{k: v for k, v in dict(row).items() if k != "details_json"},
                           "details": json.loads(row["details_json"]),
                           "created_at": str(row["created_at"])} for row in rows],
                "total": total, "limit": limit, "offset": offset,
                "has_more": offset + len(rows) < total}


    @router.get("/reviews")
    async def list_reviews(project_id: int, limit: int = 50, offset: int = 0,
                          user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        limit, offset = _bounded_page(limit, offset, maximum=100)
        where = sqlalchemy.and_(reviews.c.project_id == project_id, reviews.c.user_id == uid)
        total_row = await database.fetch_one(sqlalchemy.select(sqlalchemy.func.count()).select_from(reviews).where(where))
        rows = await database.fetch_all(reviews.select().where(where)
            .order_by(reviews.c.updated_at.desc(), reviews.c.id.desc()).limit(limit).offset(offset))
        total = int(total_row[0] or 0)
        return {"items": [{**dict(row), "created_at": str(row["created_at"]),
                           "updated_at": str(row["updated_at"])} for row in rows],
                "total": total, "limit": limit, "offset": offset,
                "has_more": offset + len(rows) < total}

    @router.post("/reviews", status_code=201)
    async def create_review(project_id: int, payload: dict, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        title = str(payload.get("title") or "").strip()
        scope = str(payload.get("scope") or "").strip()
        if not title or len(title) > 200 or len(scope) > 4000:
            raise HTTPException(422, "Provide a review title (1–200 characters) and scope (up to 4000 characters).")
        now, review_id = datetime.now(timezone.utc), str(uuid.uuid4())
        async with database.transaction():
            await database.execute(reviews.insert().values(
                id=review_id, project_id=project_id, user_id=uid, title=title, scope=scope,
                status="open", created_at=now, updated_at=now))
            await record_event(project_id, uid, "review.created", "review", review_id,
                               {"title": title, "status": "open"})
        return {"id": review_id, "status": "open", "created_at": now.isoformat()}

    @router.get("/reviews/{review_id}")
    async def get_review(project_id: int, review_id: str, limit: int = 100, offset: int = 0,
                         user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        review = await database.fetch_one(reviews.select().where(
            (reviews.c.id == review_id) & (reviews.c.project_id == project_id) &
            (reviews.c.user_id == uid)))
        if not review:
            raise HTTPException(404, "Review cycle not found.")
        limit, offset = _bounded_page(limit, offset, maximum=200)
        where = sqlalchemy.and_(review_events.c.review_id == review_id,
                                review_events.c.project_id == project_id,
                                review_events.c.user_id == uid)
        total_row = await database.fetch_one(sqlalchemy.select(sqlalchemy.func.count()).select_from(
            review_events).where(where))
        rows = await database.fetch_all(review_events.select().where(where)
            .order_by(review_events.c.created_at.asc(), review_events.c.id.asc())
            .limit(limit).offset(offset))
        total = int(total_row[0] or 0)
        return {"review": {**dict(review), "created_at": str(review["created_at"]),
                           "updated_at": str(review["updated_at"])},
                "events": [{**dict(row), "created_at": str(row["created_at"])} for row in rows],
                "total_events": total, "limit": limit, "offset": offset,
                "has_more": offset + len(rows) < total}

    @router.post("/reviews/{review_id}/events", status_code=201)
    async def append_review_event(project_id: int, review_id: str, payload: dict,
                                  user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        review = await database.fetch_one(reviews.select().where(
            (reviews.c.id == review_id) & (reviews.c.project_id == project_id) &
            (reviews.c.user_id == uid)))
        if not review:
            raise HTTPException(404, "Review cycle not found.")
        event_type = str(payload.get("event_type") or "").strip()
        content = str(payload.get("content") or "").strip()
        section_ref = str(payload.get("section_ref") or "").strip()
        severity = str(payload.get("severity") or "").strip()
        decision = str(payload.get("decision") or "").strip() or None
        if event_type not in REVIEW_EVENT_TYPES or not content or len(content) > 8000:
            raise HTTPException(422, "Provide a supported event_type and content (1–8000 characters).")
        if len(section_ref) > 200 or severity not in {"", "low", "medium", "high"}:
            raise HTTPException(422, "Invalid section_ref or severity.")
        if event_type == "decision" and severity:
            raise HTTPException(422, "Severity is only valid for reviewer comments.")
        try:
            status_after = next_review_status(str(review["status"]), event_type, decision)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        now, event_id = datetime.now(timezone.utc), str(uuid.uuid4())
        try:
            async with database.transaction():
                result = await database.execute(reviews.update().where(
                    (reviews.c.id == review_id) & (reviews.c.project_id == project_id) &
                    (reviews.c.user_id == uid) & (reviews.c.status == review["status"])
                ).values(status=status_after, updated_at=now))
                if result == 0:
                    raise HTTPException(409, "Review status changed concurrently. Reload and retry.")
                await database.execute(review_events.insert().values(
                    id=event_id, review_id=review_id, project_id=project_id, user_id=uid,
                    event_type=event_type, content=content, section_ref=section_ref,
                    severity=severity, status_after=status_after, created_at=now, created_by=uid))
                await record_event(project_id, uid, "review.event_created", "review_event", event_id,
                                   {"review_id": review_id, "event_type": event_type,
                                    "status_after": status_after, "section_ref": section_ref,
                                    "severity": severity})
        except sqlalchemy.exc.IntegrityError as exc:
            raise HTTPException(409, "Review changed concurrently. Reload and retry.") from exc
        return {"id": event_id, "review_id": review_id, "status": status_after,
                "created_at": now.isoformat()}

    @router.get("/claims")
    async def list_claims(project_id: int, limit: int = 100, offset: int = 0,
                          user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        limit, offset = _bounded_page(limit, offset, maximum=200)
        where = sqlalchemy.and_(claims.c.project_id == project_id, claims.c.user_id == uid)
        total_row = await database.fetch_one(sqlalchemy.select(sqlalchemy.func.count()).select_from(claims).where(where))
        rows = await database.fetch_all(claims.select().where(where)
            .order_by(claims.c.updated_at.desc(), claims.c.id.desc()).limit(limit).offset(offset))
        items = []
        for row in rows:
            item = {**dict(row), "created_at": str(row["created_at"]), "updated_at": str(row["updated_at"])}
            evidence_rows = await database.fetch_all(claim_evidence.select().where(
                (claim_evidence.c.claim_id == row["id"]) & (claim_evidence.c.project_id == project_id) &
                (claim_evidence.c.user_id == uid)
            ).order_by(claim_evidence.c.created_at.asc(), claim_evidence.c.id.asc()))
            item["evidence"] = [{**dict(e), "created_at": str(e["created_at"])} for e in evidence_rows]
            items.append(item)
        total = int(total_row[0] or 0)
        return {"items": items, "total": total, "limit": limit, "offset": offset,
                "has_more": offset + len(items) < total,
                "traceability_note": "Evidence links record provenance only; they do not independently validate a claim."}

    @router.post("/claims", status_code=201)
    async def create_claim(project_id: int, payload: dict, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        claim_text = str(payload.get("claim_text") or "").strip()
        claim_type = str(payload.get("claim_type") or "general").strip()
        section_ref = str(payload.get("section_ref") or "").strip()
        status = str(payload.get("status") or "draft").strip()
        if not claim_text or len(claim_text) > 8000 or not claim_type or len(claim_type) > 40:
            raise HTTPException(422, "claim_text must contain 1–8000 characters and claim_type 1–40 characters.")
        if status not in {"draft", "under_review", "revised", "withdrawn"} or len(section_ref) > 200:
            raise HTTPException(422, "Unsupported claim status or section_ref.")
        now, claim_id = datetime.now(timezone.utc), str(uuid.uuid4())
        async with database.transaction():
            await database.execute(claims.insert().values(
                id=claim_id, project_id=project_id, user_id=uid, claim_text=claim_text,
                claim_type=claim_type, status=status, section_ref=section_ref,
                created_at=now, updated_at=now))
            await record_event(project_id, uid, "claim.created", "claim", claim_id,
                               {"claim_type": claim_type, "status": status})
        return {"id": claim_id, "status": status, "created_at": now.isoformat()}

    @router.patch("/claims/{claim_id}")
    async def update_claim(project_id: int, claim_id: str, payload: dict,
                           user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        current = await database.fetch_one(claims.select().where(
            (claims.c.id == claim_id) & (claims.c.project_id == project_id) &
            (claims.c.user_id == uid)))
        if not current:
            raise HTTPException(404, "Research claim not found.")
        updates = {}
        if "claim_text" in payload:
            value = str(payload.get("claim_text") or "").strip()
            if not value or len(value) > 8000:
                raise HTTPException(422, "claim_text must contain 1–8000 characters.")
            updates["claim_text"] = value
        if "claim_type" in payload:
            value = str(payload.get("claim_type") or "").strip()
            if not value or len(value) > 40:
                raise HTTPException(422, "claim_type must contain 1–40 characters.")
            updates["claim_type"] = value
        if "section_ref" in payload:
            value = str(payload.get("section_ref") or "").strip()
            if len(value) > 200:
                raise HTTPException(422, "section_ref must be at most 200 characters.")
            updates["section_ref"] = value
        if "status" in payload:
            value = str(payload.get("status") or "").strip()
            if value not in {"draft", "under_review", "revised", "withdrawn"}:
                raise HTTPException(422, "Unsupported claim status.")
            updates["status"] = value
        if not updates:
            raise HTTPException(422, "Provide at least one supported claim field.")
        now = datetime.now(timezone.utc)
        updates["updated_at"] = now
        await database.execute(claims.update().where(
            (claims.c.id == claim_id) & (claims.c.project_id == project_id) &
            (claims.c.user_id == uid)).values(**updates))
        await record_event(project_id, uid, "claim.updated", "claim", claim_id,
                           {"fields": sorted(k for k in updates if k != "updated_at")})
        return {"id": claim_id, "updated_at": now.isoformat()}

    @router.post("/claims/{claim_id}/evidence", status_code=201)
    async def link_claim_evidence(project_id: int, claim_id: str, payload: dict,
                                  user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        claim = await database.fetch_one(claims.select().where(
            (claims.c.id == claim_id) & (claims.c.project_id == project_id) &
            (claims.c.user_id == uid)))
        if not claim:
            raise HTTPException(404, "Research claim not found.")
        artifact_id = str(payload.get("artifact_id") or "").strip()
        relationship = str(payload.get("relationship") or "supports").strip()
        notes = str(payload.get("notes") or "").strip()
        if not artifact_id or relationship not in {"supports", "challenges", "contextualizes"} or len(notes) > 2000:
            raise HTTPException(422, "Provide an artifact_id, supported relationship and notes up to 2000 characters.")
        artifact = await database.fetch_one(artifacts.select().where(
            (artifacts.c.id == artifact_id) & (artifacts.c.project_id == project_id) &
            (artifacts.c.user_id == uid)))
        if not artifact:
            raise HTTPException(404, "Evidence artifact not found in this project.")
        now, evidence_id = datetime.now(timezone.utc), str(uuid.uuid4())
        try:
            async with database.transaction():
                await database.execute(claim_evidence.insert().values(
                    id=evidence_id, claim_id=claim_id, artifact_id=artifact_id,
                    project_id=project_id, user_id=uid, relationship=relationship,
                    notes=notes, created_at=now))
                await record_event(project_id, uid, "claim.evidence_linked", "claim_evidence", evidence_id,
                                   {"claim_id": claim_id, "artifact_id": artifact_id,
                                    "relationship": relationship})
        except sqlalchemy.exc.IntegrityError as exc:
            raise HTTPException(409, "This evidence relationship already exists.") from exc
        return {"id": evidence_id, "claim_id": claim_id, "artifact_id": artifact_id,
                "relationship": relationship, "created_at": now.isoformat(),
                "validation": "not_assessed"}

    @router.get("/deviations")
    async def list_deviations(project_id: int, limit: int = 100, offset: int = 0,
                              status: str | None = None, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        limit, offset = _bounded_page(limit, offset, maximum=200)
        conditions = [deviations.c.project_id == project_id, deviations.c.user_id == uid]
        if status:
            if status not in {"open", "investigating", "corrective_action", "implemented", "verified", "closed"}:
                raise HTTPException(422, "Unsupported deviation status.")
            conditions.append(deviations.c.status == status)
        where = sqlalchemy.and_(*conditions)
        total_row = await database.fetch_one(sqlalchemy.select(sqlalchemy.func.count()).select_from(deviations).where(where))
        rows = await database.fetch_all(deviations.select().where(where)
            .order_by(deviations.c.updated_at.desc(), deviations.c.id.desc()).limit(limit).offset(offset))
        items = [{**dict(row), "created_at": str(row["created_at"]),
                  "updated_at": str(row["updated_at"])} for row in rows]
        total = int(total_row[0] or 0)
        return {"items": items, "total": total, "limit": limit, "offset": offset,
                "has_more": offset + len(items) < total}

    @router.post("/deviations", status_code=201)
    async def create_deviation(project_id: int, payload: dict, user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        title = str(payload.get("title") or "").strip()
        category = str(payload.get("category") or "other").strip()
        severity = str(payload.get("severity") or "medium").strip()
        description = str(payload.get("description") or "").strip()
        impact = str(payload.get("impact") or "").strip()
        artifact_id = str(payload.get("artifact_id") or "").strip() or None
        claim_id = str(payload.get("claim_id") or "").strip() or None
        owner_label = str(payload.get("owner_label") or "").strip()
        due_date = _validated_due_date(payload.get("due_date"))
        if not title or len(title) > 200 or not description or len(description) > 8000:
            raise HTTPException(422, "Provide a title (1–200 chars) and description (1–8000 chars).")
        if category not in {"protocol", "data", "quality", "safety", "ethics", "other"}:
            raise HTTPException(422, "Unsupported deviation category.")
        if severity not in {"low", "medium", "high", "critical"}:
            raise HTTPException(422, "Unsupported deviation severity.")
        if len(impact) > 4000 or len(owner_label) > 120:
            raise HTTPException(422, "Impact or owner label exceeds the allowed length.")
        if artifact_id and not await database.fetch_one(sqlalchemy.select(artifacts.c.id).where(
            (artifacts.c.id == artifact_id) & (artifacts.c.project_id == project_id) &
            (artifacts.c.user_id == uid))):
            raise HTTPException(404, "Linked artifact not found in this project.")
        if claim_id and not await database.fetch_one(sqlalchemy.select(claims.c.id).where(
            (claims.c.id == claim_id) & (claims.c.project_id == project_id) &
            (claims.c.user_id == uid))):
            raise HTTPException(404, "Linked claim not found in this project.")
        now, deviation_id = datetime.now(timezone.utc), str(uuid.uuid4())
        async with database.transaction():
            await database.execute(deviations.insert().values(
                id=deviation_id, project_id=project_id, user_id=uid, title=title,
                category=category, severity=severity, description=description, impact=impact,
                root_cause="", corrective_action="", status="open", owner_label=owner_label,
                due_date=due_date, artifact_id=artifact_id, claim_id=claim_id,
                created_at=now, updated_at=now))
            await record_event(project_id, uid, "quality.deviation_created", "quality_deviation",
                               deviation_id, {"category": category, "severity": severity,
                                              "artifact_id": artifact_id, "claim_id": claim_id})
        return {"id": deviation_id, "status": "open", "created_at": now.isoformat()}

    @router.patch("/deviations/{deviation_id}")
    async def update_deviation(project_id: int, deviation_id: str, payload: dict,
                               user=Depends(get_current_user)):
        uid = await owned_project(project_id, user)
        current = await database.fetch_one(deviations.select().where(
            (deviations.c.id == deviation_id) & (deviations.c.project_id == project_id) &
            (deviations.c.user_id == uid)))
        if not current:
            raise HTTPException(404, "Quality deviation not found.")
        updates = {}
        limits = {"title": 200, "description": 8000, "impact": 4000,
                  "root_cause": 4000, "corrective_action": 4000, "owner_label": 120}
        for field, maximum in limits.items():
            if field in payload:
                value = str(payload.get(field) or "").strip()
                if field in {"title", "description"} and not value:
                    raise HTTPException(422, f"{field} cannot be empty.")
                if len(value) > maximum:
                    raise HTTPException(422, f"{field} exceeds {maximum} characters.")
                updates[field] = value
        if "status" in payload:
            value = str(payload.get("status") or "").strip()
            if value not in {"open", "investigating", "corrective_action", "implemented", "verified", "closed"}:
                raise HTTPException(422, "Unsupported deviation status.")
            if value == "verified" and not str(payload.get("corrective_action", current["corrective_action"]) or "").strip():
                raise HTTPException(422, "A corrective action must be documented before verification.")
            updates["status"] = value
        if "severity" in payload:
            value = str(payload.get("severity") or "").strip()
            if value not in {"low", "medium", "high", "critical"}:
                raise HTTPException(422, "Unsupported deviation severity.")
            updates["severity"] = value
        if "due_date" in payload:
            updates["due_date"] = _validated_due_date(payload.get("due_date"))
        if not updates:
            raise HTTPException(422, "Provide at least one supported deviation field.")
        now = datetime.now(timezone.utc)
        updates["updated_at"] = now
        async with database.transaction():
            result = await database.execute(deviations.update().where(
                (deviations.c.id == deviation_id) & (deviations.c.project_id == project_id) &
                (deviations.c.user_id == uid)).values(**updates))
            if result == 0:
                raise HTTPException(409, "Deviation changed concurrently. Reload and retry.")
            await record_event(project_id, uid, "quality.deviation_updated", "quality_deviation",
                               deviation_id, {"fields": sorted(k for k in updates if k != "updated_at")})
        return {"id": deviation_id, "updated_at": now.isoformat(),
                **{k: v for k, v in updates.items() if k != "updated_at"}}

    return router

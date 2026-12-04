"""Per-user pharmaceutical safety watchlists and source-linked in-app alerts.

Refresh is user-triggered and bounded. Alerts are deduplicated by source record
identity; they are research signals, not causality or clinical recommendations.
"""
from __future__ import annotations

import asyncio
import hashlib
import hmac
import json
import os
import re
from urllib.parse import urlsplit
from datetime import datetime, timedelta, timezone
from typing import Any

import requests
import sqlalchemy
from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import BaseModel, Field

from pharma_ema import DATASETS, fetch_ema_dataset, search_ema_records, EmaSourceUnavailable

log = __import__("logging").getLogger("primerai.pharma.alerts")

EMA_KINDS = ("dhpc", "psusa", "shortages", "post_authorisation", "referrals")
EMA_TTL = timedelta(hours=6)
_ema_cache: dict[str, tuple[datetime, dict[str, Any]]] = {}


class WatchDrug(BaseModel):
    drug_name: str = Field(min_length=2, max_length=100)


class SchedulePreference(BaseModel):
    enabled: bool
    interval_hours: int = Field(default=24, ge=6, le=24)


SCHEDULER_STALE_AFTER = timedelta(minutes=45)
SCHEDULER_FAILURE_ALERT_THRESHOLD = 3
SCHEDULER_RETRY_DELAY = timedelta(hours=1)


def _scheduler_retry_at(now: datetime | None = None) -> str:
    """Return a bounded retry time for an unsuccessful scheduled refresh."""
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)
    return (current + SCHEDULER_RETRY_DELAY).isoformat()


def _scheduler_admin_recipients(raw: str | None) -> list[str]:
    """Return normalized, deduplicated admin email recipients."""
    recipients = []
    seen = set()
    for value in (raw or "").split(","):
        email = value.strip()
        key = email.casefold()
        if email and key not in seen and "@" in email:
            recipients.append(email)
            seen.add(key)
    return recipients


def _scheduler_alert_message(snapshot: dict[str, Any]) -> tuple[str, str]:
    failures = int(snapshot.get("consecutive_failures") or 0)
    last_attempt = str(snapshot.get("last_attempt_at") or "unknown")
    subject = "[BioAIFlow] Pharma scheduler requires attention"
    body = (
        "The Pharma safety scheduler has reached its consecutive-failure alert threshold.\n\n"
        f"Status: {snapshot.get('status', 'unknown')}\n"
        f"Consecutive failed/partial cycles: {failures}\n"
        f"Last attempt (UTC): {last_attempt}\n"
        "Open the Pharma Safety Alert Center and review Scheduler Health for details.\n\n"
        "This operational alert contains no patient or user identifiers."
    )
    return subject, body


async def _send_scheduler_admin_alert(snapshot: dict[str, Any]) -> bool:
    """Send a transition-only operational alert; fail closed when SMTP is absent."""
    recipients = _scheduler_admin_recipients(os.getenv("ADMIN_EMAILS"))
    host = os.getenv("SMTP_HOST", "").strip()
    sender = (os.getenv("SMTP_FROM") or os.getenv("SMTP_USER", "")).strip()
    if not recipients or not host or not sender:
        log.warning("Scheduler critical alert not emailed: admin recipients or SMTP are not configured")
        return False
    import smtplib
    from email.message import EmailMessage

    subject, body = _scheduler_alert_message(snapshot)
    message = EmailMessage()
    message["From"] = sender
    message["To"] = ", ".join(recipients)
    message["Subject"] = subject
    message.set_content(body)

    def deliver():
        port = int(os.getenv("SMTP_PORT", "587"))
        starttls = os.getenv("SMTP_STARTTLS", "true").strip().lower() == "true"
        with smtplib.SMTP(host, port, timeout=20) as server:
            if starttls:
                server.starttls()
            smtp_user = os.getenv("SMTP_USER", "").strip()
            if smtp_user:
                server.login(smtp_user, os.getenv("SMTP_PASSWORD", ""))
            server.send_message(message)

    try:
        await asyncio.to_thread(deliver)
        return True
    except Exception:
        log.exception("Pharma scheduler admin alert email delivery failed")
        return False


def _scheduler_health_snapshot(rows, now: datetime | None = None) -> dict[str, Any]:
    """Summarize scheduler execution health without returning raw errors or user IDs."""
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)
    normalized = []
    for row in rows:
        item = dict(row._mapping) if hasattr(row, "_mapping") else dict(row)
        try:
            started = datetime.fromisoformat(str(item.get("started_at") or "").replace("Z", "+00:00"))
            if started.tzinfo is None:
                started = started.replace(tzinfo=timezone.utc)
        except (TypeError, ValueError):
            continue
        normalized.append((started, item))
    normalized.sort(key=lambda pair: pair[0], reverse=True)
    if not normalized:
        return {
            "status": "unknown", "reason": "no_runs", "last_attempt_at": None,
            "last_success_at": None, "minutes_since_last_attempt": None,
            "consecutive_failures": 0,
            "failure_alert_threshold": SCHEDULER_FAILURE_ALERT_THRESHOLD,
            "stale_after_minutes": 45, "recent_runs": [],
        }
    latest_started, latest = normalized[0]
    age_minutes = max(0, int((current - latest_started).total_seconds() // 60))
    last_success = next(
        (str(item.get("finished_at") or item.get("started_at") or "")
         for _, item in normalized if item.get("status") == "completed"), None
    )
    consecutive_failures = 0
    for _, item in normalized:
        if item.get("status") in ("failed", "partial"):
            consecutive_failures += 1
        else:
            break
    if consecutive_failures >= SCHEDULER_FAILURE_ALERT_THRESHOLD:
        status, reason = "critical", "repeated_failures"
    elif age_minutes >= 45:
        status, reason = "degraded", "execution_stale"
    elif latest.get("status") in ("failed", "partial"):
        status, reason = "degraded", "latest_run_not_clean"
    elif latest.get("status") != "completed":
        status, reason = "degraded", "latest_run_incomplete"
    else:
        status, reason = "healthy", "recent_success"
    recent_runs = [{
        "run_id": item.get("id"), "status": item.get("status"),
        "users_due": int(item.get("users_due") or 0),
        "users_checked": int(item.get("users_checked") or 0),
        "started_at": item.get("started_at"), "finished_at": item.get("finished_at"),
        "duration_ms": int(item.get("duration_ms") or 0),
    } for _, item in normalized[:10]]
    return {
        "status": status, "reason": reason,
        "last_attempt_at": latest.get("started_at"), "last_success_at": last_success,
        "minutes_since_last_attempt": age_minutes,
        "consecutive_failures": consecutive_failures,
        "failure_alert_threshold": SCHEDULER_FAILURE_ALERT_THRESHOLD,
        "stale_after_minutes": 45, "recent_runs": recent_runs,
    }


def define_scheduler_incident_table(metadata):
    """Create an append-only operational incident history table."""
    return sqlalchemy.Table(
        "pharma_safety_scheduler_incidents", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("status", sqlalchemy.String(20), nullable=False),
        sqlalchemy.Column("severity", sqlalchemy.String(20), nullable=False),
        sqlalchemy.Column("reason", sqlalchemy.String(80), nullable=False),
        sqlalchemy.Column("consecutive_failures", sqlalchemy.Integer, nullable=False, default=0),
        sqlalchemy.Column("first_seen_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.Column("last_seen_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.Column("resolved_at", sqlalchemy.String(40), nullable=False, default=""),
        sqlalchemy.Column("notification_sent_at", sqlalchemy.String(40), nullable=False, default=""),
    )


def _scheduler_incident_fields(snapshot: dict[str, Any], now: datetime | None = None) -> dict[str, Any]:
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)
    status = snapshot.get("status", "unknown")
    return {
        "severity": "critical" if status == "critical" else "warning",
        "reason": str(snapshot.get("reason") or "scheduler_degraded")[:80],
        "consecutive_failures": int(snapshot.get("consecutive_failures") or 0),
        "last_seen_at": current.isoformat(),
    }


def define_alert_tables(metadata):
    watchlist = sqlalchemy.Table(
        "pharma_safety_watchlist", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, nullable=False, index=True),
        sqlalchemy.Column("drug_name", sqlalchemy.String(100), nullable=False),
        sqlalchemy.Column("normalized_name", sqlalchemy.String(100), nullable=False),
        sqlalchemy.Column("created_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.UniqueConstraint("user_id", "normalized_name", name="uq_pharma_watch_user_drug"),
    )
    runs = sqlalchemy.Table(
        "pharma_safety_refresh_runs", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, nullable=False, index=True),
        sqlalchemy.Column("status", sqlalchemy.String(20), nullable=False),
        sqlalchemy.Column("checked_drugs", sqlalchemy.Integer, nullable=False, default=0),
        sqlalchemy.Column("new_alerts", sqlalchemy.Integer, nullable=False, default=0),
        sqlalchemy.Column("source_errors", sqlalchemy.Text, nullable=False, default="[]"),
        sqlalchemy.Column("source_counts", sqlalchemy.Text, nullable=False, default="{}"),
        sqlalchemy.Column("started_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.Column("finished_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.Column("duration_ms", sqlalchemy.Integer, nullable=False, default=0),
    )
    alerts = sqlalchemy.Table(
        "pharma_safety_alerts", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, nullable=False, index=True),
        sqlalchemy.Column("watchlist_id", sqlalchemy.Integer, nullable=False, index=True),
        sqlalchemy.Column("drug_name", sqlalchemy.String(100), nullable=False),
        sqlalchemy.Column("event_key", sqlalchemy.String(64), nullable=False),
        sqlalchemy.Column("source", sqlalchemy.String(24), nullable=False),
        sqlalchemy.Column("category", sqlalchemy.String(80), nullable=False),
        sqlalchemy.Column("title", sqlalchemy.String(240), nullable=False),
        sqlalchemy.Column("summary", sqlalchemy.String(1600), nullable=False, default=""),
        sqlalchemy.Column("event_date", sqlalchemy.String(80), nullable=False, default=""),
        sqlalchemy.Column("source_url", sqlalchemy.String(1000), nullable=False),
        sqlalchemy.Column("retrieved_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.Column("is_read", sqlalchemy.Boolean, nullable=False, default=False),
        sqlalchemy.UniqueConstraint("user_id", "event_key", name="uq_pharma_alert_user_event"),
    )
    versions = sqlalchemy.Table(
        "pharma_safety_alert_versions", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, nullable=False, index=True),
        sqlalchemy.Column("watchlist_id", sqlalchemy.Integer, nullable=False, index=True),
        sqlalchemy.Column("event_key", sqlalchemy.String(64), nullable=False, index=True),
        sqlalchemy.Column("content_hash", sqlalchemy.String(64), nullable=False),
        sqlalchemy.Column("change_type", sqlalchemy.String(20), nullable=False),
        sqlalchemy.Column("source_timestamp", sqlalchemy.String(80), nullable=False, default=""),
        sqlalchemy.Column("observed_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.Column("snapshot", sqlalchemy.Text, nullable=False, default="{}"),
        sqlalchemy.UniqueConstraint("user_id", "event_key", "content_hash", name="uq_pharma_alert_version"),
    )
    versions_schedule = sqlalchemy.Table(
        "pharma_safety_schedule_preferences", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, nullable=False, unique=True, index=True),
        sqlalchemy.Column("enabled", sqlalchemy.Boolean, nullable=False, default=False),
        sqlalchemy.Column("interval_hours", sqlalchemy.Integer, nullable=False, default=24),
        sqlalchemy.Column("next_run_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.Column("last_run_at", sqlalchemy.String(40), nullable=False, default=""),
        sqlalchemy.Column("created_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.Column("updated_at", sqlalchemy.String(40), nullable=False),
    )
    scheduler_runs = sqlalchemy.Table(
        "pharma_safety_scheduler_runs", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("status", sqlalchemy.String(20), nullable=False),
        sqlalchemy.Column("users_due", sqlalchemy.Integer, nullable=False, default=0),
        sqlalchemy.Column("users_checked", sqlalchemy.Integer, nullable=False, default=0),
        sqlalchemy.Column("errors", sqlalchemy.Text, nullable=False, default="[]"),
        sqlalchemy.Column("started_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.Column("finished_at", sqlalchemy.String(40), nullable=False),
        sqlalchemy.Column("duration_ms", sqlalchemy.Integer, nullable=False, default=0),
    )
    return watchlist, alerts, runs, versions, versions_schedule, scheduler_runs


def _safe_url(value: str, provider: str) -> str:
    """Accept only HTTPS URLs on the relevant regulator's official domain."""
    fallback = DATASETS["dhpc"]["url"] if provider == "EMA" else "https://api.fda.gov/drug/event.json"
    try:
        parsed = urlsplit(value)
        host = (parsed.hostname or "").rstrip(".").lower()
        # Reject credentials, non-HTTPS schemes, explicit nonstandard ports,
        # protocol-relative URLs, and empty paths.
        if (
            parsed.scheme != "https"
            or not host
            or parsed.username is not None
            or parsed.password is not None
            or parsed.port not in (None, 443)
            or not parsed.path.startswith("/")
        ):
            return fallback
        if provider == "EMA":
            allowed = host == "ema.europa.eu" or host.endswith(".ema.europa.eu")
        elif provider == "FDA":
            allowed = host == "fda.gov" or host.endswith(".fda.gov")
        else:
            return fallback
        return value if allowed else fallback
    except (TypeError, ValueError):
        return fallback


def _event_key(provider: str, identity: str) -> str:
    return hashlib.sha256(f"{provider}:{identity}".encode("utf-8")).hexdigest()


def _canonical_identity_text(value: Any) -> str:
    """Normalize source text for stable fallback identity, not clinical interpretation."""
    return re.sub(r"[^a-z0-9]+", " ", str(value or "").casefold()).strip()


def _stable_event_identity(provider: str, item: dict) -> str:
    """Prefer regulator identifiers; use conservative deterministic fallbacks."""
    if provider == "FDA":
        return str(item.get("identity") or "").strip()
    dataset = _canonical_identity_text(item.get("dataset") or item.get("category"))
    procedure = _canonical_identity_text(item.get("procedure_number"))
    if procedure:
        return f"EMA:{dataset}:procedure:{procedure}"
    name = _canonical_identity_text(item.get("name") or item.get("title"))
    substance = _canonical_identity_text(item.get("active_substance"))
    # Prefer first-publication date because mutable last-updated dates can change.
    event_date = _canonical_identity_text(item.get("published_date") or item.get("event_date"))
    if name or substance:
        return f"EMA:{dataset}:record:{name}:{substance}:{event_date}"
    return f"EMA:{dataset}:url:{_canonical_identity_text(item.get('source_url'))}"


def _event_content_hash(item: dict) -> str:
    """Hash meaningful source-visible fields to detect revisions to a stable event."""
    content = {
        "category": _canonical_identity_text(item.get("category")),
        "title": _canonical_identity_text(item.get("title")),
        "summary": _canonical_identity_text(item.get("summary")),
        "event_date": _canonical_identity_text(item.get("event_date")),
        "source_url": str(item.get("source_url") or "").strip(),
    }
    # FDA exposes a record-level last-updated timestamp. EMA's dataset timestamp
    # is dataset-wide and must not make every unchanged row look newly revised.
    if item.get("provider") == "FDA":
        content["source_record_updated_at"] = _canonical_identity_text(item.get("source_timestamp"))
    encoded = json.dumps(content, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def _fetch_fda_events(term: str, limit: int = 8) -> list[dict]:
    clean = re.sub(r"[^A-Za-z0-9 .-]", " ", term)
    clean = re.sub(r"\s+", " ", clean).strip()
    query = (f'(patient.drug.openfda.generic_name:"{clean}" OR '
             f'patient.drug.openfda.substance_name:"{clean}" OR '
             f'patient.drug.medicinalproduct:"{clean}")')
    try:
        response = requests.get(
            "https://api.fda.gov/drug/event.json",
            params={"search": query, "limit": limit, "sort": "receivedate:desc"},
            headers={"Accept": "application/json", "User-Agent": "PrimerAI safety watchlist"},
            timeout=(5, 18),
        )
        if response.status_code == 404:
            return []
        response.raise_for_status()
        payload = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise RuntimeError("FDA FAERS source unavailable") from exc
    items = []
    for row in payload.get("results") or []:
        report_id = str(row.get("safetyreportid") or "").strip()
        if not report_id:
            continue
        patient = row.get("patient") or {}
        reactions = []
        for reaction in patient.get("reaction") or []:
            name = str(reaction.get("reactionmeddrapt") or "").strip()
            if name and name not in reactions:
                reactions.append(name[:120])
        items.append({
            "identity": report_id,
            "title": f"FAERS report {report_id}",
            "summary": "Reported reactions: " + (", ".join(reactions[:6]) if reactions else "Not specified in returned record"),
            "event_date": str(row.get("receivedate") or ""),
            "source_timestamp": str(row.get("lastupdatedate") or row.get("receiptdate") or ""),
            "source_url": "https://www.fda.gov/drugs/questions-and-answers-fdas-adverse-event-reporting-system-faers",
            "category": "Post-marketing spontaneous report",
        })
    return items


def _load_ema(kind: str) -> dict:
    now = datetime.now(timezone.utc)
    cached = _ema_cache.get(kind)
    if cached and now - cached[0] < EMA_TTL:
        return cached[1]
    dataset = fetch_ema_dataset(kind)
    _ema_cache[kind] = (now, dataset)
    return dataset


def register_safety_alert_routes(router: APIRouter, *, database, metadata, engine, get_current_user, egress=None, scheduler_router: APIRouter | None = None):
    watchlist, alerts, runs, versions, schedules, scheduler_runs = define_alert_tables(metadata)
    scheduler_incidents = define_scheduler_incident_table(metadata)
    # Additive tables preserve existing user alerts and audit history.
    metadata.create_all(bind=engine, tables=[
        watchlist, alerts, runs, versions, schedules, scheduler_runs, scheduler_incidents
    ])
    scheduler_lock = asyncio.Lock()
    scheduler_target = scheduler_router or router

    async def external_call(fn, provider, operation, *args):
        if egress is not None:
            return await egress.run_external(fn, provider, operation, args)
        return await asyncio.to_thread(fn, *args)

    @router.get("/alerts/watchlist")
    async def list_watchlist(user=Depends(get_current_user)):
        rows = await database.fetch_all(
            watchlist.select().where(watchlist.c.user_id == user["id"]).order_by(watchlist.c.created_at.desc())
        )
        return {"items": [dict(row._mapping) for row in rows]}

    @router.post("/alerts/watchlist")
    async def add_watch_drug(body: WatchDrug, user=Depends(get_current_user)):
        name = re.sub(r"\s+", " ", body.drug_name).strip()
        normalized = name.casefold()
        existing = await database.fetch_one(
            watchlist.select().where((watchlist.c.user_id == user["id"]) &
                                     (watchlist.c.normalized_name == normalized))
        )
        if existing:
            return {"item": dict(existing._mapping), "already_exists": True}
        count = await database.fetch_val(
            sqlalchemy.select(sqlalchemy.func.count()).select_from(watchlist).where(
                watchlist.c.user_id == user["id"]
            )
        )
        if int(count or 0) >= 10:
            raise HTTPException(409, "Watchlist limit is 10 medicines")
        try:
            row_id = await database.execute(watchlist.insert().values(
                user_id=user["id"], drug_name=name, normalized_name=normalized,
                created_at=datetime.now(timezone.utc).isoformat(),
            ))
        except sqlalchemy.exc.IntegrityError:
            existing = await database.fetch_one(
                watchlist.select().where((watchlist.c.user_id == user["id"]) &
                                         (watchlist.c.normalized_name == normalized))
            )
            if not existing:
                raise HTTPException(409, "Watchlist item could not be created")
            return {"item": dict(existing._mapping), "already_exists": True}
        row = await database.fetch_one(watchlist.select().where(watchlist.c.id == row_id))
        return {"item": dict(row._mapping), "already_exists": False}

    @router.delete("/alerts/watchlist/{item_id}")
    async def remove_watch_drug(item_id: int, user=Depends(get_current_user)):
        row = await database.fetch_one(watchlist.select().where(
            (watchlist.c.id == item_id) & (watchlist.c.user_id == user["id"])
        ))
        if not row:
            raise HTTPException(404, "Watchlist item not found")
        async with database.transaction():
            await database.execute(alerts.delete().where(
                (alerts.c.watchlist_id == item_id) & (alerts.c.user_id == user["id"])
            ))
            await database.execute(watchlist.delete().where(
                (watchlist.c.id == item_id) & (watchlist.c.user_id == user["id"])
            ))
            remaining = await database.fetch_val(sqlalchemy.select(sqlalchemy.func.count()).select_from(watchlist).where(
                watchlist.c.user_id == user["id"]
            ))
            if not int(remaining or 0):
                await database.execute(schedules.update().where(schedules.c.user_id == user["id"]).values(
                    enabled=False, updated_at=datetime.now(timezone.utc).isoformat()
                ))
        return {"deleted": True}

    @router.get("/alerts/inbox")
    async def list_alerts(unread_only: bool = Query(False), limit: int = Query(100, ge=1, le=200),
                          user=Depends(get_current_user)):
        query = alerts.select().where(alerts.c.user_id == user["id"])
        if unread_only:
            query = query.where(alerts.c.is_read.is_(False))
        rows = await database.fetch_all(query.order_by(alerts.c.retrieved_at.desc()).limit(limit))
        unread = await database.fetch_val(sqlalchemy.select(sqlalchemy.func.count()).select_from(alerts).where(
            (alerts.c.user_id == user["id"]) & alerts.c.is_read.is_(False)
        ))
        return {"items": [dict(row._mapping) for row in rows], "unread_count": int(unread or 0)}

    @router.get("/alerts/inbox/{alert_id}/versions")
    async def list_alert_versions(
        alert_id: int, limit: int = Query(50, ge=1, le=100),
        user=Depends(get_current_user),
    ):
        alert = await database.fetch_one(alerts.select().where(
            (alerts.c.id == alert_id) & (alerts.c.user_id == user["id"])
        ))
        if not alert:
            raise HTTPException(404, "Alert not found")
        rows = await database.fetch_all(versions.select().where(
            (versions.c.user_id == user["id"]) &
            (versions.c.event_key == alert["event_key"])
        ).order_by(versions.c.observed_at.desc()).limit(limit))
        items = []
        for row in rows:
            item = dict(row._mapping)
            try:
                item["snapshot"] = json.loads(item["snapshot"] or "{}")
            except (TypeError, ValueError):
                item["snapshot"] = {}
            items.append(item)
        return {"items": items}

    @router.post("/alerts/inbox/{alert_id}/read")
    async def mark_alert_read(alert_id: int, user=Depends(get_current_user)):
        result = await database.execute(alerts.update().where(
            (alerts.c.id == alert_id) & (alerts.c.user_id == user["id"])
        ).values(is_read=True))
        if not result:
            raise HTTPException(404, "Alert not found")
        return {"updated": True}

    @router.post("/alerts/inbox/read-all")
    async def mark_all_alerts_read(user=Depends(get_current_user)):
        await database.execute(alerts.update().where(
            (alerts.c.user_id == user["id"]) & alerts.c.is_read.is_(False)
        ).values(is_read=True))
        return {"updated": True}

    @router.get("/alerts/history")
    async def list_refresh_history(limit: int = Query(20, ge=1, le=100), user=Depends(get_current_user)):
        rows = await database.fetch_all(
            runs.select().where(runs.c.user_id == user["id"])
            .order_by(runs.c.started_at.desc()).limit(limit)
        )
        items = []
        for row in rows:
            item = dict(row._mapping)
            try:
                item["source_errors"] = json.loads(item["source_errors"] or "[]")
                item["source_counts"] = json.loads(item["source_counts"] or "{}")
            except (TypeError, ValueError):
                item["source_errors"], item["source_counts"] = [], {}
            items.append(item)
        return {"items": items}

    @router.get("/alerts/schedule")
    async def get_schedule_preference(user=Depends(get_current_user)):
        row = await database.fetch_one(schedules.select().where(schedules.c.user_id == user["id"]))
        if not row:
            return {"enabled": False, "interval_hours": 24, "next_run_at": None, "last_run_at": None, "scheduler_available": bool(os.getenv("PHARMA_SCHEDULER_SECRET"))}
        item = dict(row._mapping)
        return {**{key: item[key] for key in ("enabled", "interval_hours", "next_run_at", "last_run_at")}, "scheduler_available": bool(os.getenv("PHARMA_SCHEDULER_SECRET"))}

    @router.put("/alerts/schedule")
    async def update_schedule_preference(body: SchedulePreference, user=Depends(get_current_user)):
        if body.interval_hours not in (6, 12, 24):
            raise HTTPException(422, "interval_hours must be 6, 12, or 24")
        if body.enabled and not os.getenv("PHARMA_SCHEDULER_SECRET"):
            raise HTTPException(503, "Scheduled monitoring is not configured yet")
        if body.enabled:
            count = await database.fetch_val(sqlalchemy.select(sqlalchemy.func.count()).select_from(watchlist).where(
                watchlist.c.user_id == user["id"]
            ))
            if not int(count or 0):
                raise HTTPException(400, "Add at least one medicine before enabling scheduled monitoring")
        now_dt = datetime.now(timezone.utc)
        now = now_dt.isoformat()
        next_run = (now_dt + timedelta(hours=body.interval_hours)).isoformat() if body.enabled else now
        existing = await database.fetch_one(schedules.select().where(schedules.c.user_id == user["id"]))
        values = {
            "enabled": body.enabled, "interval_hours": body.interval_hours,
            "next_run_at": next_run, "updated_at": now,
        }
        if existing:
            await database.execute(schedules.update().where(schedules.c.user_id == user["id"]).values(**values))
        else:
            await database.execute(schedules.insert().values(
                user_id=user["id"], **values, last_run_at="", created_at=now,
            ))
        return {"enabled": body.enabled, "interval_hours": body.interval_hours,
                "next_run_at": next_run if body.enabled else None, "last_run_at": "",
                "scheduler_available": bool(os.getenv("PHARMA_SCHEDULER_SECRET"))}
    
    @router.post("/alerts/refresh")
    async def refresh_alerts(user=Depends(get_current_user)):
        tracked = await database.fetch_all(watchlist.select().where(
            watchlist.c.user_id == user["id"]
        ).order_by(watchlist.c.id.asc()).limit(10))
        if not tracked:
            raise HTTPException(400, "Add at least one medicine to the watchlist first")
        inserted = 0
        updated_events = 0
        source_errors = []
        source_counts = {"EMA": 0, "FDA": 0, "updated_events": 0}
        started_dt = datetime.now(timezone.utc)
        now = started_dt.isoformat()
        run_id = await database.execute(runs.insert().values(
            user_id=user["id"], status="running", checked_drugs=len(tracked),
            new_alerts=0, source_errors="[]", source_counts="{}",
            started_at=now, finished_at=now, duration_ms=0,
        ))

        try:
            # Load each bounded EMA dataset once per refresh, in parallel. The
            # process cache then amortizes downloads across subsequent refreshes.
            ema_results = await asyncio.gather(
                *(external_call(_load_ema, "EMA", "safety_alert_refresh", kind) for kind in EMA_KINDS),
                return_exceptions=True,
            )
            ema_datasets = {}
            for kind, result in zip(EMA_KINDS, ema_results):
                if isinstance(result, Exception):
                    source_errors.append({"source": f"EMA:{kind}"})
                else:
                    ema_datasets[kind] = result
    
            # Keep upstream concurrency bounded even when a user follows many drugs.
            semaphore = asyncio.Semaphore(3)
            async def load_fda(drug_name):
                async with semaphore:
                    try:
                        return await external_call(_fetch_fda_events, "FDA FAERS", "safety_alert_refresh", drug_name)
                    except Exception:
                        return None
    
            fda_results = await asyncio.gather(
                *(load_fda(dict(row._mapping)["drug_name"]) for row in tracked)
            )
    
            for drug, fda_items in zip(tracked, fda_results):
                drug_row = dict(drug._mapping)
                candidates = []
                for kind, dataset in ema_datasets.items():
                    try:
                        for record in search_ema_records(dataset, drug_row["drug_name"], 8):
                            candidates.append({
                                "provider": "EMA", "dataset": kind,
                                "procedure_number": record.get("procedure_number") or "",
                                "name": record.get("name") or "EMA regulatory event",
                                "active_substance": record.get("active_substance") or "",
                                "published_date": record.get("published_date") or "",
                                "category": record.get("dataset_label") or kind,
                                "title": record.get("name") or "EMA regulatory event",
                                "summary": " · ".join(filter(None, [
                                    record.get("active_substance", ""), record.get("status", ""),
                                    record.get("procedure_number", ""),
                                    json.dumps(record.get("details") or {}, ensure_ascii=False, sort_keys=True),
                                ]))[:1500],
                                "event_date": record.get("event_date") or record.get("published_date") or "",
                                "source_timestamp": record.get("source_timestamp") or "",
                                "source_url": _safe_url(record.get("source_url") or "", "EMA"),
                            })
                            source_counts["EMA"] += 1
                    except Exception:
                        source_errors.append({"drug": drug_row["drug_name"], "source": f"EMA:{kind}"})
                if fda_items is None:
                    source_errors.append({"drug": drug_row["drug_name"], "source": "FDA FAERS"})
                else:
                    for item in fda_items:
                        candidates.append({"provider": "FDA", **item})
                        source_counts["FDA"] += 1
    
                for item in candidates:
                    identity = _stable_event_identity(item["provider"], item)
                    if not identity:
                        # Never collapse unrelated records onto an empty identifier.
                        continue
                    key = _event_key(item["provider"], str(drug_row["id"]) + ":" + identity)
                    safe_item = {
                        **item,
                        "provider": item["provider"],
                        "source_url": _safe_url(item.get("source_url") or "", item["provider"]),
                        "title": str(item.get("title") or "Regulatory safety record")[:240],
                        "summary": str(item.get("summary") or "")[:1600],
                        "category": str(item.get("category") or item["provider"])[:80],
                        "event_date": str(item.get("event_date") or "")[:80],
                    }
                    content_hash = _event_content_hash(safe_item)
                    alert_values = {
                        "user_id": user["id"], "watchlist_id": drug_row["id"],
                        "drug_name": drug_row["drug_name"], "event_key": key,
                        "source": item["provider"], "category": safe_item["category"],
                        "title": safe_item["title"], "summary": safe_item["summary"],
                        "event_date": safe_item["event_date"], "source_url": safe_item["source_url"],
                        "retrieved_at": now,
                    }
                    snapshot = json.dumps({
                        "source": item["provider"], "category": safe_item["category"],
                        "title": safe_item["title"], "summary": safe_item["summary"],
                        "event_date": safe_item["event_date"], "source_url": safe_item["source_url"],
                    }, ensure_ascii=False, sort_keys=True)
                    try:
                        await database.execute(alerts.insert().values(**alert_values, is_read=False))
                        inserted += 1
                        await database.execute(versions.insert().values(
                            user_id=user["id"], watchlist_id=drug_row["id"], event_key=key,
                            content_hash=content_hash, change_type="new",
                            source_timestamp=str(item.get("source_timestamp") or "")[:80],
                            observed_at=now, snapshot=snapshot,
                        ))
                    except sqlalchemy.exc.IntegrityError:
                        # Existing event: record a version only when source-visible content changed.
                        existing = await database.fetch_one(alerts.select().where(
                            (alerts.c.user_id == user["id"]) & (alerts.c.event_key == key)
                        ))
                        if not existing:
                            continue
                        known_version = await database.fetch_one(versions.select().where(
                            (versions.c.user_id == user["id"]) &
                            (versions.c.event_key == key) &
                            (versions.c.content_hash == content_hash)
                        ))
                        if known_version:
                            continue
                        prior_version = await database.fetch_one(versions.select().where(
                            (versions.c.user_id == user["id"]) & (versions.c.event_key == key)
                        ).limit(1))
                        # Legacy alerts predate version history. Seed a baseline rather than
                        # falsely claiming that their first observed snapshot is a revision.
                        change_type = "updated" if prior_version else "baseline"
                        if change_type == "updated":
                            updated_events += 1
                            source_counts["updated_events"] = updated_events
                        await database.execute(alerts.update().where(
                            (alerts.c.user_id == user["id"]) & (alerts.c.event_key == key)
                        ).values(
                            category=safe_item["category"], title=safe_item["title"],
                            summary=safe_item["summary"], event_date=safe_item["event_date"],
                            source_url=safe_item["source_url"], retrieved_at=now,
                        ))
                        try:
                            await database.execute(versions.insert().values(
                                user_id=user["id"], watchlist_id=drug_row["id"], event_key=key,
                                content_hash=content_hash, change_type=change_type,
                                source_timestamp=str(item.get("source_timestamp") or "")[:80],
                                observed_at=now, snapshot=snapshot,
                            ))
                        except sqlalchemy.exc.IntegrityError:
                            # A concurrent refresh already recorded this exact version.
                            pass
            finished_dt = datetime.now(timezone.utc)
            finished_at = finished_dt.isoformat()
            status = "partial" if source_errors else "completed"
            duration_ms = max(0, int((finished_dt - started_dt).total_seconds() * 1000))
            await database.execute(runs.update().where(
                (runs.c.id == run_id) & (runs.c.user_id == user["id"])
            ).values(
                status=status, new_alerts=inserted,
                source_errors=json.dumps(source_errors[:30], ensure_ascii=False),
                source_counts=json.dumps(source_counts),
                finished_at=finished_at, duration_ms=duration_ms,
            ))
            return {"run_id": run_id, "status": status, "new_alerts": inserted,
                    "updated_events": updated_events, "checked_drugs": len(tracked),
                    "source_errors": source_errors[:30], "source_counts": source_counts,
                    "retrieved_at": finished_at, "duration_ms": duration_ms,
                    "note": "A lack of returned reports is not evidence of safety. FAERS reports do not establish causality, incidence or comparative risk."}
    
        except Exception:
            # Never leave an audit entry stuck in "running" after an unexpected
            # processing or persistence failure. Keep the public error generic.
            failed_dt = datetime.now(timezone.utc)
            failed_at = failed_dt.isoformat()
            failed_duration_ms = max(0, int((failed_dt - started_dt).total_seconds() * 1000))
            await database.execute(runs.update().where(
                (runs.c.id == run_id) & (runs.c.user_id == user["id"])
            ).values(
                status="failed",
                source_errors=json.dumps([{"source": "refresh", "error": "Unexpected refresh failure"}], ensure_ascii=False),
                source_counts=json.dumps(source_counts),
                finished_at=failed_at,
                duration_ms=failed_duration_ms,
            ))
            log.exception("Safety alert refresh failed for user_id=%s run_id=%s", user["id"], run_id)
            raise HTTPException(
                status_code=502,
                detail="Safety-source refresh failed; the attempt was recorded in audit history",
            ) from None

    async def record_scheduler_incident(snapshot: dict[str, Any]):
        now = datetime.now(timezone.utc).isoformat()
        active = await database.fetch_one(
            scheduler_incidents.select().where(
                scheduler_incidents.c.status == "open"
            ).order_by(scheduler_incidents.c.first_seen_at.desc()).limit(1)
        )
        status = snapshot.get("status", "unknown")
        if status == "healthy":
            if active:
                await database.execute(scheduler_incidents.update().where(
                    scheduler_incidents.c.id == active["id"]
                ).values(status="resolved", resolved_at=now, last_seen_at=now))
            return None
        if status not in ("degraded", "critical"):
            return active["id"] if active else None
        values = _scheduler_incident_fields(snapshot)
        if active:
            await database.execute(scheduler_incidents.update().where(
                scheduler_incidents.c.id == active["id"]
            ).values(**values))
            return active["id"]
        return await database.execute(scheduler_incidents.insert().values(
            status="open", first_seen_at=now, resolved_at="", notification_sent_at="", **values
        ))

    @router.get("/alerts/admin/scheduler-incidents")
    async def get_scheduler_incidents(user=Depends(get_current_user), limit: int = Query(default=30, ge=1, le=100)):
        allowed_admins = {
            email.strip().casefold()
            for email in os.getenv("ADMIN_EMAILS", "").split(",") if email.strip()
        }
        user_email = str(user.get("email") or "").strip().casefold()
        if not allowed_admins or user_email not in allowed_admins:
            raise HTTPException(404, "Not found")
        rows = await database.fetch_all(
            scheduler_incidents.select().order_by(
                scheduler_incidents.c.first_seen_at.desc()
            ).limit(limit)
        )
        return {"incidents": [{
            "id": row["id"], "status": row["status"], "severity": row["severity"],
            "reason": row["reason"], "consecutive_failures": row["consecutive_failures"],
            "first_seen_at": row["first_seen_at"], "last_seen_at": row["last_seen_at"],
            "resolved_at": row["resolved_at"],
            "notification_sent_at": row["notification_sent_at"] or None,
        } for row in rows]}

    @router.get("/alerts/admin/scheduler-health")
    async def get_scheduler_health(user=Depends(get_current_user)):
        allowed_admins = {
            email.strip().casefold()
            for email in os.getenv("ADMIN_EMAILS", "").split(",") if email.strip()
        }
        user_email = str(user.get("email") or "").strip().casefold()
        if not allowed_admins or user_email not in allowed_admins:
            raise HTTPException(404, "Not found")
        rows = await database.fetch_all(
            scheduler_runs.select().order_by(scheduler_runs.c.started_at.desc()).limit(50)
        )
        return {
            **_scheduler_health_snapshot(rows),
            "scheduler_configured": bool(os.getenv("PHARMA_SCHEDULER_SECRET")),
            "checked_at": datetime.now(timezone.utc).isoformat(),
        }

    @scheduler_target.post("/alerts/internal/scheduler/run")
    async def run_scheduled_monitoring(
        scheduler_token: str | None = Header(default=None, alias="X-Pharma-Scheduler-Token"),
    ):
        configured_token = os.getenv("PHARMA_SCHEDULER_SECRET", "")
        if not configured_token:
            raise HTTPException(503, "Scheduled monitoring is not configured")
        if not scheduler_token or not hmac.compare_digest(scheduler_token, configured_token):
            raise HTTPException(401, "Invalid scheduler credentials")
        if scheduler_lock.locked():
            raise HTTPException(409, "A scheduled monitoring cycle is already running")
        async with scheduler_lock:
            previous_rows = await database.fetch_all(
                scheduler_runs.select().order_by(scheduler_runs.c.started_at.desc()).limit(50)
            )
            previous_health = _scheduler_health_snapshot(previous_rows)
            started_dt = datetime.now(timezone.utc)
            started_at = started_dt.isoformat()
            scheduler_run_id = await database.execute(scheduler_runs.insert().values(
                status="running", users_due=0, users_checked=0, errors="[]",
                started_at=started_at, finished_at=started_at, duration_ms=0,
            ))
            errors = []
            checked = 0
            try:
                now = datetime.now(timezone.utc).isoformat()
                due = await database.fetch_all(schedules.select().where(
                    (schedules.c.enabled.is_(True)) & (schedules.c.next_run_at <= now)
                ).order_by(schedules.c.next_run_at.asc()).limit(50))
                for row in due:
                    item = dict(row._mapping)
                    user_id = item["user_id"]
                    interval = int(item["interval_hours"])
                    claimed_at = datetime.now(timezone.utc)
                    next_run = (claimed_at + timedelta(hours=interval)).isoformat()
                    claim = await database.fetch_one(schedules.update().where(
                        (schedules.c.id == item["id"]) &
                        (schedules.c.enabled.is_(True)) &
                        (schedules.c.next_run_at == item["next_run_at"])
                    ).values(next_run_at=next_run, last_run_at=claimed_at.isoformat(), updated_at=claimed_at.isoformat())
                      .returning(schedules.c.id))
                    if claim is None:
                        continue
                    try:
                        await refresh_alerts(user={"id": user_id})
                        checked += 1
                    except HTTPException as exc:
                        await database.execute(schedules.update().where(
                            (schedules.c.id == item["id"]) & schedules.c.enabled.is_(True)
                        ).values(next_run_at=_scheduler_retry_at(), updated_at=datetime.now(timezone.utc).isoformat()))
                        errors.append({"user_id": user_id, "status_code": exc.status_code})
                    except Exception:
                        await database.execute(schedules.update().where(
                            (schedules.c.id == item["id"]) & schedules.c.enabled.is_(True)
                        ).values(next_run_at=_scheduler_retry_at(), updated_at=datetime.now(timezone.utc).isoformat()))
                        log.exception("Scheduled safety refresh failed for user_id=%s", user_id)
                        errors.append({"user_id": user_id, "error": "refresh_failed"})
                finished_dt = datetime.now(timezone.utc)
                status = "partial" if errors else "completed"
                await database.execute(scheduler_runs.update().where(
                    scheduler_runs.c.id == scheduler_run_id
                ).values(
                    status=status, users_due=len(due), users_checked=checked,
                    errors=json.dumps(errors[:50]), finished_at=finished_dt.isoformat(),
                    duration_ms=max(0, int((finished_dt - started_dt).total_seconds() * 1000)),
                ))
                latest_rows = await database.fetch_all(
                    scheduler_runs.select().order_by(scheduler_runs.c.started_at.desc()).limit(50)
                )
                current_health = _scheduler_health_snapshot(latest_rows)
                incident_id = await record_scheduler_incident(current_health)
                if current_health.get("status") == "critical" and incident_id is not None:
                    incident = await database.fetch_one(scheduler_incidents.select().where(
                        scheduler_incidents.c.id == incident_id
                    ))
                    if incident and not incident["notification_sent_at"]:
                        delivered = await _send_scheduler_admin_alert(current_health)
                        if delivered:
                            await database.execute(scheduler_incidents.update().where(
                                scheduler_incidents.c.id == incident_id
                            ).values(notification_sent_at=datetime.now(timezone.utc).isoformat()))
                return {"run_id": scheduler_run_id, "status": status,
                        "users_checked": checked, "errors": errors[:50],
                        "finished_at": finished_dt.isoformat()}
            except Exception:
                finished_dt = datetime.now(timezone.utc)
                await database.execute(scheduler_runs.update().where(
                    scheduler_runs.c.id == scheduler_run_id
                ).values(
                    status="failed", users_due=0, users_checked=checked,
                    errors=json.dumps([{"error": "scheduler_cycle_failed"}]),
                    finished_at=finished_dt.isoformat(),
                    duration_ms=max(0, int((finished_dt - started_dt).total_seconds() * 1000)),
                ))
                log.exception("Scheduled pharmaceutical monitoring cycle failed")
                incident_rows = await database.fetch_all(
                    scheduler_runs.select().order_by(scheduler_runs.c.started_at.desc()).limit(50)
                )
                failed_health = _scheduler_health_snapshot(incident_rows)
                incident_id = await record_scheduler_incident(failed_health)
                if failed_health.get("status") == "critical" and incident_id is not None:
                    incident = await database.fetch_one(scheduler_incidents.select().where(
                        scheduler_incidents.c.id == incident_id
                    ))
                    if incident and not incident["notification_sent_at"]:
                        delivered = await _send_scheduler_admin_alert(failed_health)
                        if delivered:
                            await database.execute(scheduler_incidents.update().where(
                                scheduler_incidents.c.id == incident_id
                            ).values(notification_sent_at=datetime.now(timezone.utc).isoformat()))
                raise HTTPException(502, "Scheduled monitoring cycle failed; the attempt was audited") from None


"""Per-user pharmaceutical safety watchlists and source-linked in-app alerts.

Refresh is user-triggered and bounded. Alerts are deduplicated by source record
identity; they are research signals, not causality or clinical recommendations.
"""
from __future__ import annotations

import asyncio
import hashlib
import json
import re
from urllib.parse import urlsplit
from datetime import datetime, timedelta, timezone
from typing import Any

import requests
import sqlalchemy
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from pharma_ema import DATASETS, fetch_ema_dataset, search_ema_records, EmaSourceUnavailable

log = __import__("logging").getLogger("primerai.pharma.alerts")

EMA_KINDS = ("dhpc", "psusa", "shortages", "post_authorisation", "referrals")
EMA_TTL = timedelta(hours=6)
_ema_cache: dict[str, tuple[datetime, dict[str, Any]]] = {}


class WatchDrug(BaseModel):
    drug_name: str = Field(min_length=2, max_length=100)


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
    return watchlist, alerts, runs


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


def register_safety_alert_routes(router: APIRouter, *, database, metadata, engine, get_current_user, egress=None):
    watchlist, alerts, runs = define_alert_tables(metadata)
    metadata.create_all(bind=engine, tables=[watchlist, alerts, runs])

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

    @router.post("/alerts/refresh")
    async def refresh_alerts(user=Depends(get_current_user)):
        tracked = await database.fetch_all(watchlist.select().where(
            watchlist.c.user_id == user["id"]
        ).order_by(watchlist.c.id.asc()).limit(10))
        if not tracked:
            raise HTTPException(400, "Add at least one medicine to the watchlist first")
        inserted = 0
        source_errors = []
        source_counts = {"EMA": 0, "FDA": 0}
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
                            identity = record.get("procedure_number") or record.get("source_url") or (
                                record.get("name", "") + record.get("event_date", "")
                            )
                            candidates.append({
                                "provider": "EMA", "identity": f"{kind}:{identity}",
                                "category": record.get("dataset_label") or kind,
                                "title": record.get("name") or "EMA regulatory event",
                                "summary": " · ".join(filter(None, [
                                    record.get("active_substance", ""), record.get("status", ""),
                                    record.get("procedure_number", ""),
                                ]))[:1500],
                                "event_date": record.get("event_date") or record.get("published_date") or "",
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
                    key = _event_key(item["provider"], str(drug_row["id"]) + ":" + item["identity"])
                    try:
                        await database.execute(alerts.insert().values(
                            user_id=user["id"], watchlist_id=drug_row["id"], drug_name=drug_row["drug_name"],
                            event_key=key,
                            source=item["provider"], category=item["category"], title=item["title"][:240],
                            summary=item["summary"][:1600], event_date=item["event_date"][:80],
                            source_url=_safe_url(item["source_url"], item["provider"]),
                            retrieved_at=now, is_read=False,
                        ))
                        inserted += 1
                    except sqlalchemy.exc.IntegrityError:
                        # A repeated or concurrent refresh cannot duplicate an event.
                        continue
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
            return {"run_id": run_id, "status": status, "new_alerts": inserted, "checked_drugs": len(tracked),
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

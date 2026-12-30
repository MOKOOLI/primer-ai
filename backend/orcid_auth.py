"""ORCID account linking for authenticated BioAIFlow users.

Uses ORCID's server-side OAuth authorization-code flow and the minimum
/authenticate scope. Only the verified ORCID iD and display name are stored.
"""
import asyncio
import hashlib
import logging
import secrets
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

import requests
import sqlalchemy
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse, RedirectResponse

log = logging.getLogger("primerai.orcid")


def define_orcid_tables(metadata):
    identities = sqlalchemy.Table(
        "orcid_identities", metadata,
        sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, unique=True, nullable=False, index=True),
        sqlalchemy.Column("orcid_id", sqlalchemy.String(19), unique=True, nullable=False, index=True),
        sqlalchemy.Column("orcid_name", sqlalchemy.String(160)),
        sqlalchemy.Column("linked_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    states = sqlalchemy.Table(
        "orcid_oauth_states", metadata,
        sqlalchemy.Column("state_hash", sqlalchemy.String(64), primary_key=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, nullable=False, index=True),
        sqlalchemy.Column("expires_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    return identities, states


def create_orcid_router(database, identities, states, get_current_user, frontend_url):
    router = APIRouter()
    base = __import__("os").getenv("ORCID_AUTH_BASE_URL", "https://orcid.org").rstrip("/")

    @router.get("/auth/orcid/start")
    async def start(request: Request, current_user: dict = Depends(get_current_user)):
        import os
        if not current_user.get("email_verified", True):
            raise HTTPException(403, "Verify your email before linking ORCID.")
        client_id = os.getenv("ORCID_CLIENT_ID", "").strip()
        redirect_uri = os.getenv("ORCID_REDIRECT_URI", "").strip()
        if not client_id or not redirect_uri:
            raise HTTPException(503, "ORCID linking is not configured.")
        raw_state = secrets.token_urlsafe(32)
        digest = hashlib.sha256(raw_state.encode()).hexdigest()
        now = datetime.now(timezone.utc)
        await database.execute(states.delete().where(states.c.expires_at <= now))
        await database.execute(states.insert().values(
            state_hash=digest, user_id=current_user["id"], expires_at=now + timedelta(minutes=10)
        ))
        query = urlencode({
            "client_id": client_id, "response_type": "code",
            "scope": "/authenticate", "redirect_uri": redirect_uri,
            "state": raw_state,
        })
        return JSONResponse({"authorization_url": f"{base}/oauth/authorize?{query}"}, headers={"Cache-Control": "no-store"})

    @router.get("/auth/orcid/callback")
    async def callback(request: Request):
        import os
        state = request.query_params.get("state", "")
        code = request.query_params.get("code", "")
        def result(status):
            target = f"{frontend_url}/fa/login?orcid={status}"
            return RedirectResponse(target, status_code=303, headers={
                "Cache-Control": "no-store", "Referrer-Policy": "no-referrer"
            })
        if not state or not code:
            return result("cancelled")
        digest = hashlib.sha256(state.encode()).hexdigest()
        now = datetime.now(timezone.utc)
        row = None
        login_row = None
        async with database.transaction():
            # DELETE ... RETURNING makes each OAuth state consumable only once,
            # including when two callbacks race.
            row = await database.fetch_one(states.delete().where(
                (states.c.state_hash == digest) & (states.c.expires_at > now)
            ).returning(*states.c))
            if not row and login_states is not None:
                login_row = await database.fetch_one(login_states.delete().where(
                    (login_states.c.state_hash == digest) & (login_states.c.expires_at > now)
                ).returning(*login_states.c))
        if not row and not login_row:
            return result("state_error")
        client_id = os.getenv("ORCID_CLIENT_ID", "").strip()
        client_secret = os.getenv("ORCID_CLIENT_SECRET", "").strip()
        redirect_uri = os.getenv("ORCID_REDIRECT_URI", "").strip()
        if not client_id or not client_secret or not redirect_uri:
            return result("not_configured")
        token_url = f"{base}/oauth/token"
        def exchange():
            response = requests.post(token_url, headers={"Accept": "application/json"},
                data={"client_id": client_id, "client_secret": client_secret,
                      "grant_type": "authorization_code", "code": code,
                      "redirect_uri": redirect_uri}, timeout=12)
            response.raise_for_status()
            return response.json()
        try:
            payload = await asyncio.to_thread(exchange)
            orcid = str(payload.get("orcid", "")).upper()
            if not __import__("re").fullmatch(r"\d{4}-\d{4}-\d{4}-\d{3}[\dX]", orcid):
                return result("invalid_identity")
            owner = await database.fetch_one(sqlalchemy.select(identities).where(
                identities.c.orcid_id == orcid
            ))
            if login_row:
                if not owner:
                    return result("not_linked")
                if users_table is None or login_grants is None:
                    return result("not_available")
                user = await database.fetch_one(users_table.select().where(users_table.c.id == owner["user_id"]))
                if not user or not user["email"] or not user["email_verified"]:
                    return result("account_unavailable")
                raw_code = secrets.token_urlsafe(32)
                await database.execute(login_grants.insert().values(
                    code_hash=hashlib.sha256(raw_code.encode()).hexdigest(),
                    user_id=user["id"], expires_at=now + timedelta(seconds=60),
                ))
                target = f"{frontend_url}/{'en' if login_row['lang'] == 'en' else 'fa'}/login?orcid_login={raw_code}"
                return RedirectResponse(target, status_code=303, headers={
                    "Cache-Control": "no-store", "Referrer-Policy": "no-referrer"
                })
            if owner and owner["user_id"] != row["user_id"]:
                return result("already_linked")
            current = await database.fetch_one(sqlalchemy.select(identities).where(
                identities.c.user_id == row["user_id"]
            ))
            if current and current["orcid_id"] != orcid:
                return result("account_has_other_orcid")
            if not current:
                await database.execute(identities.insert().values(
                    user_id=row["user_id"], orcid_id=orcid,
                    orcid_name=str(payload.get("name", ""))[:160] or None,
                    linked_at=now,
                ))
            else:
                await database.execute(identities.update().where(
                    identities.c.user_id == row["user_id"]
                ).values(orcid_name=str(payload.get("name", ""))[:160] or None, linked_at=now))
            return result("linked")
        except Exception as exc:
            log.warning("ORCID OAuth callback failed: %s", type(exc).__name__)
            return result("unavailable")

    return router

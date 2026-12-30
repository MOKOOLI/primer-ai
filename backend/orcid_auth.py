"""ORCID account linking and sign-in for BioAIFlow.

ORCID tokens are exchanged server-side and never persisted. Standalone sign-in
is available only for ORCID identities previously linked to verified accounts.
"""
import asyncio
import hashlib
import logging
import re
import secrets
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

import requests
import sqlalchemy
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse, RedirectResponse

log = logging.getLogger("primerai.orcid")
ORCID_RE = re.compile(r"^\\d{4}-\\d{4}-\\d{4}-\\d{3}[\\dX]$")


def _digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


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
    login_states = sqlalchemy.Table(
        "orcid_login_states", metadata,
        sqlalchemy.Column("state_hash", sqlalchemy.String(64), primary_key=True),
        sqlalchemy.Column("lang", sqlalchemy.String(2), nullable=False, server_default="fa"),
        sqlalchemy.Column("expires_at", sqlalchemy.DateTime(timezone=True), nullable=False),
    )
    login_grants = sqlalchemy.Table(
        "orcid_login_grants", metadata,
        sqlalchemy.Column("code_hash", sqlalchemy.String(64), primary_key=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, nullable=False, index=True),
        sqlalchemy.Column("expires_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("used_at", sqlalchemy.DateTime(timezone=True)),
    )
    return identities, states, login_states, login_grants


def create_orcid_router(database, identities, states, get_current_user, frontend_url,
                        login_states=None, login_grants=None, users_table=None,
                        issue_auth_token=None, create_access_token=None):
    router = APIRouter()
    import os
    base = os.getenv("ORCID_AUTH_BASE_URL", "https://orcid.org").rstrip("/")

    def result(status: str, lang: str = "fa"):
        locale = "en" if lang == "en" else "fa"
        target = f"{frontend_url}/{locale}/login?orcid={status}"
        return RedirectResponse(target, status_code=303, headers={
            "Cache-Control": "no-store", "Referrer-Policy": "no-referrer"
        })

    def authorization_url(raw_state: str, client_id: str, redirect_uri: str):
        query = urlencode({
            "client_id": client_id, "response_type": "code",
            "scope": "/authenticate", "redirect_uri": redirect_uri,
            "state": raw_state,
        })
        return f"{base}/oauth/authorize?{query}"

    @router.get("/auth/orcid/start")
    async def start(request: Request, current_user: dict = Depends(get_current_user)):
        if not current_user.get("email_verified", True):
            raise HTTPException(403, "Verify your email before linking ORCID.")
        client_id = os.getenv("ORCID_CLIENT_ID", "").strip()
        redirect_uri = os.getenv("ORCID_REDIRECT_URI", "").strip()
        if not client_id or not redirect_uri:
            raise HTTPException(503, "ORCID linking is not configured.")
        raw_state = secrets.token_urlsafe(32)
        now = datetime.now(timezone.utc)
        await database.execute(states.delete().where(states.c.expires_at <= now))
        await database.execute(states.insert().values(
            state_hash=_digest(raw_state), user_id=current_user["id"],
            expires_at=now + timedelta(minutes=10),
        ))
        return JSONResponse({"authorization_url": authorization_url(raw_state, client_id, redirect_uri)},
                            headers={"Cache-Control": "no-store"})

    @router.get("/auth/orcid/login")
    async def login_start(request: Request):
        if login_states is None:
            raise HTTPException(503, "ORCID sign-in is not available.")
        client_id = os.getenv("ORCID_CLIENT_ID", "").strip()
        redirect_uri = os.getenv("ORCID_REDIRECT_URI", "").strip()
        if not client_id or not redirect_uri:
            raise HTTPException(503, "ORCID sign-in is not configured.")
        raw_state = secrets.token_urlsafe(32)
        lang = request.query_params.get("lang", "fa")
        lang = lang if lang in ("fa", "en") else "fa"
        now = datetime.now(timezone.utc)
        await database.execute(login_states.delete().where(login_states.c.expires_at <= now))
        await database.execute(login_states.insert().values(
            state_hash=_digest(raw_state), lang=lang,
            expires_at=now + timedelta(minutes=10),
        ))
        return RedirectResponse(authorization_url(raw_state, client_id, redirect_uri), status_code=302,
                                headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"})

    @router.post("/auth/orcid/exchange")
    async def exchange_login_code(request: Request):
        if login_grants is None or users_table is None or issue_auth_token is None or create_access_token is None:
            raise HTTPException(503, "ORCID sign-in is not available.")
        payload = await request.json()
        code = str(payload.get("code", "")).strip() if isinstance(payload, dict) else ""
        if not code or len(code) > 128:
            raise HTTPException(400, "Invalid ORCID sign-in code.")
        now = datetime.now(timezone.utc)
        claimed = await database.fetch_one(login_grants.update().where(
            (login_grants.c.code_hash == _digest(code)) &
            login_grants.c.used_at.is_(None) & (login_grants.c.expires_at > now)
        ).values(used_at=now).returning(*login_grants.c))
        if not claimed:
            raise HTTPException(401, "ORCID sign-in code is invalid or expired.")
        user = await database.fetch_one(users_table.select().where(users_table.c.id == claimed["user_id"]))
        if not user or not user["email"] or not user["email_verified"]:
            raise HTTPException(401, "This account cannot sign in with ORCID.")
        refresh = await issue_auth_token(user["id"], "refresh", timedelta(days=30))
        return {
            "access_token": create_access_token({"sub": user["email"]}),
            "refresh_token": refresh, "token_type": "bearer", "expires_in": 900,
        }

    @router.get("/auth/orcid/callback")
    async def callback(request: Request):
        state = request.query_params.get("state", "")
        code = request.query_params.get("code", "")
        provider_error = request.query_params.get("error")
        if not state:
            return result("state_error")
        digest = _digest(state)
        now = datetime.now(timezone.utc)
        row = None
        login_row = None
        async with database.transaction():
            # Atomic consume prevents replay when callbacks race.
            row = await database.fetch_one(states.delete().where(
                (states.c.state_hash == digest) & (states.c.expires_at > now)
            ).returning(*states.c))
            if not row and login_states is not None:
                login_row = await database.fetch_one(login_states.delete().where(
                    (login_states.c.state_hash == digest) & (login_states.c.expires_at > now)
                ).returning(*login_states.c))
        if not row and not login_row:
            return result("state_error")
        if provider_error or not code:
            return result("cancelled", login_row["lang"] if login_row else "fa")

        client_id = os.getenv("ORCID_CLIENT_ID", "").strip()
        client_secret = os.getenv("ORCID_CLIENT_SECRET", "").strip()
        redirect_uri = os.getenv("ORCID_REDIRECT_URI", "").strip()
        if not client_id or not client_secret or not redirect_uri:
            return result("not_configured", login_row["lang"] if login_row else "fa")

        def exchange():
            response = requests.post(
                f"{base}/oauth/token",
                headers={"Accept": "application/json"},
                data={
                    "client_id": client_id, "client_secret": client_secret,
                    "grant_type": "authorization_code", "code": code,
                    "redirect_uri": redirect_uri,
                },
                timeout=12,
            )
            response.raise_for_status()
            return response.json()

        try:
            payload = await asyncio.to_thread(exchange)
            orcid = str(payload.get("orcid", "")).upper()
            if not ORCID_RE.fullmatch(orcid):
                return result("invalid_identity", login_row["lang"] if login_row else "fa")
            owner = await database.fetch_one(sqlalchemy.select(identities).where(
                identities.c.orcid_id == orcid
            ))
            if login_row:
                if not owner:
                    return result("not_linked", login_row["lang"])
                if users_table is None or login_grants is None:
                    return result("not_available", login_row["lang"])
                user = await database.fetch_one(users_table.select().where(users_table.c.id == owner["user_id"]))
                if not user or not user["email"] or not user["email_verified"]:
                    return result("account_unavailable", login_row["lang"])
                raw_code = secrets.token_urlsafe(32)
                await database.execute(login_grants.insert().values(
                    code_hash=_digest(raw_code), user_id=user["id"],
                    expires_at=now + timedelta(seconds=60),
                ))
                locale = "en" if login_row["lang"] == "en" else "fa"
                target = f"{frontend_url}/{locale}/login?orcid_login={raw_code}"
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
            values = {
                "orcid_name": str(payload.get("name", ""))[:160] or None,
                "linked_at": now,
            }
            if not current:
                await database.execute(identities.insert().values(
                    user_id=row["user_id"], orcid_id=orcid, **values,
                ))
            else:
                await database.execute(identities.update().where(
                    identities.c.user_id == row["user_id"]
                ).values(**values))
            return result("linked")
        except Exception as exc:
            log.warning("ORCID OAuth callback failed: %s", type(exc).__name__)
            return result("unavailable", login_row["lang"] if login_row else "fa")

    return router

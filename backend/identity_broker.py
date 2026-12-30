"""First-party OAuth2 authorization-code broker for GCellTherapy SSO.

Only the registered PCELL web client is accepted. Authorization codes are
short-lived, hashed at rest, single-use, and bound to the exact redirect URI
and PKCE S256 challenge. ID tokens are audience-bound and short-lived.
"""
import base64
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import sqlalchemy
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from jose import jwt


def define_identity_broker_tables(metadata):
    return sqlalchemy.Table(
        "sso_authorization_codes", metadata,
        sqlalchemy.Column("code_hash", sqlalchemy.String(64), primary_key=True),
        sqlalchemy.Column("user_id", sqlalchemy.Integer, nullable=False, index=True),
        sqlalchemy.Column("client_id", sqlalchemy.String(100), nullable=False),
        sqlalchemy.Column("redirect_uri", sqlalchemy.String(500), nullable=False),
        sqlalchemy.Column("code_challenge", sqlalchemy.String(128), nullable=False),
        sqlalchemy.Column("nonce", sqlalchemy.String(128), nullable=False),
        sqlalchemy.Column("expires_at", sqlalchemy.DateTime(timezone=True), nullable=False),
        sqlalchemy.Column("used_at", sqlalchemy.DateTime(timezone=True)),
    )


def _digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def _pkce_challenge(verifier: str) -> str:
    digest = hashlib.sha256(verifier.encode("ascii")).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")


def _append_query(url: str, values: dict) -> str:
    parts = urlsplit(url)
    query = dict(parse_qsl(parts.query, keep_blank_values=True))
    query.update(values)
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment))


def create_identity_broker_router(database, codes, users_table, get_current_user, limiter=None):
    router = APIRouter()
    def rate_limit(limit):
        return limiter.limit(limit) if limiter is not None else (lambda fn: fn)

    def client_config():
        import os
        client_id = os.getenv("SSO_PCEL_CLIENT_ID", "").strip()
        client_secret = os.getenv("SSO_PCEL_CLIENT_SECRET", "").strip()
        redirect_uri = os.getenv("SSO_PCEL_REDIRECT_URI", "").strip()
        token_secret = os.getenv("SSO_TOKEN_SECRET", "")
        issuer = os.getenv("SSO_ISSUER_URL", "https://primer-ai.onrender.com").rstrip("/")
        if not all((client_id, client_secret, redirect_uri)) or len(token_secret) < 32:
            raise HTTPException(503, "Shared sign-in is not configured on this server.")
        return client_id, client_secret, redirect_uri, token_secret, issuer

    @router.post("/identity/authorize")
    @rate_limit("10/minute")
    async def authorize(request: Request, current_user: dict = Depends(get_current_user)):
        client_id, _, redirect_uri, _, _ = client_config()
        if not current_user.get("email") or not current_user.get("email_verified", False):
            raise HTTPException(403, "A verified BioAIFlow account is required.")
        payload = await request.json()
        if not isinstance(payload, dict):
            raise HTTPException(400, "Invalid authorization request.")
        requested_client = str(payload.get("client_id", ""))
        requested_redirect = str(payload.get("redirect_uri", ""))
        state = str(payload.get("state", ""))
        nonce = str(payload.get("nonce", ""))
        challenge = str(payload.get("code_challenge", ""))
        method = str(payload.get("code_challenge_method", ""))
        if requested_client != client_id or requested_redirect != redirect_uri:
            raise HTTPException(400, "Unregistered client or redirect URI.")
        if not (16 <= len(state) <= 256 and 16 <= len(nonce) <= 256):
            raise HTTPException(400, "Invalid state or nonce.")
        if method != "S256" or len(challenge) != 43:
            raise HTTPException(400, "PKCE S256 is required.")
        if not all(ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_" for ch in challenge):
            raise HTTPException(400, "Invalid PKCE challenge.")
        raw_code = secrets.token_urlsafe(32)
        now = datetime.now(timezone.utc)
        await database.execute(codes.delete().where(codes.c.expires_at <= now))
        await database.execute(codes.insert().values(
            code_hash=_digest(raw_code), user_id=current_user["id"],
            client_id=client_id, redirect_uri=redirect_uri,
            code_challenge=challenge, nonce=nonce,
            expires_at=now + timedelta(minutes=2),
        ))
        return JSONResponse({"redirect_url": _append_query(redirect_uri, {"code": raw_code, "state": state})},
                            headers={"Cache-Control": "no-store"})

    @router.post("/identity/token")
    @rate_limit("20/minute")
    async def token(request: Request):
        client_id, client_secret, redirect_uri, token_secret, issuer = client_config()
        payload = await request.json()
        if not isinstance(payload, dict):
            raise HTTPException(400, "Invalid token request.")
        if not hmac.compare_digest(str(payload.get("client_id", "")), client_id):
            raise HTTPException(401, "Invalid client.")
        if not hmac.compare_digest(str(payload.get("client_secret", "")), client_secret):
            raise HTTPException(401, "Invalid client credentials.")
        if str(payload.get("redirect_uri", "")) != redirect_uri:
            raise HTTPException(400, "Redirect URI mismatch.")
        code = str(payload.get("code", ""))
        verifier = str(payload.get("code_verifier", ""))
        if not code or len(code) > 128 or not (43 <= len(verifier) <= 128):
            raise HTTPException(400, "Invalid authorization code or PKCE verifier.")
        now = datetime.now(timezone.utc)
        claimed = await database.fetch_one(codes.update().where(
            (codes.c.code_hash == _digest(code)) &
            (codes.c.client_id == client_id) &
            (codes.c.redirect_uri == redirect_uri) &
            codes.c.used_at.is_(None) &
            (codes.c.expires_at > now)
        ).values(used_at=now).returning(*codes.c))
        if not claimed:
            raise HTTPException(400, "Authorization code is invalid, expired, or already used.")
        if not hmac.compare_digest(_pkce_challenge(verifier), claimed["code_challenge"]):
            raise HTTPException(400, "PKCE verification failed.")
        user = await database.fetch_one(users_table.select().where(users_table.c.id == claimed["user_id"]))
        if not user or not user["email"] or not user["email_verified"]:
            raise HTTPException(401, "BioAIFlow account is unavailable.")
        issued = int(now.timestamp())
        claims = {
            "iss": issuer, "aud": client_id, "sub": str(user["id"]),
            "email": user["email"], "email_verified": True,
            "name": user["email"].split("@", 1)[0],
            "nonce": claimed["nonce"], "iat": issued,
            "exp": issued + 300, "jti": secrets.token_urlsafe(18),
        }
        id_token = jwt.encode(claims, token_secret, algorithm="HS256")
        return JSONResponse({"id_token": id_token, "token_type": "Bearer", "expires_in": 300},
                            headers={"Cache-Control": "no-store", "Pragma": "no-cache"})

    return router

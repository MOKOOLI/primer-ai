"""Resource-scoped Pharma partner invitations and vault grants.

External partners are never organization members. Every partner read is authorized
by an accepted, unexpired invitation AND an explicit per-file grant.
"""
from __future__ import annotations

import hashlib
import logging
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone

import sqlalchemy
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from pharma_helpers import _iso, _row, _uid

log = logging.getLogger("primerai.pharma.partners")


class InvitationCreate(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    dossier_id: str = Field(min_length=1, max_length=36)
    expires_in_days: int = Field(default=7, ge=1, le=30)


class FileGrantCreate(BaseModel):
    file_id: str = Field(min_length=1, max_length=36)


def _token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _valid_email(value: str) -> bool:
    return bool(re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value.strip().lower()))


def _utc(value):
    if value is None:
        return None
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value

def _partner_identity_clause(sqlalchemy_module, invitations, user):
    """Bind an accepted invitation to both the authenticated user ID and verified email."""
    email = str(user.get("email") or "").strip().lower()
    return sqlalchemy_module.and_(
        invitations.c.accepted_by == _uid(user),
        sqlalchemy_module.func.lower(invitations.c.email) == email,
    )


def _grant_scope_clause(sqlalchemy_module, grants, invitations):
    """Prevent a grant row from crossing its invitation's organization or dossier."""
    return sqlalchemy_module.and_(
        grants.c.organization_id == invitations.c.organization_id,
        grants.c.dossier_id == invitations.c.dossier_id,
    )


def _accept_invitation_statement(sqlalchemy_module, invitations, invitation_id, accepted_at, user):
    """Build a compare-and-set acceptance update that returns a row only once."""
    return invitations.update().where(
        invitations.c.id == invitation_id,
        invitations.c.status == "pending",
        invitations.c.revoked_at.is_(None),
        invitations.c.expires_at > accepted_at,
    ).values(
        status="accepted", accepted_by=_uid(user), accepted_at=accepted_at,
    ).returning(invitations.c.id)


def _dedupe_partner_files(rows):
    """Collapse duplicate grants so a partner sees each file once."""
    unique = {}
    for row in rows:
        item = _row(row)
        unique.setdefault(item["id"], item)
    return list(unique.values())


def define_partner_access_tables(metadata):
    """Register partner-access tables without executing DDL."""
    S = sqlalchemy
    now = S.func.now()
    invitations = S.Table(
        "ws_partner_invitations", metadata,
        S.Column("id", S.String(36), primary_key=True),
        S.Column("organization_id", S.String(36), nullable=False, index=True),
        S.Column("dossier_id", S.String(36), nullable=False, index=True),
        S.Column("email", S.String(254), nullable=False, index=True),
        S.Column("token_hash", S.String(64), nullable=False, unique=True),
        S.Column("status", S.String(24), nullable=False, index=True),
        S.Column("invited_by", S.Integer, nullable=False),
        S.Column("accepted_by", S.Integer),
        S.Column("expires_at", S.DateTime(timezone=True), nullable=False),
        S.Column("accepted_at", S.DateTime(timezone=True)),
        S.Column("revoked_at", S.DateTime(timezone=True)),
        S.Column("created_at", S.DateTime(timezone=True), server_default=now),
        extend_existing=True,
    )
    grants = S.Table(
        "ws_vault_file_grants", metadata,
        S.Column("id", S.String(36), primary_key=True),
        S.Column("invitation_id", S.String(36), nullable=False, index=True),
        S.Column("organization_id", S.String(36), nullable=False, index=True),
        S.Column("dossier_id", S.String(36), nullable=False, index=True),
        S.Column("file_id", S.String(36), nullable=False, index=True),
        S.Column("granted_by", S.Integer, nullable=False),
        S.Column("revoked_at", S.DateTime(timezone=True)),
        S.Column("created_at", S.DateTime(timezone=True), server_default=now),
        S.UniqueConstraint("invitation_id", "file_id", name="uq_partner_invitation_file"),
        extend_existing=True,
    )
    audit = S.Table(
        "ws_partner_access_audit", metadata,
        S.Column("id", S.String(36), primary_key=True),
        S.Column("organization_id", S.String(36), nullable=False, index=True),
        S.Column("dossier_id", S.String(36), nullable=False, index=True),
        S.Column("actor_id", S.Integer, nullable=False),
        S.Column("action", S.String(48), nullable=False),
        S.Column("resource_id", S.String(36)),
        S.Column("created_at", S.DateTime(timezone=True), server_default=now),
        extend_existing=True,
    )
    return {"invitations": invitations, "grants": grants, "audit": audit}


def initialize_partner_access_schema(engine, metadata):
    """Create partner-access tables during explicit application startup."""
    tables = define_partner_access_tables(metadata)
    metadata.create_all(bind=engine, tables=list(tables.values()))


def register_partner_access_routes(
    router: APIRouter, *, database, metadata, engine, users_table,
    get_current_user, require, MANAGERS, send_email, app_base_url,
):
    """Register authenticated invitation, grant, and partner-only vault routes."""
    tables = define_partner_access_tables(metadata)
    invitations = tables["invitations"]
    grants = tables["grants"]
    audit = tables["audit"]

    # The vault table is registered by the workspace module at application startup.
    vault = metadata.tables.get("ws_dataroom_files")
    dossiers = metadata.tables.get("ws_dossiers")
    if vault is None or dossiers is None:
        raise RuntimeError("Pharma workspace vault tables must be initialized before partner routes")

    async def record(org, dossier, actor, action, resource=None):
        await database.execute(audit.insert().values(
            id=str(uuid.uuid4()), organization_id=org, dossier_id=dossier,
            actor_id=_uid(actor), action=action, resource_id=resource,
        ))

    async def get_active_invitation(invitation_id, user):
        row = await database.fetch_one(S.select(invitations).where(
            invitations.c.id == invitation_id,
            invitations.c.accepted_by == _uid(user),
            invitations.c.status == "accepted",
            invitations.c.revoked_at.is_(None),
        ))
        if not row:
            raise HTTPException(404, "Partner invitation not found")
        item = _row(row)
        if _utc(item["expires_at"]) <= datetime.now(timezone.utc):
            raise HTTPException(403, "Partner invitation has expired")
        return item

    @router.post("/organizations/{organization_id}/partner-invitations", status_code=201)
    async def create_invitation(organization_id: str, req: InvitationCreate,
                                user=Depends(get_current_user)):
        await require(organization_id, user, *MANAGERS)
        if send_email is None:
            raise HTTPException(503, "Transactional email is not configured")
        dossier = await database.fetch_one(S.select(dossiers.c.id).where(
            dossiers.c.id == req.dossier_id, dossiers.c.organization_id == organization_id))
        if not dossier:
            raise HTTPException(404, "Dossier not found")
        email = str(req.email).strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
            raise HTTPException(422, "A valid partner email address is required")
        target = await database.fetch_one(S.select(users_table.c.id, users_table.c.email_verified).where(
            S.func.lower(users_table.c.email) == email))
        if target and bool(_row(target).get("email_verified")) is False:
            raise HTTPException(409, "The invited account must verify its email before accepting")
        duplicate = await database.fetch_one(S.select(invitations.c.id).where(
            invitations.c.organization_id == organization_id,
            invitations.c.dossier_id == req.dossier_id,
            invitations.c.email == email,
            invitations.c.status == "pending",
            invitations.c.expires_at > datetime.now(timezone.utc),
            invitations.c.revoked_at.is_(None),
        ))
        if duplicate:
            raise HTTPException(409, "A pending invitation already exists for this partner")
        raw_token = secrets.token_urlsafe(32)
        token_hash = _token_digest(raw_token)
        invitation_id = str(uuid.uuid4())
        expires = datetime.now(timezone.utc) + timedelta(days=req.expires_in_days)
        await database.execute(invitations.insert().values(
            id=invitation_id, organization_id=organization_id, dossier_id=req.dossier_id,
            email=email, token_hash=token_hash, status="pending", invited_by=_uid(user),
            expires_at=expires,
        ))
        accept_url = f"{app_base_url.rstrip('/')}/?tool=pharma#partner-invite={raw_token}"
        try:
            await send_email(
                email, "BioAIFlow Pharma collaboration invitation",
                "You have been invited to collaborate on a restricted BioAIFlow Pharma dossier.\n\n"
                f"Sign in with this email address and accept the invitation: {accept_url}\n\n"
                f"This single-use invitation expires in {req.expires_in_days} day(s). "
                "Access is limited to files explicitly shared with you. If you did not expect this message, ignore it.",
            )
        except Exception as exc:
            log.exception("Partner invitation email delivery failed")
            await database.execute(invitations.update().where(invitations.c.id == invitation_id).values(
                status="delivery_failed", revoked_at=datetime.now(timezone.utc)))
            raise HTTPException(502, "Invitation email could not be delivered") from exc
        await record(organization_id, req.dossier_id, user, "invitation_sent", invitation_id)
        return {"id": invitation_id, "email": email, "status": "pending", "expires_at": expires.isoformat()}

    @router.post("/partner-invitations/accept")
    async def accept_invitation(payload: dict, user=Depends(get_current_user)):
        token = str(payload.get("token") or "").strip()
        if len(token) < 32 or len(token) > 256:
            raise HTTPException(422, "A valid invitation token is required")
        email = str(user.get("email") or "").strip().lower()
        if not email or not bool(user.get("email_verified")):
            raise HTTPException(403, "A verified email address is required")
        digest = _token_digest(token)
        row = await database.fetch_one(S.select(invitations).where(
            invitations.c.token_hash == digest, invitations.c.status == "pending",
            invitations.c.revoked_at.is_(None)))
        if not row:
            raise HTTPException(404, "Invitation is invalid, expired, or already used")
        item = _row(row)
        if item["email"].lower() != email:
            raise HTTPException(403, "Sign in with the email address that received this invitation")
        if _utc(item["expires_at"]) <= datetime.now(timezone.utc):
            await database.execute(invitations.update().where(invitations.c.id == item["id"]).values(status="expired"))
            raise HTTPException(410, "Invitation has expired")
        accepted_at = datetime.now(timezone.utc)
        # UPDATE ... RETURNING is important here: Database.execute() returns a
        # last-insert id (often None for UPDATE), not a reliable affected-row count.
        # fetch_one() therefore confirms this request won the one-time transition.
        accepted = await database.fetch_one(
            _accept_invitation_statement(S, invitations, item["id"], accepted_at, user)
        )
        if not accepted:
            latest = await database.fetch_one(S.select(
                invitations.c.status, invitations.c.expires_at, invitations.c.revoked_at
            ).where(invitations.c.id == item["id"]))
            if latest and _utc(_row(latest)["expires_at"]) <= datetime.now(timezone.utc):
                await database.execute(invitations.update().where(
                    invitations.c.id == item["id"], invitations.c.status == "pending"
                ).values(status="expired"))
                raise HTTPException(410, "Invitation has expired")
            raise HTTPException(409, "Invitation has already been accepted or revoked")
        await record(item["organization_id"], item["dossier_id"], user, "invitation_accepted", item["id"])
        return {"status": "accepted", "organization_id": item["organization_id"],
                "dossier_id": item["dossier_id"], "access_scope": "explicitly_granted_files_only"}

    @router.get("/organizations/{organization_id}/partner-invitations")
    async def list_invitations(organization_id: str, user=Depends(get_current_user)):
        await require(organization_id, user, *MANAGERS)
        rows = await database.fetch_all(S.select(invitations).where(
            invitations.c.organization_id == organization_id).order_by(invitations.c.created_at.desc()).limit(500))
        return {"items": [{
            "id": _row(r)["id"], "dossier_id": _row(r)["dossier_id"], "email": _row(r)["email"],
            "status": _row(r)["status"], "expires_at": _iso(_row(r)["expires_at"]),
            "accepted_at": _iso(_row(r)["accepted_at"]), "revoked_at": _iso(_row(r)["revoked_at"]),
        } for r in rows]}

    @router.post("/organizations/{organization_id}/partner-invitations/{invitation_id}/revoke")
    async def revoke_invitation(organization_id: str, invitation_id: str, user=Depends(get_current_user)):
        await require(organization_id, user, *MANAGERS)
        row = await database.fetch_one(S.select(invitations).where(
            invitations.c.id == invitation_id, invitations.c.organization_id == organization_id))
        if not row:
            raise HTTPException(404, "Invitation not found")
        item = _row(row)
        if item["status"] == "revoked":
            return {"status": "revoked"}
        await database.execute(invitations.update().where(invitations.c.id == invitation_id).values(
            status="revoked", revoked_at=datetime.now(timezone.utc)))
        await database.execute(grants.update().where(grants.c.invitation_id == invitation_id).values(
            revoked_at=datetime.now(timezone.utc)))
        await record(organization_id, item["dossier_id"], user, "invitation_revoked", invitation_id)
        return {"status": "revoked"}

    @router.post("/organizations/{organization_id}/partner-invitations/{invitation_id}/grants", status_code=201)
    async def grant_file(organization_id: str, invitation_id: str, req: FileGrantCreate,
                         user=Depends(get_current_user)):
        await require(organization_id, user, *MANAGERS)
        invite_row = await database.fetch_one(S.select(invitations).where(
            invitations.c.id == invitation_id, invitations.c.organization_id == organization_id))
        if not invite_row:
            raise HTTPException(404, "Invitation not found")
        invite = _row(invite_row)
        if invite["status"] != "accepted" or invite["revoked_at"] is not None:
            raise HTTPException(409, "Only an accepted, active invitation can receive file grants")
        if _utc(invite["expires_at"]) <= datetime.now(timezone.utc):
            raise HTTPException(410, "Invitation has expired")
        file_row = await database.fetch_one(S.select(vault).where(
            vault.c.id == req.file_id, vault.c.organization_id == organization_id,
            vault.c.dossier_id == invite["dossier_id"], vault.c.is_deleted.is_(False)))
        if not file_row:
            raise HTTPException(404, "File not found in the invited dossier")
        if _row(file_row)["confidentiality"] == "confidential" and await require(organization_id, user) not in MANAGERS:
            raise HTTPException(403, "Only an organization owner or admin may share confidential files")
        grant_id = str(uuid.uuid4())
        try:
            await database.execute(grants.insert().values(
                id=grant_id, invitation_id=invitation_id, organization_id=organization_id,
                dossier_id=invite["dossier_id"], file_id=req.file_id, granted_by=_uid(user)))
        except sqlalchemy.exc.IntegrityError:
            raise HTTPException(409, "This file is already granted to the partner")
        await record(organization_id, invite["dossier_id"], user, "file_granted", req.file_id)
        return {"id": grant_id, "file_id": req.file_id, "status": "active"}

    @router.get("/organizations/{organization_id}/partner-invitations/{invitation_id}/grants")
    async def list_file_grants(organization_id: str, invitation_id: str,
                               user=Depends(get_current_user)):
        await require(organization_id, user, *MANAGERS)
        invite = await database.fetch_one(S.select(invitations.c.id).where(
            invitations.c.id == invitation_id,
            invitations.c.organization_id == organization_id))
        if not invite:
            raise HTTPException(404, "Invitation not found")
        rows = await database.fetch_all(S.select(
            grants.c.id, grants.c.file_id, grants.c.dossier_id,
            grants.c.created_at, grants.c.revoked_at, vault.c.filename,
            vault.c.confidentiality,
        ).select_from(grants.outerjoin(vault, (vault.c.id == grants.c.file_id) &
                (vault.c.organization_id == grants.c.organization_id) &
                (vault.c.dossier_id == grants.c.dossier_id))).where(
            grants.c.invitation_id == invitation_id,
            grants.c.organization_id == organization_id,
        ).order_by(grants.c.created_at.desc()).limit(500))
        return {"items": [{
            "id": _row(row)["id"], "file_id": _row(row)["file_id"],
            "dossier_id": _row(row)["dossier_id"], "filename": _row(row).get("filename"),
            "confidentiality": _row(row).get("confidentiality"),
            "created_at": _iso(_row(row)["created_at"]),
            "revoked_at": _iso(_row(row)["revoked_at"]),
            "status": "revoked" if _row(row)["revoked_at"] else "active",
        } for row in rows]}

    @router.delete("/organizations/{organization_id}/partner-invitations/{invitation_id}/grants/{grant_id}")
    async def revoke_file_grant(organization_id: str, invitation_id: str, grant_id: str,
                                user=Depends(get_current_user)):
        await require(organization_id, user, *MANAGERS)
        row = await database.fetch_one(S.select(grants).where(
            grants.c.id == grant_id, grants.c.invitation_id == invitation_id,
            grants.c.organization_id == organization_id, grants.c.revoked_at.is_(None)))
        if not row:
            raise HTTPException(404, "Active file grant not found")
        item = _row(row)
        await database.execute(grants.update().where(grants.c.id == grant_id).values(
            revoked_at=datetime.now(timezone.utc)))
        await record(organization_id, item["dossier_id"], user, "file_grant_revoked", item["file_id"])
        return {"status": "revoked"}

    @router.get("/partner/vault/files")
    async def partner_list_files(user=Depends(get_current_user)):
        if not user.get("email") or not user.get("email_verified"):
            raise HTTPException(403, "A verified email address is required")
        current = datetime.now(timezone.utc)
        rows = await database.fetch_all(S.select(
            vault.c.id, vault.c.organization_id, vault.c.dossier_id, vault.c.filename,
            vault.c.content_type, vault.c.size_bytes, vault.c.sha256, vault.c.confidentiality,
            grants.c.invitation_id,
        ).select_from(grants.join(invitations, grants.c.invitation_id == invitations.c.id)
          .join(vault, (vault.c.id == grants.c.file_id) &
                (vault.c.organization_id == grants.c.organization_id) &
                (vault.c.dossier_id == grants.c.dossier_id)))
          .where(_partner_identity_clause(S, invitations, user),
                 invitations.c.status == "accepted", invitations.c.revoked_at.is_(None), grants.c.revoked_at.is_(None),
                 _grant_scope_clause(S, grants, invitations),
                 vault.c.is_deleted.is_(False), invitations.c.expires_at > current)
          .order_by(vault.c.filename).limit(500))
        items = _dedupe_partner_files(rows)
        # One audit event per organization/dossier represented in the returned list.
        scopes = sorted({(item["organization_id"], item["dossier_id"]) for item in items})
        for organization_id, dossier_id in scopes:
            await record(organization_id, dossier_id, user, "partner_file_listed")
        return {"items": items}

    @router.get("/partner/vault/files/{file_id}/download")
    async def partner_download_file(file_id: str, user=Depends(get_current_user)):
        if not user.get("email") or not user.get("email_verified"):
            raise HTTPException(403, "A verified email address is required")
        row = await database.fetch_one(S.select(
            vault, grants.c.invitation_id, invitations.c.organization_id.label("grant_org"),
            invitations.c.dossier_id.label("grant_dossier"),
        ).select_from(grants.join(invitations, grants.c.invitation_id == invitations.c.id)
          .join(vault, (vault.c.id == grants.c.file_id) &
                (vault.c.organization_id == grants.c.organization_id) &
                (vault.c.dossier_id == grants.c.dossier_id)))
          .where(vault.c.id == file_id, _partner_identity_clause(S, invitations, user),
                 invitations.c.status == "accepted", invitations.c.revoked_at.is_(None),
                 _grant_scope_clause(S, grants, invitations),
                 grants.c.revoked_at.is_(None), vault.c.is_deleted.is_(False)))
        if not row:
            raise HTTPException(404, "Shared document not found")
        item = _row(row)
        # Confirm at least one currently valid invitation still grants this exact file.
        valid = await database.fetch_one(S.select(invitations.c.id).select_from(
            grants.join(invitations, grants.c.invitation_id == invitations.c.id)).where(
                grants.c.file_id == file_id, grants.c.revoked_at.is_(None),
                _grant_scope_clause(S, grants, invitations),
                _partner_identity_clause(S, invitations, user),
                invitations.c.status == "accepted",
                invitations.c.revoked_at.is_(None), invitations.c.expires_at > datetime.now(timezone.utc)))
        if not valid:
            raise HTTPException(404, "Shared document not found")
        # Storage configuration and URL generation mirror the private vault's S3 contract.
        import os
        import boto3
        from botocore.config import Config
        bucket = os.getenv("PHARMA_STORAGE_BUCKET", "").strip()
        access = os.getenv("PHARMA_STORAGE_ACCESS_KEY_ID", "").strip()
        secret = os.getenv("PHARMA_STORAGE_SECRET_ACCESS_KEY", "").strip()
        if not (bucket and access and secret and os.getenv("PHARMA_STORAGE_PRIVATE_BUCKET_ACK", "").lower() == "true"):
            raise HTTPException(503, "Private document storage is not configured")
        endpoint = os.getenv("PHARMA_STORAGE_ENDPOINT_URL", "").strip() or None
        if endpoint and not endpoint.startswith("https://") and os.getenv("ENV", "").lower() == "production":
            raise HTTPException(503, "Private document storage endpoint must use HTTPS")
        client = boto3.client("s3", endpoint_url=endpoint, aws_access_key_id=access,
            aws_secret_access_key=secret, region_name=os.getenv("PHARMA_STORAGE_REGION", "us-east-1"),
            config=Config(signature_version="s3v4", s3={"addressing_style": "path"}))
        safe_name = "".join(c if c.isascii() and (c.isalnum() or c in "._ -") else "_" for c in item["filename"]).strip() or "document"
        try:
            url = await run_in_threadpool(client.generate_presigned_url, "get_object", Params={
                "Bucket": bucket, "Key": item["object_key"],
                "ResponseContentType": "application/octet-stream",
                "ResponseContentDisposition": f'attachment; filename="{safe_name}"',
            }, ExpiresIn=120)
        except Exception as exc:
            log.exception("Partner vault download URL generation failed")
            raise HTTPException(502, "Could not create a temporary download link") from exc
        await record(item["organization_id"], item["dossier_id"], user, "partner_download_link", file_id)
        return {"url": url, "expires_in": 120, "filename": item["filename"], "sha256": item["sha256"]}

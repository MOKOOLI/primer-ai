"""Organization workspace: versioned dossiers, review/approval, audit trail, challenges and trial landscape.

All routes are attached to the access-gated Pharma router and are organization-scoped:
  * reading needs membership; writing needs owner/admin/researcher (WRITERS); managing challenges needs owner/admin (MANAGERS);
  * dossier versions are append-only and carry a SHA-256 of their canonical content, so a review is bound to exact content;
  * every dossier action is written to an audit table.
Research and teaching use only. This is a documentation workflow, not a regulatory system.
"""
import hashlib
import io
import json
import logging
import mimetypes
import os
import re
import uuid
import zipfile
from datetime import datetime, timezone
from typing import Optional

import sqlalchemy
from fastapi import Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from pharma_helpers import _iso, _row, _uid
from workspace_tools import (canonical_json, clean_sections, content_hash, generate_methods, leaderboard, miqe_checklist, rubric, score_submission,
                             trial_landscape, validate_challenge_config)

log = logging.getLogger("primerai.workspace")


def _is_production_runtime(environ=None):
    """Match Render and explicit production detection used by the backend entrypoint."""
    env = os.environ if environ is None else environ
    return bool(str(env.get("RENDER", "")).strip()) or str(env.get("ENV", "")).strip().lower() == "production"


def _vault_storage_configuration_error(environ=None):
    """Return a safe configuration issue without exposing credentials or contacting S3."""
    env = os.environ if environ is None else environ
    bucket = str(env.get("PHARMA_STORAGE_BUCKET", "")).strip()
    access = str(env.get("PHARMA_STORAGE_ACCESS_KEY_ID", "")).strip()
    secret = str(env.get("PHARMA_STORAGE_SECRET_ACCESS_KEY", "")).strip()
    private_ack = str(env.get("PHARMA_STORAGE_PRIVATE_BUCKET_ACK", "")).strip().lower() == "true"
    if not (bucket and access and secret and private_ack):
        return "Private document storage is not configured"
    endpoint = str(env.get("PHARMA_STORAGE_ENDPOINT_URL", "")).strip()
    if endpoint and _is_production_runtime(env) and not endpoint.lower().startswith("https://"):
        return "Private document storage endpoint must use HTTPS"
    return None


def register_workspace_routes(router, *, database, metadata, engine, get_current_user, require, WRITERS, MANAGERS, egress):
    S = sqlalchemy
    now_col = S.func.now()

    def table(name, *cols):
        return S.Table(name, metadata, *cols, extend_existing=True)

    ts = lambda: S.Column("created_at", S.DateTime(timezone=True), server_default=now_col)  # noqa: E731
    dossiers = table("ws_dossiers", S.Column("id", S.String(36), primary_key=True), S.Column("organization_id", S.String(36), nullable=False, index=True),
                     S.Column("project_id", S.String(36)), S.Column("title", S.String(200), nullable=False), S.Column("created_by", S.Integer, nullable=False), ts(),
                     S.Column("updated_at", S.DateTime(timezone=True), server_default=now_col))
    versions = table("ws_dossier_versions", S.Column("id", S.String(36), primary_key=True), S.Column("dossier_id", S.String(36), nullable=False, index=True),
                     S.Column("version", S.Integer, nullable=False), S.Column("content", S.Text, nullable=False), S.Column("sha256", S.String(64), nullable=False),
                     S.Column("note", S.String(300)), S.Column("created_by", S.Integer, nullable=False), ts())
    reviews = table("ws_reviews", S.Column("id", S.String(36), primary_key=True), S.Column("dossier_id", S.String(36), nullable=False, index=True),
                    S.Column("organization_id", S.String(36), nullable=False, index=True), S.Column("version", S.Integer, nullable=False),
                    S.Column("sha256", S.String(64), nullable=False), S.Column("requested_by", S.Integer, nullable=False), S.Column("reviewer_id", S.Integer, nullable=False, index=True),
                    S.Column("status", S.String(20), nullable=False), S.Column("comment", S.Text), ts(), S.Column("decided_at", S.DateTime(timezone=True)))
    audit_t = table("ws_audit", S.Column("id", S.Integer, primary_key=True, autoincrement=True), S.Column("organization_id", S.String(36), nullable=False, index=True),
                    S.Column("dossier_id", S.String(36)), S.Column("actor_id", S.Integer, nullable=False), S.Column("action", S.String(40), nullable=False),
                    S.Column("detail", S.String(400)), ts())
    challenges = table("ws_challenges", S.Column("id", S.String(36), primary_key=True), S.Column("organization_id", S.String(36), nullable=False, index=True),
                       S.Column("title", S.String(160), nullable=False), S.Column("description", S.Text), S.Column("kind", S.String(20), nullable=False),
                       S.Column("config", S.Text, nullable=False), S.Column("created_by", S.Integer, nullable=False), ts(), S.Column("closes_at", S.DateTime(timezone=True)))
    submissions = table("ws_submissions", S.Column("id", S.String(36), primary_key=True), S.Column("challenge_id", S.String(36), nullable=False, index=True),
                        S.Column("user_id", S.Integer, nullable=False, index=True), S.Column("label", S.String(80), nullable=False), S.Column("score", S.Float, nullable=False),
                        S.Column("valid", S.Boolean, nullable=False), S.Column("details", S.Text), ts())
    actions = table("ws_action_items", S.Column("id", S.String(36), primary_key=True), S.Column("organization_id", S.String(36), nullable=False, index=True),
                    S.Column("dossier_id", S.String(36), index=True), S.Column("title", S.String(180), nullable=False), S.Column("description", S.Text),
                    S.Column("assignee_id", S.Integer, nullable=False, index=True), S.Column("created_by", S.Integer, nullable=False),
                    S.Column("priority", S.String(12), nullable=False), S.Column("status", S.String(20), nullable=False),
                    S.Column("due_date", S.Date), S.Column("completed_at", S.DateTime(timezone=True)), ts())
    notifications = table("ws_notifications", S.Column("id", S.String(36), primary_key=True), S.Column("organization_id", S.String(36), nullable=False, index=True), S.Column("user_id", S.Integer, nullable=False, index=True), S.Column("actor_id", S.Integer, nullable=False), S.Column("kind", S.String(40), nullable=False), S.Column("title", S.String(180), nullable=False), S.Column("body", S.String(500), nullable=False, default=""), S.Column("entity_type", S.String(30), nullable=False, default=""), S.Column("entity_id", S.String(36), nullable=False, default=""), S.Column("is_read", S.Boolean, nullable=False, server_default=S.false()), ts())
    vault_files = table("ws_dataroom_files", S.Column("id", S.String(36), primary_key=True),
                        S.Column("organization_id", S.String(36), nullable=False, index=True),
                        S.Column("dossier_id", S.String(36), nullable=False, index=True),
                        S.Column("object_key", S.String(500), nullable=False, unique=True),
                        S.Column("filename", S.String(240), nullable=False),
                        S.Column("content_type", S.String(120), nullable=False),
                        S.Column("size_bytes", S.Integer, nullable=False),
                        S.Column("sha256", S.String(64), nullable=False),
                        S.Column("confidentiality", S.String(24), nullable=False),
                        S.Column("uploaded_by", S.Integer, nullable=False),
                        S.Column("is_deleted", S.Boolean, nullable=False, server_default=S.false()), ts())
    metadata.create_all(bind=engine, tables=[dossiers, versions, reviews, audit_t, challenges, submissions, actions, vault_files, notifications])

    # ------------------------------------------------------------- models
    class DossierCreate(BaseModel):
        title: str = Field(min_length=2, max_length=200)
        project_id: Optional[str] = Field(None, max_length=36)
        sections: list[dict]
        note: str = Field("", max_length=300)

    class VersionAdd(BaseModel):
        sections: list[dict]
        note: str = Field("", max_length=300)

    class ReviewRequest(BaseModel):
        version: int = Field(ge=1)
        reviewer_user_id: int

    class ReviewDecision(BaseModel):
        status: str = Field(max_length=20)
        comment: str = Field("", max_length=2000)

    class ChallengeCreate(BaseModel):
        title: str = Field(min_length=2, max_length=160)
        description: str = Field("", max_length=4000)
        kind: str = Field(max_length=20)
        config: dict
        closes_at: Optional[str] = Field(None, max_length=40)

    class Submit(BaseModel):
        label: str = Field(min_length=2, max_length=80)
        payload: dict

    class ActionCreate(BaseModel):
        title: str = Field(min_length=3, max_length=180)
        description: str = Field("", max_length=3000)
        assignee_user_id: int
        dossier_id: Optional[str] = Field(None, max_length=36)
        priority: str = Field("normal", max_length=12)
        due_date: Optional[str] = Field(None, max_length=10)

    class ActionUpdate(BaseModel):
        status: str = Field(max_length=20)

    class Landscape(BaseModel):
        condition: str = Field("", max_length=150)
        intervention: str = Field("", max_length=150)
        term: str = Field("", max_length=150)

    # ------------------------------------------------------------ helpers
    def clean422(fn, *args):
        try:
            return fn(*args)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc

    async def audit(org, dossier_id, actor, action, detail=""):
        await database.execute(audit_t.insert().values(organization_id=org, dossier_id=dossier_id, actor_id=_uid(actor), action=action, detail=str(detail)[:400]))

    async def notify(org, recipient_id, actor, kind, title, body="", entity_type="", entity_id=""):
        actor_id = _uid(actor)
        if int(recipient_id) == actor_id:
            return
        await database.execute(notifications.insert().values(id=str(uuid.uuid4()), organization_id=org, user_id=int(recipient_id), actor_id=actor_id, kind=kind[:40], title=title[:180], body=body[:500], entity_type=entity_type[:30], entity_id=entity_id[:36]))

    async def get_dossier(org, did):
        row = await database.fetch_one(S.select(dossiers).where(dossiers.c.id == did, dossiers.c.organization_id == org))
        if not row:
            raise HTTPException(404, "Dossier not found")
        return _row(row)

    async def get_version(did, n):
        row = await database.fetch_one(S.select(versions).where(versions.c.dossier_id == did, versions.c.version == n))
        if not row:
            raise HTTPException(404, "Version not found")
        r = _row(row)
        content = json.loads(r["content"])
        return {**r, "content": content, "created_at": _iso(r["created_at"]), "integrity_ok": content_hash(content) == r["sha256"]}

    async def latest_number(did):
        row = await database.fetch_one(S.select(S.func.max(versions.c.version).label("n")).where(versions.c.dossier_id == did))
        return (_row(row)["n"] if row else None) or 0

    async def insert_version(did, n, sections, note, user):
        content = {"sections": sections}
        sha = content_hash(content)
        await database.execute(versions.insert().values(id=str(uuid.uuid4()), dossier_id=did, version=n, content=canonical_json(content), sha256=sha, note=note.strip(), created_by=_uid(user)))
        await database.execute(dossiers.update().where(dossiers.c.id == did).values(updated_at=datetime.now(timezone.utc)))
        return sha


    # ---------------------------------------------------- organization notifications
    @router.get("/organizations/{organization_id}/notifications")
    async def list_notifications(organization_id: str, limit: int = 50, user=Depends(get_current_user)):
        await require(organization_id, user)
        limit = max(1, min(limit, 100))
        rows = await database.fetch_all(S.select(notifications).where(notifications.c.organization_id == organization_id, notifications.c.user_id == _uid(user)).order_by(notifications.c.created_at.desc()).limit(limit))
        unread = await database.fetch_one(S.select(S.func.count()).select_from(notifications).where(notifications.c.organization_id == organization_id, notifications.c.user_id == _uid(user), notifications.c.is_read.is_(False)))
        return {"items": [{**_row(r), "created_at": _iso(_row(r)["created_at"])} for r in rows], "unread_count": int(_row(unread)["count"] or 0) if unread else 0}

    @router.post("/organizations/{organization_id}/notifications/{notification_id}/read")
    async def mark_notification_read(organization_id: str, notification_id: str, user=Depends(get_current_user)):
        await require(organization_id, user)
        result = await database.execute(notifications.update().where(notifications.c.id == notification_id, notifications.c.organization_id == organization_id, notifications.c.user_id == _uid(user)).values(is_read=True))
        return {"ok": True, "updated": bool(result)}

    @router.post("/organizations/{organization_id}/notifications/read-all")
    async def mark_all_notifications_read(organization_id: str, user=Depends(get_current_user)):
        await require(organization_id, user)
        await database.execute(notifications.update().where(notifications.c.organization_id == organization_id, notifications.c.user_id == _uid(user), notifications.c.is_read.is_(False)).values(is_read=True))
        return {"ok": True}

    # ------------------------------------------------------- private document vault
    VAULT_MAX_BYTES = 25 * 1024 * 1024
    VAULT_ALLOWED = {
        ".pdf": {"application/pdf"}, ".docx": {"application/vnd.openxmlformats-officedocument.wordprocessingml.document"},
        ".xlsx": {"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"},
        ".csv": {"text/csv", "application/csv", "text/plain"},
        ".txt": {"text/plain"},
    }

    def storage_client():
        endpoint = os.getenv("PHARMA_STORAGE_ENDPOINT_URL", "").strip() or None
        bucket = os.getenv("PHARMA_STORAGE_BUCKET", "").strip()
        access = os.getenv("PHARMA_STORAGE_ACCESS_KEY_ID", "").strip()
        secret = os.getenv("PHARMA_STORAGE_SECRET_ACCESS_KEY", "").strip()
        region = os.getenv("PHARMA_STORAGE_REGION", "us-east-1").strip()
        configuration_error = _vault_storage_configuration_error()
        if configuration_error:
            raise HTTPException(503, configuration_error)
        try:
            import boto3
            from botocore.config import Config
            return boto3.client("s3", endpoint_url=endpoint, aws_access_key_id=access,
                                aws_secret_access_key=secret, region_name=region,
                                config=Config(signature_version="s3v4", s3={"addressing_style": "path"})), bucket
        except ImportError as exc:
            log.exception("boto3 is unavailable for private document storage")
            raise HTTPException(503, "Private document storage dependency is unavailable") from exc

    def vault_file_out(row):
        d = _row(row)
        return {"id": d["id"], "dossier_id": d["dossier_id"], "filename": d["filename"],
                "content_type": d["content_type"], "size_bytes": d["size_bytes"], "sha256": d["sha256"],
                "confidentiality": d["confidentiality"], "uploaded_by": d["uploaded_by"],
                "created_at": _iso(d["created_at"])}

    @router.get("/organizations/{organization_id}/dossiers/{dossier_id}/vault/files")
    async def list_vault_files(organization_id: str, dossier_id: str, user=Depends(get_current_user)):
        await require(organization_id, user)
        await get_dossier(organization_id, dossier_id)
        rows = await database.fetch_all(S.select(vault_files).where(
            vault_files.c.organization_id == organization_id, vault_files.c.dossier_id == dossier_id,
            vault_files.c.is_deleted.is_(False)).order_by(vault_files.c.created_at.desc()).limit(200))
        return {"items": [vault_file_out(r) for r in rows],
                "storage_configured": _vault_storage_configuration_error() is None}

    @router.post("/organizations/{organization_id}/dossiers/{dossier_id}/vault/files", status_code=201)
    async def upload_vault_file(organization_id: str, dossier_id: str, file: UploadFile = File(...),
                                confidentiality: str = Form("internal"), user=Depends(get_current_user)):
        await require(organization_id, user, *WRITERS)
        await get_dossier(organization_id, dossier_id)
        if confidentiality not in {"internal", "confidential"}:
            raise HTTPException(422, "Confidentiality must be internal or confidential")
        existing_count = await database.fetch_val(S.select(S.func.count()).select_from(vault_files).where(
            vault_files.c.organization_id == organization_id, vault_files.c.dossier_id == dossier_id,
            vault_files.c.is_deleted.is_(False)))
        if existing_count >= 200:
            raise HTTPException(409, "This dossier has reached the 200-file vault limit")
        filename = os.path.basename((file.filename or "document").replace("\\", "/")).strip()
        ext = os.path.splitext(filename)[1].lower()
        if ext not in VAULT_ALLOWED:
            raise HTTPException(415, "Unsupported document type; allowed: PDF, DOCX, XLSX, CSV and TXT")
        content_type = (file.content_type or mimetypes.guess_type(filename)[0] or "application/octet-stream").split(";")[0].strip().lower()
        if content_type not in VAULT_ALLOWED[ext]:
            raise HTTPException(415, "File extension and content type do not match")
        raw = await file.read(VAULT_MAX_BYTES + 1)
        if not raw or len(raw) > VAULT_MAX_BYTES:
            raise HTTPException(413, "File must be between 1 byte and 25 MB")
        if ext == ".pdf" and not raw.startswith(b"%PDF-"):
            raise HTTPException(415, "PDF signature is invalid")
        if ext in {".docx", ".xlsx"}:
            if not raw.startswith(b"PK\x03\x04"):
                raise HTTPException(415, "Office document signature is invalid")
            try:
                with zipfile.ZipFile(io.BytesIO(raw)) as archive:
                    names = set(archive.namelist())
                required = {"[Content_Types].xml", "word/document.xml"} if ext == ".docx" else {"[Content_Types].xml", "xl/workbook.xml"}
                if not required.issubset(names):
                    raise HTTPException(415, "Office document package structure is invalid")
            except zipfile.BadZipFile as exc:
                raise HTTPException(415, "Office document package is invalid") from exc
        if ext in {".csv", ".txt"} and b"\x00" in raw[:8192]:
            raise HTTPException(415, "Binary content is not accepted for text files")
        client, bucket = storage_client()
        file_id = str(uuid.uuid4())
        object_key = f"pharma-vault/{organization_id}/{dossier_id}/{file_id}"
        digest = hashlib.sha256(raw).hexdigest()
        try:
            await run_in_threadpool(client.put_object, Bucket=bucket, Key=object_key, Body=raw,
                                    ContentType=content_type, Metadata={"sha256": digest, "file-id": file_id})
        except Exception as exc:
            log.exception("Private vault upload failed")
            raise HTTPException(502, "Private document storage upload failed") from exc
        try:
            await database.execute(vault_files.insert().values(
                id=file_id, organization_id=organization_id, dossier_id=dossier_id, object_key=object_key,
                filename=filename[:240], content_type=content_type, size_bytes=len(raw), sha256=digest,
                confidentiality=confidentiality, uploaded_by=_uid(user), is_deleted=False))
        except Exception as exc:
            log.exception("Vault metadata insert failed; removing orphaned object")
            try:
                await run_in_threadpool(client.delete_object, Bucket=bucket, Key=object_key)
            except Exception:
                log.exception("Could not clean up orphaned vault object %s", file_id)
            raise HTTPException(500, "Document metadata could not be saved") from exc
        await audit(organization_id, dossier_id, user, "vault_uploaded", f"{file_id} {digest[:12]} {len(raw)} bytes")
        return {"file": {"id": file_id, "filename": filename[:240], "size_bytes": len(raw), "sha256": digest,
                         "confidentiality": confidentiality}, "storage": "private_object_storage"}

    @router.get("/organizations/{organization_id}/dossiers/{dossier_id}/vault/files/{file_id}/download")
    async def download_vault_file(organization_id: str, dossier_id: str, file_id: str, user=Depends(get_current_user)):
        role = await require(organization_id, user)
        await get_dossier(organization_id, dossier_id)
        row = await database.fetch_one(S.select(vault_files).where(
            vault_files.c.id == file_id, vault_files.c.organization_id == organization_id,
            vault_files.c.dossier_id == dossier_id, vault_files.c.is_deleted.is_(False)))
        if not row:
            raise HTTPException(404, "Document not found")
        item = _row(row)
        if item["confidentiality"] == "confidential" and role not in WRITERS:
            raise HTTPException(403, "Writer role is required for confidential documents")
        client, bucket = storage_client()
        try:
            safe_name = re.sub(r"[^A-Za-z0-9._ -]", "_", item["filename"]).strip() or "document"
            url = await run_in_threadpool(client.generate_presigned_url, "get_object",
                                          Params={"Bucket": bucket, "Key": item["object_key"],
                                                  "ResponseContentType": "application/octet-stream",
                                                  "ResponseContentDisposition": f'attachment; filename="{safe_name}"'},
                                          ExpiresIn=120)
        except Exception as exc:
            log.exception("Private vault download URL generation failed")
            raise HTTPException(502, "Could not create a temporary download link") from exc
        await audit(organization_id, dossier_id, user, "vault_download_link", f"{file_id} expires in 120 seconds")
        return {"url": url, "expires_in": 120, "filename": item["filename"], "sha256": item["sha256"]}

    @router.delete("/organizations/{organization_id}/dossiers/{dossier_id}/vault/files/{file_id}")
    async def delete_vault_file(organization_id: str, dossier_id: str, file_id: str, user=Depends(get_current_user)):
        await require(organization_id, user, *WRITERS)
        await get_dossier(organization_id, dossier_id)
        row = await database.fetch_one(S.select(vault_files).where(
            vault_files.c.id == file_id, vault_files.c.organization_id == organization_id,
            vault_files.c.dossier_id == dossier_id, vault_files.c.is_deleted.is_(False)))
        if not row:
            raise HTTPException(404, "Document not found")
        item = _row(row)
        client, bucket = storage_client()
        try:
            await run_in_threadpool(client.delete_object, Bucket=bucket, Key=item["object_key"])
        except Exception as exc:
            log.exception("Private vault object deletion failed")
            raise HTTPException(502, "Could not delete the private document") from exc
        await database.execute(vault_files.update().where(vault_files.c.id == file_id).values(is_deleted=True))
        await audit(organization_id, dossier_id, user, "vault_deleted", file_id)
        return {"deleted": True, "id": file_id}


    def review_out(r, uid):
        d = _row(r)
        return {"id": d["id"], "dossier_id": d["dossier_id"], "version": d["version"], "sha256": d["sha256"], "requested_by": d["requested_by"], "reviewer_id": d["reviewer_id"],
                "status": d["status"], "comment": d["comment"] or "", "created_at": _iso(d["created_at"]), "decided_at": _iso(d["decided_at"]), "mine": d["reviewer_id"] == uid}

    # ----------------------------------------------------------- dossiers
    @router.get("/organizations/{organization_id}/dossiers")
    async def list_dossiers(organization_id: str, user=Depends(get_current_user)):
        await require(organization_id, user)
        rows = await database.fetch_all(S.select(dossiers).where(dossiers.c.organization_id == organization_id).order_by(dossiers.c.updated_at.desc()).limit(200))
        ids = [_row(r)["id"] for r in rows]
        nums = {}
        if ids:
            for r in await database.fetch_all(S.select(versions.c.dossier_id, S.func.max(versions.c.version).label("n")).where(versions.c.dossier_id.in_(ids)).group_by(versions.c.dossier_id)):
                nums[_row(r)["dossier_id"]] = _row(r)["n"]
        return {"items": [{"id": d["id"], "title": d["title"], "project_id": d["project_id"], "latest_version": nums.get(d["id"], 0), "updated_at": _iso(d["updated_at"])} for d in map(_row, rows)]}

    @router.post("/organizations/{organization_id}/dossiers", status_code=201)
    async def create_dossier(organization_id: str, req: DossierCreate, user=Depends(get_current_user)):
        await require(organization_id, user, *WRITERS)
        sections = clean422(clean_sections, req.sections)
        did = str(uuid.uuid4())
        async with database.transaction():
            await database.execute(dossiers.insert().values(id=did, organization_id=organization_id, project_id=req.project_id, title=req.title.strip(), created_by=_uid(user)))
            sha = await insert_version(did, 1, sections, req.note, user)
            await audit(organization_id, did, user, "created", f"version 1 {sha[:12]}")
        return {"id": did, "version": 1, "sha256": sha}

    @router.get("/organizations/{organization_id}/dossiers/{dossier_id}")
    async def dossier_detail(organization_id: str, dossier_id: str, user=Depends(get_current_user)):
        await require(organization_id, user)
        d = await get_dossier(organization_id, dossier_id)
        n = await latest_number(dossier_id)
        vrows = await database.fetch_all(S.select(versions.c.version, versions.c.sha256, versions.c.note, versions.c.created_by, versions.c.created_at)
                                         .where(versions.c.dossier_id == dossier_id).order_by(versions.c.version.desc()))
        rrows = await database.fetch_all(S.select(reviews).where(reviews.c.dossier_id == dossier_id).order_by(reviews.c.created_at.desc()))
        latest = await get_version(dossier_id, n) if n else None
        return {"id": d["id"], "title": d["title"], "project_id": d["project_id"], "latest_version": n,
                "versions": [{**_row(v), "created_at": _iso(_row(v)["created_at"])} for v in vrows],
                "latest": {"version": n, "sha256": latest["sha256"], "integrity_ok": latest["integrity_ok"], "content": latest["content"]} if latest else None,
                "reviews": [review_out(r, _uid(user)) for r in rrows]}

    @router.get("/organizations/{organization_id}/dossiers/{dossier_id}/versions/{version}")
    async def dossier_version(organization_id: str, dossier_id: str, version: int, user=Depends(get_current_user)):
        await require(organization_id, user)
        await get_dossier(organization_id, dossier_id)
        v = await get_version(dossier_id, version)
        return {"version": v["version"], "sha256": v["sha256"], "integrity_ok": v["integrity_ok"], "note": v["note"], "created_at": v["created_at"], "content": v["content"]}

    @router.post("/organizations/{organization_id}/dossiers/{dossier_id}/versions", status_code=201)
    async def add_version(organization_id: str, dossier_id: str, req: VersionAdd, user=Depends(get_current_user)):
        await require(organization_id, user, *WRITERS)
        await get_dossier(organization_id, dossier_id)
        sections = clean422(clean_sections, req.sections)
        async with database.transaction():
            n = await latest_number(dossier_id) + 1
            sha = await insert_version(dossier_id, n, sections, req.note, user)
            await audit(organization_id, dossier_id, user, "version_added", f"version {n} {sha[:12]}")
        return {"version": n, "sha256": sha}

    @router.get("/organizations/{organization_id}/dossiers/{dossier_id}/methods")
    async def dossier_methods(organization_id: str, dossier_id: str, version: int = 0, user=Depends(get_current_user)):
        await require(organization_id, user)
        await get_dossier(organization_id, dossier_id)
        n = version or await latest_number(dossier_id)
        v = await get_version(dossier_id, n)
        secs = v["content"].get("sections") or []
        return {"version": n, "sha256": v["sha256"], "methods": generate_methods(secs), "checklist": miqe_checklist(secs)}

    @router.get("/organizations/{organization_id}/dossiers/{dossier_id}/audit")
    async def dossier_audit(organization_id: str, dossier_id: str, user=Depends(get_current_user)):
        await require(organization_id, user)
        await get_dossier(organization_id, dossier_id)
        rows = await database.fetch_all(S.select(audit_t).where(audit_t.c.organization_id == organization_id, audit_t.c.dossier_id == dossier_id).order_by(audit_t.c.id.desc()).limit(200))
        return {"items": [{"actor_id": _row(r)["actor_id"], "action": _row(r)["action"], "detail": _row(r)["detail"], "at": _iso(_row(r)["created_at"])} for r in rows]}

    # ------------------------------------------------------------ reviews
    @router.post("/organizations/{organization_id}/dossiers/{dossier_id}/reviews", status_code=201)
    async def request_review(organization_id: str, dossier_id: str, req: ReviewRequest, user=Depends(get_current_user)):
        await require(organization_id, user, *WRITERS)
        await get_dossier(organization_id, dossier_id)
        v = await get_version(dossier_id, req.version)
        if req.reviewer_user_id == _uid(user):
            raise HTTPException(422, "You cannot review your own request")
        await require(organization_id, {"id": req.reviewer_user_id}, *WRITERS)  # reviewer must be a member who can write
        rid = str(uuid.uuid4())
        async with database.transaction():
            await database.execute(reviews.insert().values(id=rid, dossier_id=dossier_id, organization_id=organization_id, version=req.version, sha256=v["sha256"],
                                                           requested_by=_uid(user), reviewer_id=req.reviewer_user_id, status="requested"))
            await audit(organization_id, dossier_id, user, "review_requested", f"version {req.version} -> user {req.reviewer_user_id}")
            await notify(organization_id, req.reviewer_user_id, user, "review_requested", "Scientific review requested", f"Dossier version {req.version} is waiting for your review.", "dossier", dossier_id)
        return {"id": rid, "status": "requested", "sha256": v["sha256"]}

    @router.get("/organizations/{organization_id}/reviews/pending")
    async def pending_reviews(organization_id: str, user=Depends(get_current_user)):
        await require(organization_id, user)
        rows = await database.fetch_all(S.select(reviews).where(reviews.c.organization_id == organization_id, reviews.c.reviewer_id == _uid(user), reviews.c.status == "requested"))
        return {"items": [review_out(r, _uid(user)) for r in rows]}

    @router.post("/organizations/{organization_id}/reviews/{review_id}/decision")
    async def decide_review(organization_id: str, review_id: str, req: ReviewDecision, user=Depends(get_current_user)):
        await require(organization_id, user, *WRITERS)
        if req.status not in ("approved", "changes_requested"):
            raise HTTPException(422, "Decision must be approved or changes_requested")
        row = await database.fetch_one(S.select(reviews).where(reviews.c.id == review_id, reviews.c.organization_id == organization_id))
        if not row:
            raise HTTPException(404, "Review not found")
        r = _row(row)
        if r["reviewer_id"] != _uid(user):
            raise HTTPException(403, "Only the assigned reviewer can decide")
        if r["status"] != "requested":
            raise HTTPException(409, "This review has already been decided")
        v = await get_version(r["dossier_id"], r["version"])
        if v["sha256"] != r["sha256"] or not v["integrity_ok"]:
            raise HTTPException(409, "The reviewed version no longer matches its recorded hash")
        async with database.transaction():
            await database.execute(reviews.update().where(reviews.c.id == review_id).values(status=req.status, comment=req.comment.strip(), decided_at=datetime.now(timezone.utc)))
            await audit(organization_id, r["dossier_id"], user, "review_" + req.status, f"version {r['version']}")
            await notify(organization_id, r["requested_by"], user, "review_decision", "Scientific review updated", "Your dossier review received a decision: " + req.status.replace("_", " ") + ".", "dossier", r["dossier_id"])
        return {"status": req.status, "version": r["version"], "sha256": r["sha256"]}

    # --------------------------------------------------------- challenges
    def parse_close(text):
        if not text:
            return None
        try:
            dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
        except ValueError as exc:
            raise HTTPException(422, "closes_at must be an ISO date-time") from exc
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)

    def challenge_out(c, with_config=False):
        d = _row(c)
        cfg = json.loads(d["config"])
        out = {"id": d["id"], "title": d["title"], "description": d["description"] or "", "kind": d["kind"], "rubric": rubric(d["kind"]), "created_at": _iso(d["created_at"]),
               "closes_at": _iso(d["closes_at"]), "open": d["closes_at"] is None or d["closes_at"] > datetime.now(timezone.utc)}
        out["task"] = {"protein": cfg.get("protein"), "forbidden_sites": cfg.get("forbidden_sites"), "gc_min": cfg.get("gc_min"), "gc_max": cfg.get("gc_max")} if d["kind"] == "codon" else \
                      {"n_references": len(cfg.get("references", [])), "min_epitopes": cfg.get("min_epitopes"), "max_epitopes": cfg.get("max_epitopes"), "length_max": cfg.get("length_max"),
                       "references": cfg.get("references")}
        return out

    @router.get("/organizations/{organization_id}/challenges")
    async def list_challenges(organization_id: str, user=Depends(get_current_user)):
        await require(organization_id, user)
        rows = await database.fetch_all(S.select(challenges).where(challenges.c.organization_id == organization_id).order_by(challenges.c.created_at.desc()).limit(100))
        return {"items": [challenge_out(r) for r in rows]}

    @router.post("/organizations/{organization_id}/challenges", status_code=201)
    async def create_challenge(organization_id: str, req: ChallengeCreate, user=Depends(get_current_user)):
        await require(organization_id, user, *MANAGERS)
        cfg = clean422(validate_challenge_config, req.kind, req.config)
        cid = str(uuid.uuid4())
        await database.execute(challenges.insert().values(id=cid, organization_id=organization_id, title=req.title.strip(), description=req.description.strip(), kind=req.kind,
                                                          config=json.dumps(cfg), created_by=_uid(user), closes_at=parse_close(req.closes_at)))
        return {"id": cid}

    async def get_challenge(org, cid):
        row = await database.fetch_one(S.select(challenges).where(challenges.c.id == cid, challenges.c.organization_id == org))
        if not row:
            raise HTTPException(404, "Challenge not found")
        return row

    @router.post("/organizations/{organization_id}/challenges/{challenge_id}/submit", status_code=201)
    async def submit_challenge(organization_id: str, challenge_id: str, req: Submit, user=Depends(get_current_user)):
        await require(organization_id, user, *WRITERS)
        row = await get_challenge(organization_id, challenge_id)
        c = _row(row)
        if c["closes_at"] is not None and c["closes_at"] <= datetime.now(timezone.utc):
            raise HTTPException(409, "This challenge is closed")
        mine = await database.fetch_one(S.select(S.func.count().label("n")).where(submissions.c.challenge_id == challenge_id, submissions.c.user_id == _uid(user)))
        if mine and (_row(mine)["n"] or 0) >= 30:
            raise HTTPException(429, "Submission limit reached for this challenge")
        result = await run_in_threadpool(clean422, score_submission, c["kind"], json.loads(c["config"]), req.payload)
        await database.execute(submissions.insert().values(id=str(uuid.uuid4()), challenge_id=challenge_id, user_id=_uid(user), label=req.label.strip(), score=float(result["score"]),
                                                           valid=bool(result["valid"]), details=json.dumps(result)))
        return result

    @router.get("/organizations/{organization_id}/challenges/{challenge_id}/leaderboard")
    async def challenge_leaderboard(organization_id: str, challenge_id: str, user=Depends(get_current_user)):
        await require(organization_id, user)
        await get_challenge(organization_id, challenge_id)
        rows = await database.fetch_all(S.select(submissions).where(submissions.c.challenge_id == challenge_id, submissions.c.valid == True).limit(3000))  # noqa: E712
        data = [{"user_id": _row(r)["user_id"], "label": _row(r)["label"], "score": _row(r)["score"], "ts": _row(r)["created_at"].timestamp()} for r in rows]
        board = leaderboard(data)
        me = _uid(user)
        return {"items": [{"rank": b["rank"], "label": b["label"], "score": b["score"], "mine": b["user_id"] == me} for b in board], "n_participants": len({d["user_id"] for d in data})}

    # ------------------------------------------------- trial landscape
    @router.post("/workspace/landscape")
    async def landscape(req: Landscape, user=Depends(get_current_user)):
        egress.CURRENT_USER.set(user)
        try:
            return await egress.run_external(trial_landscape, "ClinicalTrials.gov", "landscape", (req.condition, req.intervention, req.term))
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except LookupError as exc:
            raise HTTPException(404, str(exc)) from exc
        except RuntimeError as exc:
            raise HTTPException(502, str(exc)) from exc


    # ------------------------------------------------------- R&D management dashboard
    @router.get("/organizations/{organization_id}/dashboard")
    async def organization_dashboard(organization_id: str, user=Depends(get_current_user)):
        await require(organization_id, user)
        dossier_rows = await database.fetch_all(
            S.select(dossiers.c.id, dossiers.c.title, dossiers.c.updated_at)
            .where(dossiers.c.organization_id == organization_id)
            .order_by(dossiers.c.updated_at.desc()).limit(500)
        )
        action_rows = await database.fetch_all(
            S.select(actions).where(actions.c.organization_id == organization_id)
            .order_by(actions.c.created_at.desc()).limit(1000)
        )
        review_rows = await database.fetch_all(
            S.select(reviews).where(reviews.c.organization_id == organization_id)
            .order_by(reviews.c.created_at.desc()).limit(1000)
        )
        action_items = [action_out(r) for r in action_rows]
        today = datetime.now(timezone.utc).date()
        status_counts = {key: 0 for key in ("open", "in_progress", "blocked", "completed", "cancelled")}
        priority_counts = {key: 0 for key in ("low", "normal", "high", "critical")}
        overdue = 0
        for item in action_items:
            if item["status"] in status_counts:
                status_counts[item["status"]] += 1
            if item["priority"] in priority_counts:
                priority_counts[item["priority"]] += 1
            if item["due_date"] and item["status"] not in ("completed", "cancelled") and item["due_date"] < today.isoformat():
                overdue += 1
        review_items = [_row(r) for r in review_rows]
        return {
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "dossiers": {"total": len(dossier_rows), "recent": [
                {"id": _row(r)["id"], "title": _row(r)["title"], "updated_at": _iso(_row(r)["updated_at"])}
                for r in dossier_rows[:8]
            ]},
            "actions": {"total": len(action_items), "by_status": status_counts, "by_priority": priority_counts,
                        "overdue": overdue, "recent": action_items[:8]},
            "reviews": {"total": len(review_items), "pending": sum(1 for item in review_items if item["status"] == "requested"),
                        "approved": sum(1 for item in review_items if item["status"] == "approved"),
                        "changes_requested": sum(1 for item in review_items if item["status"] == "changes_requested")},
            "interpretation": "Operational workflow metrics only. These counts do not measure scientific validity, clinical efficacy, safety, regulatory readiness or probability of success.",
        }

    # ------------------------------------------------------- R&D action tracker
    def action_out(row):
        d = _row(row)
        d["created_at"] = _iso(d.get("created_at"))
        d["completed_at"] = _iso(d.get("completed_at"))
        d["due_date"] = d["due_date"].isoformat() if d.get("due_date") else None
        return d

    @router.get("/organizations/{organization_id}/actions")
    async def list_actions(organization_id: str, dossier_id: Optional[str] = None, user=Depends(get_current_user)):
        await require(organization_id, user)
        query = S.select(actions).where(actions.c.organization_id == organization_id)
        if dossier_id:
            query = query.where(actions.c.dossier_id == dossier_id)
        rows = await database.fetch_all(query.order_by(actions.c.due_date.asc().nullslast(), actions.c.created_at.desc()).limit(500))
        return {"items": [action_out(r) for r in rows]}

    @router.post("/organizations/{organization_id}/actions", status_code=201)
    async def create_action(organization_id: str, req: ActionCreate, user=Depends(get_current_user)):
        await require(organization_id, user, *WRITERS)
        if req.priority not in ("low", "normal", "high", "critical"):
            raise HTTPException(422, "Priority must be low, normal, high or critical")
        await require(organization_id, {"id": req.assignee_user_id}, *WRITERS)
        if req.dossier_id:
            await get_dossier(organization_id, req.dossier_id)
        due = None
        if req.due_date:
            try:
                due = datetime.strptime(req.due_date, "%Y-%m-%d").date()
            except ValueError as exc:
                raise HTTPException(422, "due_date must use YYYY-MM-DD") from exc
        aid = str(uuid.uuid4())
        await database.execute(actions.insert().values(
            id=aid, organization_id=organization_id, dossier_id=req.dossier_id,
            title=req.title.strip(), description=req.description.strip(),
            assignee_id=req.assignee_user_id, created_by=_uid(user),
            priority=req.priority, status="open", due_date=due,
        ))
        await audit(organization_id, req.dossier_id, user, "action_created", f"{aid}: assigned to {req.assignee_user_id}")
        await notify(organization_id, req.assignee_user_id, user, "task_assigned", "New task assigned", req.title.strip(), "action", aid)
        row = await database.fetch_one(S.select(actions).where(actions.c.id == aid))
        return action_out(row)

    @router.patch("/organizations/{organization_id}/actions/{action_id}")
    async def update_action(organization_id: str, action_id: str, req: ActionUpdate, user=Depends(get_current_user)):
        role = await require(organization_id, user, *WRITERS)
        row = await database.fetch_one(S.select(actions).where(actions.c.id == action_id, actions.c.organization_id == organization_id))
        if not row:
            raise HTTPException(404, "Action item not found")
        item = _row(row)
        if req.status not in ("open", "in_progress", "blocked", "completed", "cancelled"):
            raise HTTPException(422, "Invalid action status")
        if role not in MANAGERS and item["assignee_id"] != _uid(user) and item["created_by"] != _uid(user):
            raise HTTPException(403, "Only the assignee, creator or organization manager can update this action")
        completed_at = datetime.now(timezone.utc) if req.status == "completed" else None
        await database.execute(actions.update().where(actions.c.id == action_id).values(status=req.status, completed_at=completed_at))
        await audit(organization_id, item.get("dossier_id"), user, "action_" + req.status, action_id)
        updated = await database.fetch_one(S.select(actions).where(actions.c.id == action_id))
        return action_out(updated)

"""Private object-storage contract for RNA-seq FASTQ inputs.

This module creates short-lived S3-compatible upload URLs and verifies uploaded
objects. It never accepts a user-supplied bucket, object key, filesystem path,
or remote URL. Storage is disabled until explicit private-bucket configuration
is provided by the deployment environment.
"""
from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import tempfile
import uuid
from pathlib import Path
from dataclasses import dataclass
from typing import Any

class StorageTransferInterrupted(RuntimeError):
    def __init__(self, control_reason: str):
        super().__init__("worker_input_staging_interrupted")
        self.control_reason = control_reason


MAX_FASTQ_BYTES = 2 * 1024 * 1024 * 1024
MAX_URL_TTL_SECONDS = 900
_SHA256_RE = re.compile(r"^[a-f0-9]{64}$")
_FASTQ_NAME_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,119}\.fastq\.gz$", re.IGNORECASE)


@dataclass(frozen=True)
class StorageConfig:
    bucket: str
    region: str
    endpoint_url: str | None = None
    address_style: str = "path"
    access_key_id: str | None = None
    secret_access_key: str | None = None
    session_token: str | None = None

    @classmethod
    def from_env(cls, environ: dict[str, str] | None = None) -> "StorageConfig":
        import os
        env = environ if environ is not None else os.environ
        bucket = env.get("RNASEQ_S3_BUCKET", "").strip()
        region = env.get("RNASEQ_S3_REGION", "").strip()
        if not bucket or not region:
            raise RuntimeError("Private RNA-seq object storage is not configured.")
        style = env.get("RNASEQ_S3_ADDRESSING_STYLE", "path").strip().lower()
        if style not in {"path", "virtual"}:
            raise RuntimeError("Unsupported S3 addressing style.")
        access_key = env.get("RNASEQ_S3_ACCESS_KEY_ID", "").strip() or None
        secret_key = env.get("RNASEQ_S3_SECRET_ACCESS_KEY", "").strip() or None
        session_token = env.get("RNASEQ_S3_SESSION_TOKEN", "").strip() or None
        if bool(access_key) != bool(secret_key):
            raise RuntimeError("Both RNA-seq S3 access-key and secret-key values are required together.")
        return cls(bucket=bucket, region=region,
                   endpoint_url=env.get("RNASEQ_S3_ENDPOINT_URL", "").strip() or None,
                   address_style=style, access_key_id=access_key,
                   secret_access_key=secret_key, session_token=session_token)


def validate_fastq_name(filename: Any) -> str:
    name = str(filename or "").strip()
    if not _FASTQ_NAME_RE.fullmatch(name) or "/" in name or "\\" in name or ".." in name:
        raise ValueError("Use a simple .fastq.gz filename without directories or traversal.")
    return name


def validate_upload_declaration(filename: Any, size_bytes: Any,
                                sha256_hex: Any) -> tuple[str, int, str]:
    name = validate_fastq_name(filename)
    if isinstance(size_bytes, bool):
        raise ValueError("Invalid FASTQ size.")
    try:
        size = int(size_bytes)
    except (TypeError, ValueError):
        raise ValueError("Invalid FASTQ size.") from None
    if size < 1 or size > MAX_FASTQ_BYTES:
        raise ValueError("FASTQ file must be between 1 byte and 2 GiB.")
    digest = str(sha256_hex or "").strip().lower()
    if not _SHA256_RE.fullmatch(digest):
        raise ValueError("A valid SHA-256 checksum is required.")
    return name, size, digest


def make_object_key(job_id: str, upload_id: str | None = None) -> str:
    """Return a server-generated opaque key; never incorporate a user filename."""
    try:
        job = str(uuid.UUID(str(job_id)))
    except (ValueError, TypeError, AttributeError):
        raise ValueError("Invalid job identifier.") from None
    opaque = str(uuid.UUID(str(upload_id))) if upload_id else str(uuid.uuid4())
    return f"rnaseq/v1/jobs/{job}/inputs/{opaque}.fastq.gz"


def _client(config: StorageConfig):
    try:
        import boto3
        from botocore.config import Config
    except ImportError as exc:  # pragma: no cover - deployment dependency
        raise RuntimeError("boto3 is required for private object storage.") from exc
    return boto3.client(
        "s3", region_name=config.region, endpoint_url=config.endpoint_url,
        config=Config(s3={"addressing_style": config.address_style}),
        aws_access_key_id=config.access_key_id,
        aws_secret_access_key=config.secret_access_key,
        aws_session_token=config.session_token,
    )


def create_upload_url(config: StorageConfig, *, job_id: str, filename: str,
                      size_bytes: int, sha256_hex: str,
                      ttl_seconds: int = 600) -> dict:
    name, size, digest = validate_upload_declaration(filename, size_bytes, sha256_hex)
    if not 60 <= int(ttl_seconds) <= MAX_URL_TTL_SECONDS:
        raise ValueError("Upload URL lifetime must be between 60 and 900 seconds.")
    key = make_object_key(job_id)
    client = _client(config)
    params = {
        "Bucket": config.bucket, "Key": key, "ContentType": "application/gzip",
        "ContentLength": size, "Metadata": {"sha256": digest},
        "ChecksumSHA256": base64.b64encode(bytes.fromhex(digest)).decode("ascii"),
        "ServerSideEncryption": "AES256",
    }
    url = client.generate_presigned_url(
        "put_object", Params=params, ExpiresIn=int(ttl_seconds), HttpMethod="PUT"
    )
    return {
        "upload_id": key.rsplit("/", 1)[-1].removesuffix(".fastq.gz"),
        "object_key": key, "upload_url": url, "method": "PUT",
        "required_headers": {
            "Content-Type": "application/gzip",
            "x-amz-meta-sha256": digest,
            "x-amz-checksum-sha256": base64.b64encode(bytes.fromhex(digest)).decode("ascii"),
            "x-amz-server-side-encryption": "AES256",
        },
        "declared_size_bytes": size, "declared_sha256": digest,
        "original_filename": name,
        "expires_in_seconds": int(ttl_seconds),
    }


def verify_uploaded_object(config: StorageConfig, *, object_key: str,
                           expected_size: int, expected_sha256: str) -> dict:
    """Verify ownership-independent key shape, size, metadata and gzip magic."""
    if not re.fullmatch(
        r"rnaseq/v1/jobs/[0-9a-f-]{36}/inputs/[0-9a-f-]{36}\.fastq\.gz",
        str(object_key or ""),
    ):
        raise ValueError("Invalid private object key.")
    if not _SHA256_RE.fullmatch(str(expected_sha256 or "").lower()):
        raise ValueError("Invalid expected checksum.")
    if isinstance(expected_size, bool) or not 1 <= int(expected_size) <= MAX_FASTQ_BYTES:
        raise ValueError("Invalid expected object size.")
    client = _client(config)
    head = client.head_object(Bucket=config.bucket, Key=object_key, ChecksumMode="ENABLED")
    actual_size = int(head.get("ContentLength", -1))
    metadata = head.get("Metadata") or {}
    if actual_size != int(expected_size):
        raise ValueError("Uploaded object size does not match the declaration.")
    expected_checksum = base64.b64encode(bytes.fromhex(str(expected_sha256).lower())).decode("ascii")
    if str(metadata.get("sha256", "")).lower() != str(expected_sha256).lower():
        raise ValueError("Uploaded object checksum metadata does not match.")
    if head.get("ChecksumSHA256") != expected_checksum:
        raise ValueError("Object-store SHA-256 checksum does not match the declared file checksum.")
    if head.get("ServerSideEncryption") not in {"AES256", "aws:kms"}:
        raise ValueError("Uploaded object is not encrypted at rest.")
    sample = client.get_object(Bucket=config.bucket, Key=object_key, Range="bytes=0-1")
    magic = sample["Body"].read(2)
    if magic != b"\x1f\x8b":
        raise ValueError("Uploaded object is not a gzip stream.")
    return {"object_key": object_key, "size_bytes": actual_size,
            "sha256": str(expected_sha256).lower(), "gzip_header_valid": True,
            "server_side_encrypted": True}



def download_verified_object(config: StorageConfig, *, object_key: str,
                             destination: str | Path, expected_size: int,
                             expected_sha256: str,
                             control_check=None) -> dict:
    """Stream one verified object into a fresh worker directory and re-check bytes."""
    if not re.fullmatch(
        r"rnaseq/v1/jobs/[0-9a-f-]{36}/inputs/[0-9a-f-]{36}\.fastq\.gz",
        str(object_key or ""),
    ):
        raise ValueError("Invalid private object key.")
    if isinstance(expected_size, bool) or not 1 <= int(expected_size) <= MAX_FASTQ_BYTES:
        raise ValueError("Invalid expected object size.")
    digest_expected = str(expected_sha256 or "").lower()
    if not _SHA256_RE.fullmatch(digest_expected):
        raise ValueError("Invalid expected checksum.")
    target = Path(destination)
    validate_fastq_name(target.name)
    parent = target.parent.resolve()
    target = parent / target.name
    if not parent.is_dir() or target.exists():
        raise ValueError("Worker input directory must exist and destination must be new.")
    client = _client(config)
    response = client.get_object(Bucket=config.bucket, Key=object_key)
    body = response.get("Body")
    if body is None:
        raise ValueError("Object storage returned no file body.")
    fd, temporary_name = tempfile.mkstemp(prefix=".rnaseq-", suffix=".part", dir=str(parent))
    os.close(fd)
    temporary = Path(temporary_name)
    digest = hashlib.sha256()
    size = 0
    prefix = b""
    try:
        with temporary.open("wb") as output:
            while True:
                if control_check:
                    reason = control_check()
                    if reason:
                        raise StorageTransferInterrupted(reason)
                chunk = body.read(1024 * 1024)
                if not chunk:
                    break
                size += len(chunk)
                if size > int(expected_size) or size > MAX_FASTQ_BYTES:
                    raise ValueError("Downloaded FASTQ exceeds its declared size.")
                if len(prefix) < 2:
                    prefix += chunk[:2 - len(prefix)]
                digest.update(chunk)
                output.write(chunk)
            output.flush()
            os.fsync(output.fileno())
        if size != int(expected_size):
            raise ValueError("Downloaded FASTQ size does not match its declaration.")
        if prefix != b"\x1f\x8b":
            raise ValueError("Downloaded object is not a gzip stream.")
        actual_digest = digest.hexdigest()
        if actual_digest != digest_expected:
            raise ValueError("Downloaded FASTQ checksum does not match its declaration.")
        os.replace(temporary, target)
        return {"path": str(target), "size_bytes": size, "sha256": actual_digest,
                "gzip_header_valid": True}
    except Exception:
        temporary.unlink(missing_ok=True)
        raise
    finally:
        close = getattr(body, "close", None)
        if callable(close):
            close()


def create_output_download_links(config: StorageConfig, *, job_id: str,
                                 attempt_number: int, provenance_object_key: str,
                                 ttl_seconds: int = 300) -> dict:
    """Return short-lived links for a bounded, owner-authorized output manifest."""
    try:
        normalized_job = str(uuid.UUID(str(job_id)))
    except (ValueError, TypeError, AttributeError):
        raise ValueError("Invalid RNA-seq job identifier.") from None
    if isinstance(attempt_number, bool) or int(attempt_number) < 1:
        raise ValueError("Invalid RNA-seq attempt number.")
    if not 60 <= int(ttl_seconds) <= 900:
        raise ValueError("Output link lifetime must be between 60 and 900 seconds.")
    prefix = f"rnaseq/v1/jobs/{normalized_job}/outputs/attempt-{int(attempt_number)}"
    expected_key = f"{prefix}/provenance.json"
    if str(provenance_object_key or "") != expected_key:
        raise ValueError("Invalid private output manifest reference.")
    client = _client(config)
    response = client.get_object(Bucket=config.bucket, Key=expected_key)
    body = response.get("Body")
    if body is None:
        raise ValueError("Output manifest is unavailable.")
    try:
        raw = body.read(1_000_001)
        if len(raw) > 1_000_000:
            raise ValueError("Output manifest exceeds the supported size.")
    finally:
        close = getattr(body, "close", None)
        if callable(close):
            close()
    try:
        manifest = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise ValueError("Output manifest is invalid.") from None
    if (not isinstance(manifest, dict) or manifest.get("schema_version") != 1
            or manifest.get("job_id") != normalized_job
            or manifest.get("attempt") != int(attempt_number)
            or not isinstance(manifest.get("files"), list)
            or len(manifest["files"]) > 1000):
        raise ValueError("Output manifest does not match this job attempt.")
    links = []
    for item in manifest["files"]:
        if not isinstance(item, dict):
            raise ValueError("Output manifest entry is invalid.")
        relative = str(item.get("path") or "")
        key = str(item.get("object_key") or "")
        parts = relative.split("/")
        if (not relative or relative.startswith("/") or any(p in {"", ".", ".."} for p in parts)
                or len(relative) > 240 or key != f"{prefix}/{relative}"):
            raise ValueError("Output manifest contains an unsafe path.")
        suffix = Path(relative).suffix.lower()
        if suffix not in {".csv", ".tsv", ".txt", ".json", ".html", ".htm", ".pdf",
                          ".png", ".svg", ".zip", ".gz", ".sf", ".rds", ".yaml",
                          ".yml", ".md", ".log"}:
            raise ValueError("Output manifest contains a disallowed file type.")
        size = item.get("size_bytes")
        digest = str(item.get("sha256") or "")
        if (isinstance(size, bool) or not isinstance(size, int) or size < 0
                or size > 5 * 1024**3 or not _SHA256_RE.fullmatch(digest)):
            raise ValueError("Output manifest file metadata is invalid.")
        url = client.generate_presigned_url(
            "get_object",
            Params={"Bucket": config.bucket, "Key": key,
                    "ResponseContentDisposition": "attachment"},
            ExpiresIn=int(ttl_seconds),
        )
        links.append({"path": relative, "size_bytes": size, "sha256": digest,
                      "content_type": str(item.get("content_type") or "application/octet-stream"),
                      "download_url": url, "expires_in_seconds": int(ttl_seconds)})
    return {"job_id": normalized_job, "attempt": int(attempt_number),
            "files": links, "count": len(links), "expires_in_seconds": int(ttl_seconds)}

"""Pure, deterministic RNA-seq job state and authorization helpers.

This module is a contract layer for the future isolated worker. It does not enqueue,
execute, persist, or authorize jobs by itself; callers must enforce owner predicates
in the database and use atomic conditional updates for every transition.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
import re
import uuid

STATES = frozenset({
    "queued", "claimed", "running", "cancelling",
    "succeeded", "failed", "cancelled",
})
TERMINAL = frozenset({"succeeded", "failed", "cancelled"})
TRANSITIONS = {
    "queued": frozenset({"claimed", "cancelled"}),
    "claimed": frozenset({"running", "queued", "cancelling", "failed"}),
    "running": frozenset({"succeeded", "failed", "cancelling"}),
    "cancelling": frozenset({"cancelled", "failed"}),
    "succeeded": frozenset(),
    "failed": frozenset(),
    "cancelled": frozenset(),
}
JOB_ID_RE = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")


def new_job_id() -> str:
    """Return an opaque UUID suitable as a public job identifier."""
    return str(uuid.uuid4())


def validate_job_id(value: Any) -> str:
    job_id = str(value or "").strip().lower()
    if not JOB_ID_RE.fullmatch(job_id):
        raise ValueError("Invalid RNA-seq job identifier.")
    return job_id


def validate_owner_id(value: Any) -> int:
    """Reject missing, boolean, zero, negative, and non-integer account IDs."""
    if isinstance(value, bool):
        raise ValueError("An authenticated owner is required.")
    try:
        owner_id = int(value)
    except (TypeError, ValueError):
        raise ValueError("An authenticated owner is required.") from None
    if owner_id <= 0 or str(value).strip() != str(owner_id):
        raise ValueError("An authenticated owner is required.")
    return owner_id


def transition(current: str, target: str) -> str:
    """Validate a state transition; persistence must still use compare-and-set."""
    if current not in STATES or target not in STATES:
        raise ValueError("Unknown RNA-seq job state.")
    if target not in TRANSITIONS[current]:
        raise ValueError(f"Transition from {current} to {target} is not allowed.")
    return target


def lease_is_expired(lease_expires_at: datetime, *, now: datetime | None = None) -> bool:
    """Compare timezone-aware timestamps; naive timestamps are rejected."""
    if not isinstance(lease_expires_at, datetime) or lease_expires_at.tzinfo is None:
        raise ValueError("Lease timestamps must be timezone-aware.")
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        raise ValueError("Current time must be timezone-aware.")
    return lease_expires_at <= current


def public_job_view(row: dict, authenticated_owner_id: Any) -> dict:
    """Build an allowlisted job response only after verifying ownership.

    The caller must fetch the row with an owner-scoped query too; this helper is
    defense-in-depth and must never replace database authorization predicates.
    """
    owner_id = validate_owner_id(authenticated_owner_id)
    if not isinstance(row, dict) or validate_owner_id(row.get("owner_user_id")) != owner_id:
        raise PermissionError("RNA-seq job not found.")
    if row.get("status") not in STATES:
        raise ValueError("Stored RNA-seq job has an unknown state.")
    allowed = (
        "id", "status", "created_at", "updated_at", "started_at", "finished_at",
        "attempt_count", "progress_label", "error_code",
    )
    return {key: row[key] for key in allowed if key in row}

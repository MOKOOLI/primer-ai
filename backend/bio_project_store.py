"""Pure helpers for bounded, integrity-checked BioAIFlow project dossiers."""
from __future__ import annotations

import hashlib
import json
from typing import Any

MAX_DOSSIER_BYTES = 1_500_000


def serialize_dossier(dossier: Any) -> tuple[str, str]:
    """Validate, canonicalize and hash a JSON dossier before persistence."""
    if not isinstance(dossier, dict):
        raise ValueError("A dossier object is required.")
    try:
        encoded = json.dumps(dossier, sort_keys=True, separators=(",", ":"),
                             ensure_ascii=False, allow_nan=False)
    except (TypeError, ValueError) as exc:
        raise ValueError("Dossier must contain finite, JSON-serializable values only.") from exc
    if len(encoded.encode("utf-8")) > MAX_DOSSIER_BYTES:
        raise ValueError("Research dossier exceeds the 1.5 MB storage limit.")
    return encoded, hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def decode_dossier(encoded: str, expected_hash: str) -> tuple[dict, bool]:
    """Decode stored content and report whether its canonical stored bytes match the hash."""
    parsed = json.loads(encoded)
    if not isinstance(parsed, dict):
        raise ValueError("Stored dossier is not a JSON object.")
    actual_hash = hashlib.sha256(encoded.encode("utf-8")).hexdigest()
    return parsed, actual_hash == expected_hash

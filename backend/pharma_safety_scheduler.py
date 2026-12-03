"""Render Cron entrypoint for opt-in BioAIFlow pharmaceutical monitoring."""
from __future__ import annotations

import ipaddress
import os
import sys
from urllib.parse import urlsplit

import requests


def _validated_api_base_url(raw_url: str) -> str | None:
    """Accept only an unambiguous HTTPS origin; reject credentials and URL suffixes."""
    candidate = raw_url.strip().rstrip("/")
    if not candidate or any(char.isspace() for char in candidate):
        return None
    try:
        parsed = urlsplit(candidate)
        hostname = parsed.hostname
        port = parsed.port
        if (
            parsed.scheme.lower() != "https"
            or not parsed.netloc
            or not hostname
            or parsed.username is not None
            or parsed.password is not None
            or parsed.path not in ("", "/")
            or parsed.query
            or parsed.fragment
            or port not in (None, 443)
            or "." not in hostname
        ):
            return None
        # The worker is configured for a public API origin, never a literal IP.
        try:
            ipaddress.ip_address(hostname)
            return None
        except ValueError:
            pass
        return f"https://{parsed.netloc}"
    except ValueError:
        return None


def _valid_scheduler_payload(payload: object) -> bool:
    """Validate the small, stable contract returned by the internal scheduler API."""
    if not isinstance(payload, dict) or payload.get("status") not in ("completed", "partial"):
        return False
    run_id = payload.get("run_id")
    users_due = payload.get("users_due")
    users_checked = payload.get("users_checked")
    # bool is an int subclass in Python, but is not a valid counter or run ID.
    return (
        isinstance(run_id, int) and not isinstance(run_id, bool) and run_id > 0
        and isinstance(users_due, int) and not isinstance(users_due, bool) and users_due >= 0
        and isinstance(users_checked, int) and not isinstance(users_checked, bool)
        and 0 <= users_checked <= users_due
    )


def main() -> int:
    base_url = _validated_api_base_url(os.getenv("BIOAIFLOW_API_URL", ""))
    secret = os.getenv("PHARMA_SCHEDULER_SECRET", "")
    if not base_url or not secret:
        print(
            "BIOAIFLOW_API_URL (valid HTTPS origin) and PHARMA_SCHEDULER_SECRET are required",
            file=sys.stderr,
        )
        return 2
    try:
        response = requests.post(
            f"{base_url}/pharma/alerts/internal/scheduler/run",
            headers={"X-Pharma-Scheduler-Token": secret, "Accept": "application/json"},
            timeout=(10, 900),
            # Never forward the scheduler credential through an HTTP redirect.
            allow_redirects=False,
        )
        # raise_for_status() does not reject 3xx responses. Require a final 2xx
        # response explicitly because redirects are intentionally not followed.
        if not 200 <= response.status_code < 300:
            print("pharma_scheduler_failed error=UnexpectedHTTPStatus", file=sys.stderr)
            return 1
        payload = response.json()
        if not _valid_scheduler_payload(payload):
            print("pharma_scheduler_failed error=InvalidResponseShape", file=sys.stderr)
            return 1
        print(
            "pharma_scheduler",
            f"status={payload['status']}",
            f"users_due={payload['users_due']}",
            f"users_checked={payload['users_checked']}",
            f"run_id={payload['run_id']}",
        )
        return 0
    except (requests.RequestException, ValueError) as exc:
        # Do not print request headers, environment values, or upstream response bodies.
        print(f"pharma_scheduler_failed error={exc.__class__.__name__}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

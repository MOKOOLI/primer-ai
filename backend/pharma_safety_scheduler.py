"""Render Cron entrypoint for opt-in BioAIFlow pharmaceutical monitoring."""
from __future__ import annotations

import os
import sys

import requests


def main() -> int:
    base_url = os.getenv("BIOAIFLOW_API_URL", "").strip().rstrip("/")
    secret = os.getenv("PHARMA_SCHEDULER_SECRET", "")
    if not base_url.startswith("https://") or not secret:
        print("BIOAIFLOW_API_URL (HTTPS) and PHARMA_SCHEDULER_SECRET are required", file=sys.stderr)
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
        if not isinstance(payload, dict):
            print("pharma_scheduler_failed error=InvalidResponseShape", file=sys.stderr)
            return 1
        print(
            "pharma_scheduler",
            f"status={payload.get('status')}",
            f"users_due={payload.get('users_due')}",
            f"users_checked={payload.get('users_checked')}",
            f"run_id={payload.get('run_id')}",
        )
        return 0 if payload.get("status") in ("completed", "partial") else 1
    except (requests.RequestException, ValueError) as exc:
        # Do not print request headers, environment values, or upstream response bodies.
        print(f"pharma_scheduler_failed error={exc.__class__.__name__}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

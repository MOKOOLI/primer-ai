"""Best-effort, secret-safe GitHub Actions heartbeat reporter."""
from __future__ import annotations

import os
import re
import sys
from urllib.parse import urlsplit

import requests


def main() -> int:
    raw = os.getenv("BIOAIFLOW_API_URL", "").strip().rstrip("/")
    run_id = os.getenv("GITHUB_RUN_ID", "")
    attempt = os.getenv("GITHUB_RUN_ATTEMPT", "1")
    event = os.getenv("WORKFLOW_HEARTBEAT_EVENT", "")
    trigger_event = os.getenv("GITHUB_EVENT_NAME", "unknown")
    conclusion = os.getenv("WORKFLOW_HEARTBEAT_CONCLUSION", "")
    secret = os.getenv("PHARMA_SCHEDULER_SECRET", "")
    try:
        parsed = urlsplit(raw)
        if (parsed.scheme != "https" or parsed.hostname != "primer-ai.onrender.com"
                or parsed.path not in ("", "/") or parsed.query or parsed.fragment
                or parsed.username or parsed.password or parsed.port not in (None, 443)):
            raise ValueError("invalid_api_origin")
        if not re.fullmatch(r"[0-9]{1,24}", run_id) or not re.fullmatch(r"[1-9][0-9]{0,2}", attempt):
            raise ValueError("invalid_workflow_identity")
        if event not in ("started", "completed") or not secret:
            raise ValueError("missing_heartbeat_configuration")
        if trigger_event not in ("schedule", "workflow_dispatch"):
            raise ValueError("invalid_workflow_trigger")
        payload = {"run_id": run_id, "run_attempt": int(attempt), "event": event,
                   "trigger_event": trigger_event}
        if event == "completed":
            if conclusion not in ("success", "failure", "cancelled", "skipped", "timed_out", "action_required", "stale"):
                raise ValueError("invalid_workflow_conclusion")
            payload["conclusion"] = conclusion
        response = requests.post(
            "https://primer-ai.onrender.com/pharma/alerts/internal/scheduler/workflow-heartbeat",
            json=payload,
            headers={"X-Pharma-Scheduler-Token": secret, "Accept": "application/json"},
            timeout=(8, 15), allow_redirects=False,
        )
        if not 200 <= response.status_code < 300:
            print("workflow_heartbeat_failed error=UnexpectedHTTPStatus", file=sys.stderr)
            return 1
        print(f"workflow_heartbeat event={event} recorded=true")
        return 0
    except (requests.RequestException, ValueError) as exc:
        print(f"workflow_heartbeat_failed error={exc.__class__.__name__}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

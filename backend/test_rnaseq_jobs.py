"""Tests for the RNA-seq worker job lifecycle contract."""
import unittest
from datetime import datetime, timedelta, timezone

from rnaseq_jobs import (
    TERMINAL, lease_is_expired, new_job_id, public_job_view,
    transition, validate_job_id, validate_owner_id,
)


class RnaSeqJobContractTests(unittest.TestCase):
    def test_job_ids_are_opaque_uuid_values(self):
        job_id = new_job_id()
        self.assertEqual(validate_job_id(job_id), job_id)
        with self.assertRaises(ValueError):
            validate_job_id("../../other-user/job")

    def test_owner_ids_reject_anonymous_and_boolean_values(self):
        self.assertEqual(validate_owner_id(42), 42)
        for value in (None, 0, -1, True, "anonymous", "042"):
            with self.assertRaises(ValueError):
                validate_owner_id(value)

    def test_allowed_and_forbidden_transitions(self):
        self.assertEqual(transition("queued", "claimed"), "claimed")
        self.assertEqual(transition("running", "succeeded"), "succeeded")
        for state in TERMINAL:
            with self.assertRaises(ValueError):
                transition(state, "queued")
        with self.assertRaises(ValueError):
            transition("queued", "running")
        with self.assertRaises(ValueError):
            transition("unknown", "running")

    def test_lease_expiry_requires_timezone_aware_datetimes(self):
        now = datetime.now(timezone.utc)
        self.assertTrue(lease_is_expired(now - timedelta(seconds=1), now=now))
        self.assertFalse(lease_is_expired(now + timedelta(seconds=60), now=now))
        with self.assertRaises(ValueError):
            lease_is_expired(datetime(2026, 1, 1))
        with self.assertRaises(ValueError):
            lease_is_expired(now, now=datetime(2026, 1, 1))

    def test_public_view_is_owner_scoped_and_allowlisted(self):
        row = {
            "id": new_job_id(), "owner_user_id": 42, "status": "queued",
            "input_prefix": "private/input", "claim_token_hash": "secret",
            "created_at": "2026-12-14T00:00:00Z",
        }
        view = public_job_view(row, 42)
        self.assertNotIn("input_prefix", view)
        self.assertNotIn("claim_token_hash", view)
        self.assertEqual(view["id"], row["id"])
        with self.assertRaises(PermissionError):
            public_job_view(row, 43)


if __name__ == "__main__":
    unittest.main()

import unittest
from datetime import datetime, timezone

from pharma_partner_access import (
    InvitationCreate,
    _dedupe_partner_files,
    _token_digest,
    _utc,
    _valid_email,
)


class PartnerAccessValidationTests(unittest.TestCase):
    def test_invitation_token_is_hashed_deterministically(self):
        token = "high-entropy-example-token-value"
        digest = _token_digest(token)
        self.assertEqual(len(digest), 64)
        self.assertNotEqual(digest, token)
        self.assertEqual(digest, _token_digest(token))

    def test_email_validation_normalizes_case_and_whitespace(self):
        self.assertTrue(_valid_email("  Partner.Example@Company.com "))
        self.assertFalse(_valid_email("not-an-email"))
        self.assertFalse(_valid_email("missing-domain@"))
        self.assertFalse(_valid_email("@missing-local.example"))

    def test_invitation_expiry_is_bounded(self):
        valid = InvitationCreate(email="partner@example.com", dossier_id="dossier-1")
        self.assertEqual(valid.expires_in_days, 7)
        with self.assertRaises(ValueError):
            InvitationCreate(email="partner@example.com", dossier_id="dossier-1", expires_in_days=0)
        with self.assertRaises(ValueError):
            InvitationCreate(email="partner@example.com", dossier_id="dossier-1", expires_in_days=31)

    def test_utc_normalizes_naive_datetime(self):
        naive = datetime(2026, 12, 4, 12, 0, 0)
        normalized = _utc(naive)
        self.assertEqual(normalized.tzinfo, timezone.utc)

    def test_utc_preserves_aware_datetime(self):
        aware = datetime(2026, 12, 4, 12, 0, 0, tzinfo=timezone.utc)
        self.assertIs(_utc(aware), aware)


    def test_partner_file_listing_deduplicates_multiple_grants(self):
        rows = [
            {"id": "file-1", "filename": "protocol.pdf", "organization_id": "org-a", "dossier_id": "dossier-a"},
            {"id": "file-1", "filename": "protocol.pdf", "organization_id": "org-a", "dossier_id": "dossier-a"},
            {"id": "file-2", "filename": "report.pdf", "organization_id": "org-b", "dossier_id": "dossier-b"},
        ]
        result = _dedupe_partner_files(rows)
        self.assertEqual([item["id"] for item in result], ["file-1", "file-2"])
        self.assertEqual(len(result), 2)


if __name__ == "__main__":
    unittest.main()

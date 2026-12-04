import unittest

import sqlalchemy as sa
from sqlalchemy.dialects import sqlite
from datetime import datetime, timezone

from pharma_partner_access import (
    InvitationCreate,
    _accept_invitation_statement,
    _dedupe_partner_files,
    _grant_scope_clause,
    _partner_identity_clause,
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



    def test_partner_identity_predicate_binds_user_and_normalized_email(self):
        metadata = sa.MetaData()
        invitations = sa.Table(
            "invitations", metadata,
            sa.Column("accepted_by", sa.Integer),
            sa.Column("email", sa.String(254)),
        )
        user = {"id": 42, "email": " Partner@Example.COM "}
        clause = _partner_identity_clause(sa, invitations, user)
        compiled = clause.compile(dialect=sqlite.dialect())
        self.assertIn("accepted_by", str(compiled))
        self.assertIn("lower(invitations.email)", str(compiled))
        self.assertIn(42, compiled.params.values())
        self.assertIn("partner@example.com", compiled.params.values())

    def test_grant_scope_predicate_requires_same_organization_and_dossier(self):
        metadata = sa.MetaData()
        grants = sa.Table(
            "grants", metadata,
            sa.Column("organization_id", sa.String(36)),
            sa.Column("dossier_id", sa.String(36)),
        )
        invitations = sa.Table(
            "invitations", metadata,
            sa.Column("organization_id", sa.String(36)),
            sa.Column("dossier_id", sa.String(36)),
        )
        clause = _grant_scope_clause(sa, grants, invitations)
        sql = str(clause.compile(dialect=sa.dialects.sqlite.dialect()))
        self.assertIn("grants.organization_id = invitations.organization_id", sql)
        self.assertIn("grants.dossier_id = invitations.dossier_id", sql)

    def test_acceptance_update_uses_returning_and_compare_and_set(self):
        metadata = sa.MetaData()
        invitations = sa.Table(
            "invitations", metadata,
            sa.Column("id", sa.String(36), primary_key=True),
            sa.Column("status", sa.String(24)),
            sa.Column("revoked_at", sa.DateTime(timezone=True)),
            sa.Column("expires_at", sa.DateTime(timezone=True)),
            sa.Column("accepted_by", sa.Integer),
            sa.Column("accepted_at", sa.DateTime(timezone=True)),
        )
        accepted_at = datetime(2026, 12, 4, 12, 0, tzinfo=timezone.utc)
        statement = _accept_invitation_statement(
            sa, invitations, "invite-1", accepted_at, {"id": 42}
        )
        compiled = statement.compile(dialect=sqlite.dialect())
        sql = str(compiled).lower()
        self.assertIn("status = ?", sql)
        self.assertIn("revoked_at is null", sql)
        self.assertIn("expires_at >", sql)
        self.assertIn("returning id", sql)
        self.assertIn("accepted", compiled.params.values())
        self.assertIn(42, compiled.params.values())

    def test_acceptance_is_one_time_against_real_sqlite_database(self):
        metadata = sa.MetaData()
        invitations = sa.Table(
            "invitations", metadata,
            sa.Column("id", sa.String(36), primary_key=True),
            sa.Column("status", sa.String(24), nullable=False),
            sa.Column("revoked_at", sa.DateTime(timezone=True)),
            sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("accepted_by", sa.Integer),
            sa.Column("accepted_at", sa.DateTime(timezone=True)),
        )
        engine = sa.create_engine("sqlite:///:memory:")
        metadata.create_all(engine)
        accepted_at = datetime(2026, 12, 4, 12, 0, tzinfo=timezone.utc)
        with engine.begin() as connection:
            connection.execute(invitations.insert().values(
                id="invite-1", status="pending", revoked_at=None,
                expires_at=datetime(2026, 12, 5, 12, 0, tzinfo=timezone.utc),
            ))
            statement = _accept_invitation_statement(
                sa, invitations, "invite-1", accepted_at, {"id": 42}
            )
            first = connection.execute(statement).first()
            second = connection.execute(statement).first()
            self.assertIsNotNone(first)
            self.assertEqual(first.id, "invite-1")
            self.assertIsNone(second)
            saved = connection.execute(sa.select(invitations).where(
                invitations.c.id == "invite-1"
            )).mappings().one()
            self.assertEqual(saved["status"], "accepted")
            self.assertEqual(saved["accepted_by"], 42)
        engine.dispose()

    def test_expired_or_revoked_invitation_cannot_be_accepted(self):
        metadata = sa.MetaData()
        invitations = sa.Table(
            "invitations", metadata,
            sa.Column("id", sa.String(36), primary_key=True),
            sa.Column("status", sa.String(24), nullable=False),
            sa.Column("revoked_at", sa.DateTime(timezone=True)),
            sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("accepted_by", sa.Integer),
            sa.Column("accepted_at", sa.DateTime(timezone=True)),
        )
        engine = sa.create_engine("sqlite:///:memory:")
        metadata.create_all(engine)
        now = datetime(2026, 12, 4, 12, 0, tzinfo=timezone.utc)
        with engine.begin() as connection:
            connection.execute(invitations.insert(), [
                {"id": "expired", "status": "pending", "revoked_at": None,
                 "expires_at": datetime(2026, 12, 4, 11, 59, tzinfo=timezone.utc)},
                {"id": "revoked", "status": "pending", "revoked_at": now,
                 "expires_at": datetime(2026, 12, 5, 12, 0, tzinfo=timezone.utc)},
            ])
            for invitation_id in ("expired", "revoked"):
                result = connection.execute(_accept_invitation_statement(
                    sa, invitations, invitation_id, now, {"id": 42}
                )).first()
                self.assertIsNone(result)
        engine.dispose()

    def test_grant_scope_filters_cross_organization_and_dossier_rows(self):
        metadata = sa.MetaData()
        grants = sa.Table(
            "grants", metadata,
            sa.Column("id", sa.String(36), primary_key=True),
            sa.Column("organization_id", sa.String(36)),
            sa.Column("dossier_id", sa.String(36)),
        )
        invitations = sa.Table(
            "invitations", metadata,
            sa.Column("id", sa.String(36), primary_key=True),
            sa.Column("organization_id", sa.String(36)),
            sa.Column("dossier_id", sa.String(36)),
        )
        engine = sa.create_engine("sqlite:///:memory:")
        metadata.create_all(engine)
        with engine.begin() as connection:
            connection.execute(invitations.insert().values(
                id="invite-1", organization_id="org-a", dossier_id="dossier-a"
            ))
            connection.execute(grants.insert(), [
                {"id": "valid", "organization_id": "org-a", "dossier_id": "dossier-a"},
                {"id": "wrong-org", "organization_id": "org-b", "dossier_id": "dossier-a"},
                {"id": "wrong-dossier", "organization_id": "org-a", "dossier_id": "dossier-b"},
            ])
            query = sa.select(grants.c.id).select_from(
                grants.join(invitations, _grant_scope_clause(sa, grants, invitations))
            ).where(invitations.c.id == "invite-1")
            self.assertEqual(connection.execute(query).scalars().all(), ["valid"])
        engine.dispose()

    def test_partner_identity_filters_wrong_user_and_wrong_email(self):
        metadata = sa.MetaData()
        invitations = sa.Table(
            "invitations", metadata,
            sa.Column("id", sa.String(36), primary_key=True),
            sa.Column("accepted_by", sa.Integer),
            sa.Column("email", sa.String(254)),
        )
        engine = sa.create_engine("sqlite:///:memory:")
        metadata.create_all(engine)
        with engine.begin() as connection:
            connection.execute(invitations.insert(), [
                {"id": "match", "accepted_by": 42, "email": "partner@example.com"},
                {"id": "wrong-user", "accepted_by": 43, "email": "partner@example.com"},
                {"id": "wrong-email", "accepted_by": 42, "email": "other@example.com"},
            ])
            query = sa.select(invitations.c.id).where(
                _partner_identity_clause(sa, invitations, {
                    "id": 42, "email": " Partner@Example.COM "
                })
            )
            self.assertEqual(connection.execute(query).scalars().all(), ["match"])
        engine.dispose()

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

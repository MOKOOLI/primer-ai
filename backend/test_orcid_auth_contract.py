"""Static security contracts for BioAIFlow ORCID account linking and sign-in."""
from pathlib import Path
import unittest

SOURCE = Path(__file__).with_name("orcid_auth.py").read_text(encoding="utf-8")


class OrcidAuthContractTests(unittest.TestCase):
    def test_uses_minimum_scope_and_server_side_exchange(self):
        self.assertIn('"scope": "/authenticate"', SOURCE)
        self.assertIn('"grant_type": "authorization_code"', SOURCE)
        self.assertIn('"client_secret": client_secret', SOURCE)
        self.assertIn("await asyncio.to_thread(exchange)", SOURCE)

    def test_link_and_login_states_are_random_hashed_and_expiring(self):
        self.assertIn("secrets.token_urlsafe(32)", SOURCE)
        self.assertIn("state_hash=_digest(raw_state)", SOURCE)
        self.assertIn("timedelta(minutes=10)", SOURCE)
        self.assertIn("states.delete().where(", SOURCE)
        self.assertIn("login_states.delete().where(", SOURCE)
        self.assertIn(".returning(*states.c)", SOURCE)

    def test_standalone_login_requires_previously_linked_verified_account(self):
        self.assertIn('@router.get("/auth/orcid/login")', SOURCE)
        self.assertIn('@router.post("/auth/orcid/exchange")', SOURCE)
        self.assertIn("if not owner:", SOURCE)
        self.assertIn('return result("not_linked"', SOURCE)
        self.assertIn('not user["email_verified"]', SOURCE)

    def test_login_exchange_grant_is_short_lived_and_single_use(self):
        self.assertIn("timedelta(seconds=60)", SOURCE)
        self.assertIn("login_grants.c.used_at.is_(None)", SOURCE)
        self.assertIn("login_grants.c.expires_at > now", SOURCE)
        self.assertIn("code_hash=_digest(raw_code)", SOURCE)

    def test_only_orcid_identifier_and_display_name_are_persisted(self):
        self.assertIn('"orcid_id"', SOURCE)
        self.assertIn('"orcid_name"', SOURCE)
        self.assertNotIn('"orcid_access_token"', SOURCE)
        self.assertNotIn('"orcid_refresh_token"', SOURCE)


if __name__ == "__main__":
    unittest.main()

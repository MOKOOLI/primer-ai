"""Static security contracts for BioAIFlow ORCID OAuth linking."""
from pathlib import Path
import unittest

SOURCE = Path(__file__).with_name("orcid_auth.py").read_text(encoding="utf-8")


class OrcidAuthContractTests(unittest.TestCase):
    def test_uses_minimum_scope_and_server_side_exchange(self):
        self.assertIn('"scope": "/authenticate"', SOURCE)
        self.assertIn('"grant_type": "authorization_code"', SOURCE)
        self.assertIn('"client_secret": client_secret', SOURCE)
        self.assertIn("await asyncio.to_thread(exchange)", SOURCE)

    def test_state_is_random_hashed_expiring_and_one_time(self):
        self.assertIn("secrets.token_urlsafe(32)", SOURCE)
        self.assertIn("hashlib.sha256(raw_state.encode()).hexdigest()", SOURCE)
        self.assertIn("timedelta(minutes=10)", SOURCE)
        self.assertIn("states.delete().where(states.c.state_hash == digest)", SOURCE)

    def test_only_verified_orcid_identifier_is_persisted(self):
        self.assertIn("identities.c.orcid_id == orcid", SOURCE)
        self.assertNotIn("access_token", SOURCE)
        self.assertNotIn("refresh_token", SOURCE)


if __name__ == "__main__":
    unittest.main()

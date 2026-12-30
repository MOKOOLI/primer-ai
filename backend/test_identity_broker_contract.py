"""Static security contracts for the first-party PKCE identity broker."""
from pathlib import Path
import unittest

SOURCE = Path(__file__).with_name("identity_broker.py").read_text(encoding="utf-8")


class IdentityBrokerContractTests(unittest.TestCase):
    def test_authorization_codes_are_hashed_short_lived_and_single_use(self):
        self.assertIn('code_hash=_digest(raw_code)', SOURCE)
        self.assertIn('timedelta(minutes=2)', SOURCE)
        self.assertIn('codes.c.used_at.is_(None)', SOURCE)
        self.assertIn('codes.c.expires_at > now', SOURCE)
        self.assertIn('.returning(*codes.c)', SOURCE)

    def test_exact_client_redirect_and_pkce_s256_are_required(self):
        self.assertIn('requested_client != client_id', SOURCE)
        self.assertIn('requested_redirect != redirect_uri', SOURCE)
        self.assertIn('method != "S256"', SOURCE)
        self.assertIn('_pkce_challenge(verifier)', SOURCE)

    def test_client_secret_is_compared_in_constant_time(self):
        self.assertIn('hmac.compare_digest(str(payload.get("client_secret", "")), client_secret)', SOURCE)

    def test_authorization_and_token_endpoints_are_rate_limited(self):
        self.assertIn('@rate_limit("10/minute")', SOURCE)
        self.assertIn('@rate_limit("20/minute")', SOURCE)

    def test_id_token_is_audience_bound_and_short_lived(self):
        self.assertIn('"aud": client_id', SOURCE)
        self.assertIn('"iss": issuer', SOURCE)
        self.assertIn('"nonce": claimed["nonce"]', SOURCE)
        self.assertIn('"exp": issued + 300', SOURCE)
        self.assertIn('algorithm="HS256"', SOURCE)


if __name__ == "__main__":
    unittest.main()

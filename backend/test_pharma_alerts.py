"""Unit tests for the user-scoped pharmaceutical safety alert primitives."""
import unittest

from pharma_alerts import _event_key, _safe_url, define_alert_tables
import sqlalchemy


class PharmaAlertTests(unittest.TestCase):
    def test_event_keys_are_stable_and_provider_scoped(self):
        self.assertEqual(_event_key("FDA", "123"), _event_key("FDA", "123"))
        self.assertNotEqual(_event_key("FDA", "123"), _event_key("EMA", "123"))
        self.assertNotEqual(_event_key("FDA", "123"), _event_key("FDA", "456"))

    def test_untrusted_ema_url_falls_back_to_official_domain(self):
        url = _safe_url("https://attacker.example/fake", "EMA")
        self.assertTrue(url.startswith("https://www.ema.europa.eu/"))
        self.assertNotIn("attacker.example", url)

    def test_fda_source_is_normalized_to_https(self):
        self.assertEqual(
            _safe_url("https://www.fda.gov/drugs/example", "FDA"),
            "https://www.fda.gov/drugs/example",
        )
        self.assertEqual(
            _safe_url("javascript:alert(1)", "FDA"),
            "https://api.fda.gov/drug/event.json",
        )

    def test_tables_enforce_user_scoped_watchlist_and_alert_deduplication(self):
        metadata = sqlalchemy.MetaData()
        watchlist, alerts, runs = define_alert_tables(metadata)
        engine = sqlalchemy.create_engine("sqlite:///:memory:")
        metadata.create_all(engine)
        self.assertTrue(any(isinstance(c, sqlalchemy.UniqueConstraint) for c in watchlist.constraints))
        self.assertTrue(any(isinstance(c, sqlalchemy.UniqueConstraint) for c in alerts.constraints))
        self.assertIn("user_id", watchlist.c)
        self.assertIn("user_id", alerts.c)
        self.assertIn("user_id", runs.c)
        self.assertIn("status", runs.c)
        self.assertIn("source_errors", runs.c)
        self.assertIn("duration_ms", runs.c)
        with engine.begin() as connection:
            connection.execute(runs.insert().values(
                user_id=7, status="failed", checked_drugs=1, new_alerts=0,
                source_errors='[{"source":"refresh"}]', source_counts="{}",
                started_at="2026-12-03T00:00:00+00:00",
                finished_at="2026-12-03T00:00:01+00:00", duration_ms=1000,
            ))
            saved_status = connection.execute(
                sqlalchemy.select(runs.c.status).where(runs.c.user_id == 7)
            ).scalar_one()
        self.assertEqual(saved_status, "failed")
        engine.dispose()


if __name__ == "__main__":
    unittest.main()

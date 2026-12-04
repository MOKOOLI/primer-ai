"""Unit tests for the user-scoped pharmaceutical safety alert primitives."""
import unittest
from datetime import datetime, timezone

from pharma_alerts import (
    _event_key, _safe_url, _stable_event_identity, _event_content_hash, define_alert_tables,
    _scheduler_retry_at, _scheduler_admin_recipients, _scheduler_alert_message,
    define_scheduler_incident_table, _scheduler_incident_fields,
)
import sqlalchemy


class PharmaAlertTests(unittest.TestCase):
    def test_event_keys_are_stable_and_provider_scoped(self):
        self.assertEqual(_event_key("FDA", "123"), _event_key("FDA", "123"))
        self.assertNotEqual(_event_key("FDA", "123"), _event_key("EMA", "123"))
        self.assertNotEqual(_event_key("FDA", "123"), _event_key("FDA", "456"))

    def test_ema_stable_identity_survives_content_updates(self):
        original = {
            "dataset": "dhpc", "procedure_number": "EMEA/H/C/123",
            "name": "Medicine A", "active_substance": "Substance A",
            "event_date": "2026-12-01", "title": "Medicine A",
            "summary": "Initial notice",
        }
        revised = {**original, "summary": "Revised notice", "title": "Medicine A updated"}
        self.assertEqual(
            _stable_event_identity("EMA", original),
            _stable_event_identity("EMA", revised),
        )
        self.assertNotEqual(_event_content_hash(original), _event_content_hash(revised))

    def test_ema_fallback_identity_is_normalized_and_dataset_scoped(self):
        a = {
            "dataset": "dhpc", "name": "  Medicine A  ",
            "active_substance": "Substance-A", "event_date": "2026-12-01",
        }
        b = {
            "dataset": "dhpc", "name": "medicine a",
            "active_substance": "Substance A", "event_date": "2026-12-01",
        }
        c = {**b, "dataset": "psusa"}
        self.assertEqual(_stable_event_identity("EMA", a), _stable_event_identity("EMA", b))
        self.assertNotEqual(_stable_event_identity("EMA", b), _stable_event_identity("EMA", c))

    def test_fallback_identity_prefers_immutable_first_publication_date(self):
        a = {
            "dataset": "dhpc", "name": "Medicine A", "active_substance": "Substance A",
            "published_date": "2026-01-01", "event_date": "2026-01-01",
        }
        b = {**a, "event_date": "2026-12-01"}
        self.assertEqual(_stable_event_identity("EMA", a), _stable_event_identity("EMA", b))

    def test_record_level_fda_timestamp_tracks_revisions_but_ema_dataset_timestamp_does_not(self):
        base = {
            "category": "Safety", "title": "Record", "summary": "Details",
            "event_date": "2026-12-01", "source_url": "https://www.fda.gov/example",
            "provider": "FDA", "source_timestamp": "20261201",
        }
        changed_fda = {**base, "source_timestamp": "20261202"}
        self.assertNotEqual(_event_content_hash(base), _event_content_hash(changed_fda))
        ema_a = {**base, "provider": "EMA", "source_timestamp": "2026-12-01T06:00:00Z"}
        ema_b = {**ema_a, "source_timestamp": "2026-12-01T18:00:00Z"}
        self.assertEqual(_event_content_hash(ema_a), _event_content_hash(ema_b))

    def test_fda_identity_uses_stable_report_id(self):
        self.assertEqual(
            _stable_event_identity("FDA", {"identity": "12345", "summary": "first"}),
            _stable_event_identity("FDA", {"identity": "12345", "summary": "updated"}),
        )

    def test_untrusted_ema_url_falls_back_to_official_domain(self):
        url = _safe_url("https://attacker.example/fake", "EMA")
        self.assertTrue(url.startswith("https://www.ema.europa.eu/"))
        self.assertNotIn("attacker.example", url)

    def test_fda_source_is_restricted_to_official_https_domains(self):
        self.assertEqual(
            _safe_url("https://www.fda.gov/drugs/example", "FDA"),
            "https://www.fda.gov/drugs/example",
        )
        self.assertEqual(
            _safe_url("https://api.fda.gov/drug/event.json", "FDA"),
            "https://api.fda.gov/drug/event.json",
        )
        fallback = "https://api.fda.gov/drug/event.json"
        for unsafe in (
            "javascript:alert(1)",
            "http://www.fda.gov/drugs/example",
            "https://fda.gov.attacker.example/report",
            "https://attackerfda.gov/report",
            "https://fda.gov@attacker.example/report",
            "https://fda.gov:444/report",
        ):
            with self.subTest(url=unsafe):
                self.assertEqual(_safe_url(unsafe, "FDA"), fallback)

    def test_ema_requires_official_https_domain(self):
        fallback = "https://www.ema.europa.eu/en/documents/report/dhpc-output-json-report_en.json"
        self.assertEqual(
            _safe_url("https://www.ema.europa.eu/en/example", "EMA"),
            "https://www.ema.europa.eu/en/example",
        )
        for unsafe in (
            "http://www.ema.europa.eu/example",
            "https://ema.europa.eu.attacker.example/example",
            "https://ema.europa.eu@attacker.example/example",
            "https://www.ema.europa.eu:444/example",
        ):
            with self.subTest(url=unsafe):
                self.assertEqual(_safe_url(unsafe, "EMA"), fallback)

    def test_failed_scheduler_refresh_retries_after_one_hour(self):
        from datetime import datetime, timezone
        now = datetime(2026, 12, 4, 12, 0, tzinfo=timezone.utc)
        self.assertEqual(
            _scheduler_retry_at(now),
            "2026-12-04T13:00:00+00:00",
        )

    def test_scheduler_retry_normalizes_naive_datetime_to_utc(self):
        from datetime import datetime, timezone
        now = datetime(2026, 12, 4, 12, 0)
        self.assertEqual(
            _scheduler_retry_at(now),
            "2026-12-04T13:00:00+00:00",
        )

    def test_scheduler_incident_table_has_recovery_and_notification_audit_fields(self):
        metadata = sqlalchemy.MetaData()
        incidents = define_scheduler_incident_table(metadata)
        engine = sqlalchemy.create_engine("sqlite:///:memory:")
        metadata.create_all(engine)
        expected = {
            "status", "severity", "reason", "consecutive_failures",
            "first_seen_at", "last_seen_at", "resolved_at", "notification_sent_at",
        }
        self.assertTrue(expected.issubset(set(incidents.c.keys())))
        engine.dispose()

    def test_scheduler_incident_fields_classify_critical_and_warning(self):
        now = datetime(2026, 12, 4, 12, 0, tzinfo=timezone.utc)
        critical = _scheduler_incident_fields({
            "status": "critical", "reason": "repeated_failures", "consecutive_failures": 3,
        }, now)
        warning = _scheduler_incident_fields({
            "status": "degraded", "reason": "execution_stale", "consecutive_failures": 0,
        }, now)
        self.assertEqual(critical["severity"], "critical")
        self.assertEqual(critical["consecutive_failures"], 3)
        self.assertEqual(warning["severity"], "warning")
        self.assertEqual(warning["reason"], "execution_stale")

    def test_scheduler_admin_recipients_are_normalized_and_deduplicated(self):
        self.assertEqual(
            _scheduler_admin_recipients(" admin@example.com, ADMIN@example.com, invalid, second@example.com "),
            ["admin@example.com", "second@example.com"],
        )

    def test_scheduler_alert_message_contains_operational_summary_without_user_ids(self):
        subject, body = _scheduler_alert_message({
            "status": "critical",
            "consecutive_failures": 3,
            "last_attempt_at": "2026-12-04T12:00:00+00:00",
        })
        self.assertIn("scheduler", subject.lower())
        self.assertIn("3", body)
        self.assertIn("2026-12-04T12:00:00+00:00", body)
        self.assertNotIn("user_id", body)

    def test_scheduler_health_reports_unknown_when_no_runs_exist(self):
        from datetime import datetime, timezone
        from pharma_alerts import _scheduler_health_snapshot
        snapshot = _scheduler_health_snapshot([], datetime(2026, 12, 3, 12, 0, tzinfo=timezone.utc))
        self.assertEqual(snapshot["status"], "unknown")
        self.assertEqual(snapshot["reason"], "no_runs")
        self.assertIsNone(snapshot["last_attempt_at"])

    def test_scheduler_health_detects_repeated_failures_without_exposing_error_payloads(self):
        from datetime import datetime, timezone
        from pharma_alerts import _scheduler_health_snapshot
        now = datetime(2026, 12, 3, 12, 0, tzinfo=timezone.utc)
        rows = [
            {"id": 3, "status": "failed", "started_at": "2026-12-03T11:55:00+00:00",
             "finished_at": "2026-12-03T11:55:02+00:00", "users_due": 0, "users_checked": 0,
             "duration_ms": 2000, "errors": '[{"secret":"must-not-leak"}]'},
            {"id": 2, "status": "partial", "started_at": "2026-12-03T11:40:00+00:00",
             "finished_at": "2026-12-03T11:40:02+00:00", "users_due": 2, "users_checked": 1,
             "duration_ms": 2000, "errors": "[]"},
            {"id": 1, "status": "failed", "started_at": "2026-12-03T11:25:00+00:00",
             "finished_at": "2026-12-03T11:25:02+00:00", "users_due": 1, "users_checked": 0,
             "duration_ms": 2000, "errors": "[]"},
        ]
        snapshot = _scheduler_health_snapshot(rows, now)
        self.assertEqual(snapshot["status"], "critical")
        self.assertEqual(snapshot["reason"], "repeated_failures")
        self.assertEqual(snapshot["consecutive_failures"], 3)
        self.assertNotIn("errors", str(snapshot))
        self.assertNotIn("must-not-leak", str(snapshot))

    def test_scheduler_health_detects_stale_execution_and_preserves_last_success(self):
        from datetime import datetime, timezone
        from pharma_alerts import _scheduler_health_snapshot
        now = datetime(2026, 12, 3, 12, 0, tzinfo=timezone.utc)
        rows = [
            {"id": 2, "status": "failed", "started_at": "2026-12-03T10:00:00+00:00",
             "finished_at": "2026-12-03T10:00:02+00:00", "users_due": 1, "users_checked": 0,
             "duration_ms": 2000},
            {"id": 1, "status": "completed", "started_at": "2026-12-03T09:45:00+00:00",
             "finished_at": "2026-12-03T09:45:02+00:00", "users_due": 1, "users_checked": 1,
             "duration_ms": 2000},
        ]
        snapshot = _scheduler_health_snapshot(rows, now)
        self.assertEqual(snapshot["status"], "degraded")
        self.assertEqual(snapshot["reason"], "execution_stale")
        self.assertEqual(snapshot["last_success_at"], "2026-12-03T09:45:02+00:00")
        self.assertEqual(snapshot["minutes_since_last_attempt"], 120)

    def test_tables_enforce_user_scoped_watchlist_and_alert_deduplication(self):
        metadata = sqlalchemy.MetaData()
        watchlist, alerts, runs, versions, schedules, scheduler_runs = define_alert_tables(metadata)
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
        self.assertIn("content_hash", versions.c)
        self.assertIn("change_type", versions.c)
        self.assertIn("source_timestamp", versions.c)
        self.assertTrue(any(isinstance(c, sqlalchemy.UniqueConstraint) for c in versions.constraints))
        self.assertTrue(any(isinstance(c, sqlalchemy.UniqueConstraint) for c in schedules.constraints) or any(index.unique for index in schedules.indexes))
        self.assertIn("interval_hours", schedules.c)
        self.assertIn("next_run_at", schedules.c)
        self.assertIn("users_checked", scheduler_runs.c)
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

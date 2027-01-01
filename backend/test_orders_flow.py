"""Isolated contract tests for research-order submission and tracking routes."""
import asyncio
import hashlib
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException
from sqlalchemy import MetaData, create_engine

import orders_module


class NoopLimiter:
    def limit(self, _rule):
        return lambda function: function


class RecordingDatabase:
    def __init__(self, fetch_one_result=None):
        self.statements = []
        self.fetch_one_result = fetch_one_result

    async def execute(self, statement):
        self.statements.append(statement)
        return "ok"

    async def fetch_one(self, statement):
        self.statements.append(statement)
        return self.fetch_one_result

    async def fetch_all(self, statement):
        self.statements.append(statement)
        return []


class OrderRouteHarness:
    def __init__(self, fetch_one_result=None):
        self.database = RecordingDatabase(fetch_one_result)
        self.engine = create_engine("sqlite:///:memory:")
        self.router = orders_module.create_orders_router(
            self.database,
            MetaData(),
            self.engine,
            NoopLimiter(),
            lambda: None,
            lambda: None,
        )
        self.post_order = next(
            route.endpoint for route in self.router.routes
            if getattr(route, "path", None) == "/orders" and "POST" in getattr(route, "methods", set())
        )
        self.admin_list_orders = next(
            route.endpoint for route in self.router.routes
            if getattr(route, "path", None) == "/admin/orders"
            and "GET" in getattr(route, "methods", set())
        )
        self.track_order = next(
            route.endpoint for route in self.router.routes
            if getattr(route, "path", None) == "/orders/track/{token}"
        )
        self.track_order_post = next(
            route.endpoint for route in self.router.routes
            if getattr(route, "path", None) == "/orders/track"
            and "POST" in getattr(route, "methods", set())
        )
        self.tracking_payload_model = self.track_order_post.__annotations__["payload"]
        self.payload_model = self.post_order.__annotations__["payload"]

    def payload(self, **overrides):
        values = {
            "full_name": "Test Researcher",
            "email": "researcher@example.test",
            "project_title": "A test research project",
            "service_groups": ["bioinformatics"],
            "services": ["RNA-seq analysis"],
            "project_summary": "A sufficiently detailed research summary for an isolated test.",
            "deliverables": ["Analysis report"],
            "consent": True,
            "website": "",
            "file_link": "",
        }
        values.update(overrides)
        return self.payload_model(**values)


class OrderSubmissionContractTests(unittest.TestCase):
    def test_honeypot_returns_decoy_without_persisting_or_notifying(self):
        harness = OrderRouteHarness()
        notify = AsyncMock(return_value="not_configured")

        with patch("orders_module._notify_telegram_new_order", notify):
            result = asyncio.run(harness.post_order(
                request=object(), payload=harness.payload(website="bot-filled-field"), user=None
            ))

        self.assertEqual(result["status"], "received")
        self.assertTrue(result["order_code"].startswith("BF-"))
        self.assertNotIn("tracking_token", result)
        self.assertEqual(harness.database.statements, [])
        notify.assert_not_awaited()

    def test_missing_consent_is_rejected_before_any_database_write(self):
        harness = OrderRouteHarness()

        with self.assertRaises(HTTPException) as caught:
            asyncio.run(harness.post_order(
                request=object(), payload=harness.payload(consent=False), user=None
            ))

        self.assertEqual(caught.exception.status_code, 400)
        self.assertEqual(harness.database.statements, [])

    def test_non_https_file_link_is_rejected_before_any_database_write(self):
        harness = OrderRouteHarness()

        with self.assertRaises(HTTPException) as caught:
            asyncio.run(harness.post_order(
                request=object(), payload=harness.payload(file_link="http://files.example.test/data"), user=None
            ))

        self.assertEqual(caught.exception.status_code, 400)
        self.assertEqual(harness.database.statements, [])

    def test_success_persists_only_tracking_token_hash_with_ninety_day_expiry(self):
        harness = OrderRouteHarness()
        now = datetime(2026, 12, 25, 12, 0, tzinfo=timezone.utc)
        raw_token = "test-only-raw-tracking-token"
        notify = AsyncMock(return_value="not_configured")

        with patch("orders_module._utcnow", side_effect=[now, now]), \
             patch("orders_module.secrets.token_hex", return_value="a1b2c3d4e5"), \
             patch("orders_module.secrets.token_urlsafe", return_value=raw_token), \
             patch("orders_module._notify_telegram_new_order", notify):
            result = asyncio.run(harness.post_order(
                request=object(), payload=harness.payload(), user=None
            ))

        self.assertEqual(result["tracking_token"], raw_token)
        self.assertEqual(result["notification_status"], "not_configured")
        self.assertEqual(len(harness.database.statements), 2)

        token_insert = next(
            statement for statement in harness.database.statements
            if statement.is_insert and statement.table.name == "research_order_tracking_tokens"
        )
        stored = {
            column: bind.value
            for column, bind in token_insert._values.items()
        }
        self.assertEqual(stored["token_hash"], hashlib.sha256(raw_token.encode("utf-8")).hexdigest())
        self.assertNotIn(raw_token, repr(stored))
        self.assertEqual(stored["expires_at"], now + timedelta(days=90))
        notify.assert_awaited_once()


class OrderTrackingContractTests(unittest.TestCase):
    def test_valid_tracking_response_exposes_only_public_order_fields(self):
        now = datetime(2026, 12, 25, 12, 0, tzinfo=timezone.utc)
        harness = OrderRouteHarness()
        harness.database.fetch_one = AsyncMock(side_effect=[
            {"expires_at": now + timedelta(days=1), "order_code": "BF-TEST12345"},
            {
                "order_code": "BF-TEST12345",
                "project_title": "Public project title",
                "status": "under_review",
                "created_at": now,
                "full_name": "Private Researcher",
                "email": "private@example.test",
                "project_summary": "Confidential research details",
                "file_link": "https://private.example.test/data",
            },
            None,
            None,
        ])

        with patch("orders_module._utcnow", return_value=now):
            result = asyncio.run(harness.track_order(request=object(), token="valid-test-token"))

        self.assertEqual(
            set(result),
            {
                "order_code", "project_title", "status", "created_at",
                "quote", "paid", "tracking_expires_at",
            },
        )
        self.assertEqual(result["project_title"], "Public project title")
        self.assertNotIn("full_name", result)
        self.assertNotIn("email", result)
        self.assertNotIn("project_summary", result)
        self.assertNotIn("file_link", result)
        self.assertNotIn("services", result)
        self.assertEqual(harness.database.fetch_one.await_count, 4)

    def test_post_tracking_token_returns_same_public_safe_contract(self):
        now = datetime(2026, 12, 25, 12, 0, tzinfo=timezone.utc)
        harness = OrderRouteHarness()
        harness.database.fetch_one = AsyncMock(side_effect=[
            {"expires_at": now + timedelta(days=1), "order_code": "BF-TEST12345"},
            {
                "order_code": "BF-TEST12345",
                "project_title": "Public project title",
                "status": "under_review",
                "created_at": now,
                "full_name": "Private Researcher",
                "email": "private@example.test",
                "project_summary": "Confidential research details",
                "file_link": "https://private.example.test/data",
            },
            None,
            None,
        ])
        token = "valid-test-token-at-least-20-chars"
        payload = harness.tracking_payload_model(token=token)

        with patch("orders_module._utcnow", return_value=now):
            result = asyncio.run(harness.track_order_post(request=object(), payload=payload))

        self.assertEqual(
            set(result),
            {
                "order_code", "project_title", "status", "created_at",
                "quote", "paid", "tracking_expires_at",
            },
        )
        self.assertEqual(result["order_code"], "BF-TEST12345")
        self.assertNotIn("full_name", result)
        self.assertNotIn("email", result)
        self.assertNotIn("project_summary", result)
        self.assertNotIn("file_link", result)
        self.assertEqual(harness.database.fetch_one.await_count, 4)

    def test_post_tracking_token_expiry_returns_gone(self):
        now = datetime(2026, 12, 25, 12, 0, tzinfo=timezone.utc)
        harness = OrderRouteHarness({
            "expires_at": now - timedelta(seconds=1),
            "order_code": "BF-TEST12345",
        })
        payload = harness.tracking_payload_model(token="expired-test-token-at-least-20")

        with patch("orders_module._utcnow", return_value=now):
            with self.assertRaises(HTTPException) as caught:
                asyncio.run(harness.track_order_post(request=object(), payload=payload))

        self.assertEqual(caught.exception.status_code, 410)
        self.assertEqual(len(harness.database.statements), 1)
        lookup = harness.database.statements[0]
        self.assertEqual(
            next(iter(lookup.compile().params.values())),
            hashlib.sha256(b"expired-test-token-at-least-20").hexdigest(),
        )

    def test_post_tracking_token_rejects_non_url_safe_input(self):
        with self.assertRaises(Exception):
            OrderRouteHarness().tracking_payload_model(token="invalid token with spaces")

    def test_expired_tracking_token_returns_gone(self):
        now = datetime(2026, 12, 25, 12, 0, tzinfo=timezone.utc)
        harness = OrderRouteHarness({
            "expires_at": now - timedelta(seconds=1),
            "order_code": "BF-TEST12345",
        })

        with patch("orders_module._utcnow", return_value=now):
            with self.assertRaises(HTTPException) as caught:
                asyncio.run(harness.track_order(request=object(), token="expired-token"))

        self.assertEqual(caught.exception.status_code, 410)
        self.assertEqual(len(harness.database.statements), 1)
        lookup = harness.database.statements[0]
        self.assertEqual(
            next(iter(lookup.compile().params.values())),
            hashlib.sha256(b"expired-token").hexdigest(),
        )


class AdminOrderListingContractTests(unittest.TestCase):
    def test_filtered_pagination_returns_filtered_total_not_page_length(self):
        harness = OrderRouteHarness()
        harness.database.fetch_one = AsyncMock(return_value=(137,))
        harness.database.fetch_all = AsyncMock(return_value=[])

        result = asyncio.run(harness.admin_list_orders(
            status="under_review", discipline="pharma", q="TP53",
            limit=50, offset=100, admin={"email": "admin@example.test"},
        ))

        self.assertEqual(result["items"], [])
        self.assertEqual(result["count"], 0)
        self.assertEqual(result["total"], 137)
        self.assertEqual(result["limit"], 50)
        self.assertEqual(result["offset"], 100)
        self.assertEqual(harness.database.fetch_one.await_count, 1)
        self.assertEqual(harness.database.fetch_all.await_count, 1)
        count_query = harness.database.fetch_one.await_args.args[0]
        count_sql = str(count_query)
        params = count_query.compile().params
        self.assertIn("research_service_orders", count_sql)
        self.assertIn("under_review", params.values())
        self.assertIn("%pharma%", params.values())
        self.assertIn("%TP53%", params.values())

    def test_page_enriches_orders_with_batched_quotes_and_latest_payments(self):
        harness = OrderRouteHarness()
        harness.database.fetch_one = AsyncMock(return_value=(2,))
        harness.database.fetch_all = AsyncMock(side_effect=[
            [
                {"order_code": "BF-ONE", "service_groups": "[]", "services": "[]", "deliverables": "[]"},
                {"order_code": "BF-TWO", "service_groups": "[]", "services": "[]", "deliverables": "[]"},
            ],
            [
                {"order_code": "BF-ONE", "amount_toman": 1200000, "note": "Quote", "payment_token_hash": "secret-hash"},
            ],
            [
                {"order_code": "BF-ONE", "id": 2, "status": "paid", "ref_id": "newer", "created_at": datetime(2026, 12, 26, tzinfo=timezone.utc)},
                {"order_code": "BF-ONE", "id": 1, "status": "failed", "ref_id": "older", "created_at": datetime(2026, 12, 25, tzinfo=timezone.utc)},
            ],
        ])

        result = asyncio.run(harness.admin_list_orders(
            status=None, discipline=None, q=None, limit=50, offset=0,
            admin={"email": "admin@example.test"},
        ))

        self.assertEqual(len(result["items"]), 2)
        self.assertEqual(result["items"][0]["quote"]["amount_toman"], 1200000)
        self.assertNotIn("payment_token_hash", result["items"][0]["quote"])
        self.assertEqual(result["items"][0]["payment"]["ref_id"], "newer")
        self.assertIsNone(result["items"][1]["quote"])
        self.assertIsNone(result["items"][1]["payment"])
        self.assertEqual(harness.database.fetch_all.await_count, 3)

    def test_total_count_is_zero_when_count_query_returns_no_row(self):
        harness = OrderRouteHarness()
        harness.database.fetch_one = AsyncMock(return_value=None)
        harness.database.fetch_all = AsyncMock(return_value=[])

        result = asyncio.run(harness.admin_list_orders(
            status=None, discipline=None, q=None, limit=100, offset=0,
            admin={"email": "admin@example.test"},
        ))

        self.assertEqual(result["total"], 0)



if __name__ == "__main__":
    unittest.main()

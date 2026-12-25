"""Focused regression tests for Zarinpal callback state transitions.

These tests call the registered route handler with a recording database adapter.
They verify callback decisions and SQL predicates without contacting a real gateway
or modifying any persistent database.
"""
import asyncio
import os
import unittest
from unittest.mock import patch

import sqlalchemy
from fastapi import Request

import orders_module


class IdentityLimiter:
    def limit(self, _limit):
        return lambda function: function


class FakeDatabase:
    def __init__(self, payment):
        self.payment = payment
        self.statements = []

    async def fetch_one(self, query):
        return self.payment

    async def execute(self, statement):
        self.statements.append(statement)
        return 1


class FakeGatewayResponse:
    def __init__(self, payload):
        self.payload = payload

    def raise_for_status(self):
        return None

    def json(self):
        return self.payload


class ZarinpalCallbackTests(unittest.TestCase):
    def setUp(self):
        self.payment = {
            "authority": "A000000000000000000000000000000001",
            "order_code": "BF-TEST12345",
            "amount_rial": 1250000,
            "status": "initiated",
        }
        self.database = FakeDatabase(dict(self.payment))
        self.metadata = sqlalchemy.MetaData()
        self.engine = sqlalchemy.create_engine("sqlite:///:memory:")
        limiter = IdentityLimiter()
        router = orders_module.create_orders_router(
            self.database, self.metadata, self.engine, limiter,
            get_optional_user=lambda: None,
            get_admin_user=lambda: None,
        )
        route = next(
            item for item in router.routes
            if getattr(item, "path", None) == "/zarinpal/callback"
        )
        self.handler = getattr(route.endpoint, "__wrapped__", route.endpoint)

    def tearDown(self):
        self.engine.dispose()

    def request(self):
        return Request({
            "type": "http",
            "http_version": "1.1",
            "method": "GET",
            "scheme": "https",
            "path": "/zarinpal/callback",
            "raw_path": b"/zarinpal/callback",
            "query_string": b"",
            "headers": [],
            "client": ("127.0.0.1", 12345),
            "server": ("testserver", 443),
        })

    def run_callback(self, status="OK"):
        return asyncio.run(self.handler(
            request=self.request(),
            Authority=self.payment["authority"],
            Status=status,
        ))

    def sql(self, statement):
        return str(statement.compile(
            dialect=self.engine.dialect,
            compile_kwargs={"literal_binds": True},
        )).lower()

    def test_already_paid_callback_is_idempotent_and_skips_gateway(self):
        self.database.payment["status"] = "paid"
        with patch("orders_module.requests.post") as gateway:
            response = self.run_callback(status="NOK")

        self.assertIn("status=paid", response.headers["location"])
        self.assertEqual(self.database.statements, [])
        gateway.assert_not_called()

    def test_cancel_callback_updates_are_guarded_against_paid_status(self):
        response = self.run_callback(status="NOK")

        self.assertIn("status=cancelled", response.headers["location"])
        self.assertEqual(len(self.database.statements), 2)
        for statement in self.database.statements:
            self.assertIn("status != 'paid'", self.sql(statement))

    def test_success_without_provider_reference_does_not_mark_paid(self):
        with patch.dict(os.environ, {"ZARINPAL_MERCHANT_ID": "test-merchant"}):
            with patch("orders_module.requests.post", return_value=FakeGatewayResponse({
                "data": {"code": 100},
            })):
                response = self.run_callback()

        self.assertIn("status=verify_error", response.headers["location"])
        self.assertEqual(self.database.statements, [])

    def test_verified_success_persists_paid_status_and_reference(self):
        with patch.dict(os.environ, {"ZARINPAL_MERCHANT_ID": "test-merchant"}):
            with patch("orders_module.requests.post", return_value=FakeGatewayResponse({
                "data": {"code": 100, "ref_id": "987654321"},
            })):
                response = self.run_callback()

        self.assertIn("status=paid", response.headers["location"])
        self.assertIn("ref=987654321", response.headers["location"])
        self.assertEqual(len(self.database.statements), 2)
        payment_update = self.sql(self.database.statements[0])
        order_update = self.sql(self.database.statements[1])
        self.assertIn("status='paid'", payment_update)
        self.assertIn("ref_id='987654321'", payment_update)
        self.assertIn("status='paid'", order_update)

    def test_failed_verification_updates_are_guarded_against_paid_status(self):
        with patch.dict(os.environ, {"ZARINPAL_MERCHANT_ID": "test-merchant"}):
            with patch("orders_module.requests.post", return_value=FakeGatewayResponse({
                "data": {"code": -51},
            })):
                response = self.run_callback()

        self.assertIn("status=failed", response.headers["location"])
        self.assertEqual(len(self.database.statements), 2)
        for statement in self.database.statements:
            self.assertIn("status != 'paid'", self.sql(statement))


if __name__ == "__main__":
    unittest.main()

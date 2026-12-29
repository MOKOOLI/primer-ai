"""Focused regression tests for Zarinpal callback state transitions.

These tests call the registered route handler with a recording database adapter.
They verify callback decisions and SQL predicates without contacting a real gateway
or modifying any persistent database.
"""
import asyncio
import os
import unittest
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import patch

import sqlalchemy
from fastapi import HTTPException, Request

import orders_module
from orders_module import _payment_advisory_lock_key


class IdentityLimiter:
    def limit(self, _limit):
        return lambda function: function


class FakeDatabase:
    def __init__(self, payment):
        self.payment = payment
        self.statements = []

    async def fetch_one(self, query):
        # The callback now claims payment state with UPDATE ... RETURNING.
        # Record those writes here as well as the order updates sent to execute().
        if getattr(query, "is_update", False):
            self.statements.append(query)
            return self.payment if self.payment.get("status") != "paid" else None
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
        self._router = router

    def tearDown(self):
        self.engine.dispose()

    def test_admin_cannot_manually_mark_order_paid(self):
        route = next(
            item for item in self.router_routes()
            if getattr(item, "path", None) == "/admin/orders/{order_code}/status"
        )
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(route.endpoint(
                order_code="BF-TEST12345",
                payload=SimpleNamespace(status="paid"),
                admin={"id": 1},
            ))
        self.assertEqual(raised.exception.status_code, 400)
        self.assertEqual(self.database.statements, [])

    def router_routes(self):
        return self._router.routes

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



class PaymentFlowDatabase:
    """Small async database fake for exercising concurrent payment requests."""
    def __init__(self):
        self.lock = asyncio.Lock()
        self.quote = {
            "order_code": "BF-CONCURRENT1",
            "amount_toman": 125000,
            "expires_at": datetime.now(timezone.utc) + timedelta(days=2),
        }
        self.order = {"order_code": "BF-CONCURRENT1", "email": "buyer@example.test"}
        self.payment = None
        self.inserts = 0

    @asynccontextmanager
    async def transaction(self):
        async with self.lock:
            yield

    async def fetch_one(self, query):
        await asyncio.sleep(0)
        table = query.get_final_froms()[0].name
        if table == "research_order_quotes":
            return self.quote
        if table == "research_service_orders":
            return self.order
        if table == "research_order_payments":
            sql = str(query.compile(compile_kwargs={"literal_binds": True})).lower()
            if "status = 'paid'" in sql:
                return self.payment if self.payment and self.payment["status"] == "paid" else None
            if "status = 'initiated'" in sql:
                return self.payment if self.payment and self.payment["status"] == "initiated" else None
        return None

    async def execute(self, statement, values=None):
        await asyncio.sleep(0)
        if getattr(statement, "is_insert", False) and statement.table.name == "research_order_payments":
            params = statement.compile().params
            self.payment = {
                "order_code": params["order_code"],
                "authority": params["authority"],
                "amount_rial": params["amount_rial"],
                "status": params["status"],
                "created_at": params["created_at"],
                "ref_id": params["ref_id"],
                "gateway_code": params["gateway_code"],
            }
            self.inserts += 1
        return 1


class PendingPaymentQuoteDatabase:
    def __init__(self):
        self.lock = asyncio.Lock()
        self.statements = []

    @asynccontextmanager
    async def transaction(self):
        async with self.lock:
            yield

    async def fetch_one(self, query):
        table = query.get_final_froms()[0].name
        if table == "research_service_orders":
            return {"order_code": "BF-PENDING123"}
        if table == "research_order_payments":
            sql = str(query.compile(compile_kwargs={"literal_binds": True})).lower()
            if "status = 'initiated'" in sql:
                return {"status": "initiated", "authority": "A-OLD"}
        return None

    async def execute(self, statement, values=None):
        self.statements.append(statement)
        return 1


class PaymentInitiationConcurrencyTests(unittest.TestCase):
    def test_admin_cannot_replace_quote_while_gateway_payment_is_pending(self):
        database = PendingPaymentQuoteDatabase()
        metadata = sqlalchemy.MetaData()
        engine = sqlalchemy.create_engine("sqlite:///:memory:")
        router = orders_module.create_orders_router(
            database, metadata, engine, IdentityLimiter(),
            get_optional_user=lambda: None,
            get_admin_user=lambda: None,
        )
        route = next(item for item in router.routes
                     if getattr(item, "path", None) == "/admin/orders/{order_code}/quote")

        with self.assertRaises(HTTPException) as raised:
            asyncio.run(route.endpoint(
                order_code="BF-PENDING123",
                payload=SimpleNamespace(amount_toman=200000, note="replacement", valid_days=7),
                admin={"id": 1},
            ))

        self.assertEqual(raised.exception.status_code, 409)
        self.assertEqual(database.statements, [])
        engine.dispose()

    def test_advisory_lock_key_is_stable_signed_64_bit(self):
        first = _payment_advisory_lock_key("BF-ORDER1")
        self.assertEqual(first, _payment_advisory_lock_key("BF-ORDER1"))
        self.assertNotEqual(first, _payment_advisory_lock_key("BF-ORDER2"))
        self.assertGreaterEqual(first, -(2**63))
        self.assertLess(first, 2**63)

    def test_concurrent_requests_reuse_one_gateway_authority(self):
        database = PaymentFlowDatabase()
        metadata = sqlalchemy.MetaData()
        engine = sqlalchemy.create_engine("sqlite:///:memory:")
        router = orders_module.create_orders_router(
            database, metadata, engine, IdentityLimiter(),
            get_optional_user=lambda: None,
            get_admin_user=lambda: None,
        )
        route = next(item for item in router.routes
                     if getattr(item, "path", None) == "/orders/payment/{token}/request")
        handler = getattr(route.endpoint, "__wrapped__", route.endpoint)

        def make_request():
            return Request({
                "type": "http", "http_version": "1.1", "method": "POST",
                "scheme": "https", "path": "/orders/payment/test-token/request",
                "raw_path": b"/orders/payment/test-token/request",
                "query_string": b"", "headers": [],
                "client": ("127.0.0.1", 12345), "server": ("testserver", 443),
            })

        gateway_payload = FakeGatewayResponse({
            "data": {"code": 100, "authority": "A000000000000000000000000000000099"},
        })
        async def run_two():
            return await asyncio.gather(
                handler(request=make_request(), token="test-token"),
                handler(request=make_request(), token="test-token"),
            )

        try:
            with patch.dict(os.environ, {"ZARINPAL_MERCHANT_ID": "test-merchant"}):
                with patch("orders_module.requests.post", return_value=gateway_payload) as gateway:
                    first, second = asyncio.run(run_two())
            self.assertEqual(first["authority"], second["authority"])
            self.assertEqual(gateway.call_count, 1)
            self.assertEqual(database.inserts, 1)
        finally:
            engine.dispose()


if __name__ == "__main__":
    unittest.main()

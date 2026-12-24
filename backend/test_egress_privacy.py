"""Privacy guard tests for external-service egress (no network or database)."""
import unittest
from unittest import mock

from fastapi import HTTPException

from egress import CURRENT_USER, Egress


class EgressPrivacyTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.user_token = CURRENT_USER.set({"id": 41})

    def tearDown(self):
        CURRENT_USER.reset(self.user_token)

    def test_constructor_is_ddl_free_and_explicit_initializer_creates_tables(self):
        import sqlalchemy

        engine = sqlalchemy.create_engine("sqlite://")
        metadata = sqlalchemy.MetaData()
        try:
            egress = Egress(object(), metadata, engine)
            self.assertEqual(sqlalchemy.inspect(engine).get_table_names(), [])
            egress.initialize_schema(engine)
            self.assertTrue({
                "egress_log", "egress_user_settings"
            }.issubset(set(sqlalchemy.inspect(engine).get_table_names())))
        finally:
            engine.dispose()

    async def test_unreadable_private_mode_blocks_external_call(self):
        egress = object.__new__(Egress)

        async def unreadable(_uid):
            raise RuntimeError("database unavailable")

        egress.is_private = unreadable
        with mock.patch("egress.run_in_threadpool", new=mock.AsyncMock()) as outbound:
            with self.assertRaises(HTTPException) as raised:
                await egress.run_external(lambda: "sent", "provider", "operation", ({"sequence": "ACGT"},))

        self.assertEqual(raised.exception.status_code, 503)
        self.assertIn("Privacy settings are temporarily unavailable", raised.exception.detail)
        outbound.assert_not_awaited()

    async def test_enabled_private_mode_blocks_external_call(self):
        egress = object.__new__(Egress)

        async def private(_uid):
            return True

        egress.is_private = private
        with mock.patch("egress.run_in_threadpool", new=mock.AsyncMock()) as outbound:
            with self.assertRaises(HTTPException) as raised:
                await egress.run_external(lambda: "sent", "provider", "operation", ())

        self.assertEqual(raised.exception.status_code, 403)
        outbound.assert_not_awaited()

    async def test_verified_non_private_mode_allows_external_call(self):
        egress = object.__new__(Egress)

        async def not_private(_uid):
            return False

        egress.is_private = not_private
        egress._safe_record = mock.AsyncMock()
        with mock.patch("egress.run_in_threadpool", new=mock.AsyncMock(return_value="external-result")) as outbound:
            result = await egress.run_external(lambda: "sent", "provider", "operation", ())

        self.assertEqual(result, "external-result")
        outbound.assert_awaited_once()
        egress._safe_record.assert_awaited_once_with(41, "provider", "operation", (), "ok")


if __name__ == "__main__":
    unittest.main()

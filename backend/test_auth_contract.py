"""Static contract tests for atomic one-time authentication token consumption."""
import ast
from pathlib import Path
import hashlib
import unittest
from datetime import datetime, timedelta, timezone

import sqlalchemy as sa

MAIN = Path(__file__).with_name("main.py")


def _function(name):
    tree = ast.parse(MAIN.read_text(encoding="utf-8"))
    return next(
        node for node in tree.body
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and node.name == name
    )


def _call_name(node):
    if isinstance(node, ast.Call):
        return _call_name(node.func)
    if isinstance(node, ast.Attribute):
        parent = _call_name(node.value)
        return f"{parent}.{node.attr}" if parent else node.attr
    if isinstance(node, ast.Name):
        return node.id
    return ""


class AuthTokenContractTests(unittest.TestCase):
    def test_one_time_token_is_claimed_by_conditional_update_returning(self):
        function = _function("_auth_token_claim_statement")
        source = ast.unparse(function)
        self.assertIn("table.update()", source)
        self.assertIn("table.c.token_hash == _token_digest(raw)", source)
        self.assertIn("table.c.purpose == purpose", source)
        self.assertIn("table.c.used_at.is_(None)", source)
        self.assertIn("table.c.expires_at > now", source)
        self.assertIn(".returning(*table.c)", source)
        consume = ast.unparse(_function("_consume_auth_token"))
        self.assertIn("_auth_token_claim_statement(raw, purpose, now)", consume)
        self.assertIn("database.transaction()", consume)
        self.assertIn("database.fetch_one(statement)", consume)

    def test_claim_is_one_time_on_real_sqlite_database(self):
        # Exercise the exact statement builder used by production without importing
        # the application or connecting to its production database.
        module = ast.parse(MAIN.read_text(encoding="utf-8"))
        namespace = {"datetime": datetime, "auth_tokens": None}
        builder = next(
            node for node in module.body
            if isinstance(node, ast.FunctionDef) and node.name == "_auth_token_claim_statement"
        )
        # Compile only the pure builder with a test-owned SQLAlchemy table.
        isolated = ast.Module(body=[builder], type_ignores=[])
        code = compile(isolated, str(MAIN), "exec")
        metadata = sa.MetaData()
        tokens = sa.Table(
            "auth_tokens", metadata,
            sa.Column("token_hash", sa.String(64), primary_key=True),
            sa.Column("user_id", sa.Integer, nullable=False),
            sa.Column("purpose", sa.String(24), nullable=False),
            sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("used_at", sa.DateTime(timezone=True)),
        )
        namespace.update({
            "auth_tokens": tokens,
            "_token_digest": lambda raw: hashlib.sha256(raw.encode("utf-8")).hexdigest(),
        })
        exec(code, namespace)
        claim = namespace["_auth_token_claim_statement"]
        engine = sa.create_engine("sqlite:///:memory:")
        metadata.create_all(engine)
        now = datetime(2026, 12, 26, 9, 0, tzinfo=timezone.utc)
        with engine.begin() as connection:
            connection.execute(tokens.insert(), [
                {"token_hash": namespace["_token_digest"]("valid"), "user_id": 7,
                 "purpose": "reset_password", "expires_at": now + timedelta(minutes=5), "used_at": None},
                {"token_hash": namespace["_token_digest"]("expired"), "user_id": 8,
                 "purpose": "reset_password", "expires_at": now - timedelta(seconds=1), "used_at": None},
                {"token_hash": namespace["_token_digest"]("used"), "user_id": 9,
                 "purpose": "reset_password", "expires_at": now + timedelta(minutes=5), "used_at": now - timedelta(seconds=1)},
                {"token_hash": namespace["_token_digest"]("wrong-purpose"), "user_id": 10,
                 "purpose": "verify_email", "expires_at": now + timedelta(minutes=5), "used_at": None},
            ])
            statement = claim("valid", "reset_password", now, tokens)
            first = connection.execute(statement).mappings().first()
            second = connection.execute(statement).mappings().first()
            self.assertIsNotNone(first)
            self.assertEqual(first["user_id"], 7)
            self.assertIsNone(second)
            self.assertIsNone(connection.execute(
                claim("wrong-purpose", "reset_password", now, tokens)
            ).first())
            self.assertIsNone(connection.execute(
                claim("expired", "reset_password", now, tokens)
            ).first())
            self.assertIsNone(connection.execute(
                claim("used", "reset_password", now, tokens)
            ).first())
        engine.dispose()

    def test_claim_is_transactional_and_failed_claim_is_rejected(self):
        source = ast.unparse(_function("_consume_auth_token"))
        self.assertIn("database.transaction()", source)
        self.assertIn("if not row", source)
        self.assertIn("return None", source)
        self.assertIn("row_to_dict(row)", source)

    def test_password_creation_and_reset_enforce_bcrypt_byte_limit(self):
        register = ast.unparse(_function("register"))
        reset = ast.unparse(_function("reset_password"))
        register_check = "len(user.password.encode('utf-8')) > 72"
        reset_check = "len(req.new_password.encode('utf-8')) > 72"
        self.assertIn(register_check, register)
        self.assertIn(reset_check, reset)
        self.assertLess(register.index(register_check), register.index("get_password_hash"))
        self.assertLess(reset.index(reset_check), reset.index("get_password_hash"))

    def test_login_rejects_inputs_longer_than_bcrypt_byte_limit(self):
        source = ast.unparse(_function("login"))
        check = "len(form_data.password.encode('utf-8')) > 72"
        self.assertIn(check, source)
        self.assertLess(source.index(check), source.index("verify_password"))


if __name__ == "__main__":
    unittest.main()

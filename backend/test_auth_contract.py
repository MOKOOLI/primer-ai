"""Static contract tests for atomic one-time authentication token consumption."""
import ast
from pathlib import Path
import unittest

MAIN = Path(__file__).with_name("main.py")


def _function(name):
    tree = ast.parse(MAIN.read_text(encoding="utf-8"))
    return next(
        node for node in tree.body
        if isinstance(node, ast.AsyncFunctionDef) and node.name == name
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
        function = _function("_consume_auth_token")
        calls = [node for node in ast.walk(function) if isinstance(node, ast.Call)]
        fetch_calls = [node for node in calls if _call_name(node.func) == "database.fetch_one"]
        self.assertEqual(len(fetch_calls), 1)
        statement_name = fetch_calls[0].args[0]
        self.assertIsInstance(statement_name, ast.Name)
        statement = next(
            node.value for node in function.body
            if isinstance(node, ast.Assign)
            and any(
                isinstance(target, ast.Name) and target.id == statement_name.id
                for target in node.targets
            )
        )
        names = {_call_name(node.func) for node in ast.walk(statement) if isinstance(node, ast.Call)}
        self.assertIn("auth_tokens.update", names)
        self.assertTrue(any(name == "returning" or name.endswith(".returning") for name in names))
        self.assertNotIn("auth_tokens.select", names)
        source = ast.unparse(statement)
        self.assertIn("_token_digest(raw)", source)
        self.assertIn("auth_tokens.c.purpose == purpose", source)
        self.assertIn("auth_tokens.c.used_at.is_(None)", source)
        self.assertIn("auth_tokens.c.expires_at > now", source)

    def test_claim_is_transactional_and_failed_claim_is_rejected(self):
        source = ast.unparse(_function("_consume_auth_token"))
        self.assertIn("database.transaction()", source)
        self.assertIn("if not row", source)
        self.assertIn("return None", source)
        self.assertIn("row_to_dict(row)", source)

    def test_password_creation_and_reset_enforce_bcrypt_byte_limit(self):
        register = ast.unparse(_function("register"))
        reset = ast.unparse(_function("reset_password"))
        register_check = 'len(user.password.encode("utf-8")) > 72'
        reset_check = 'len(req.new_password.encode("utf-8")) > 72'
        self.assertIn(register_check, register)
        self.assertIn(reset_check, reset)
        self.assertLess(register.index(register_check), register.index("get_password_hash"))
        self.assertLess(reset.index(reset_check), reset.index("get_password_hash"))

    def test_login_rejects_inputs_longer_than_bcrypt_byte_limit(self):
        source = ast.unparse(_function("login"))
        check = 'len(form_data.password.encode("utf-8")) > 72'
        self.assertIn(check, source)
        self.assertLess(source.index(check), source.index("verify_password"))


if __name__ == "__main__":
    unittest.main()

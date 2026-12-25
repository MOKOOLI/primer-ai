"""Static contract tests for atomic one-time authentication token consumption."""
import ast
from pathlib import Path
import unittest


MAIN = Path(__file__).with_name("main.py")


def _consume_function():
    tree = ast.parse(MAIN.read_text(encoding="utf-8"))
    return next(
        node for node in tree.body
        if isinstance(node, ast.AsyncFunctionDef) and node.name == "_consume_auth_token"
    )


def _call_name(node):
    if isinstance(node, ast.Call):
        return _call_name(node.func)
    if isinstance(node, ast.Attribute):
        return f"{_call_name(node.value)}.{node.attr}" if _call_name(node.value) else node.attr
    if isinstance(node, ast.Name):
        return node.id
    return ""


class AuthTokenContractTests(unittest.TestCase):
    def test_one_time_token_is_claimed_by_conditional_update_returning(self):
        function = _consume_function()
        calls = [node for node in ast.walk(function) if isinstance(node, ast.Call)]
        fetch_calls = [node for node in calls if _call_name(node.func) == "database.fetch_one"]
        self.assertEqual(len(fetch_calls), 1, "Token consumption must use one atomic database claim.")
        statement_name = fetch_calls[0].args[0]
        self.assertIsInstance(statement_name, ast.Name)
        statement = next(
            node.value for node in function.body
            if isinstance(node, ast.Assign)
            and any(isinstance(target, ast.Name) and target.id == statement_name.id
                    for target in node.targets)
        )
        statement_calls = [node for node in ast.walk(statement) if isinstance(node, ast.Call)]
        call_names = {_call_name(node.func) for node in statement_calls}
        self.assertIn("auth_tokens.update", call_names)
        self.assertTrue(any(name == "returning" or name.endswith(".returning") for name in call_names))
        self.assertNotIn("auth_tokens.select", call_names)

        source = ast.unparse(statement)
        self.assertIn("auth_tokens.c.used_at.is_(None)", source)
        self.assertIn("auth_tokens.c.expires_at > now", source)
        self.assertIn("_token_digest(raw)", source)

    def test_claim_is_transactional_and_failed_claim_is_rejected(self):
        function = _consume_function()
        source = ast.unparse(function)
        self.assertIn("database.transaction()", source)
        self.assertIn("if not row", source)
        self.assertIn("return None", source)
        self.assertIn("row_to_dict(row)", source)

    def test_login_rejects_inputs_longer_than_bcrypt_byte_limit(self):
        tree = ast.parse(MAIN.read_text(encoding="utf-8"))
        login = next(
            node for node in tree.body
            if isinstance(node, ast.AsyncFunctionDef) and node.name == "login"
        )
        source = ast.unparse(login)
        self.assertIn("len(form_data.password.encode('utf-8')) > 72", source)
        self.assertLess(source.index("len(form_data.password.encode"), source.index("verify_password"))


if __name__ == "__main__":
    unittest.main()

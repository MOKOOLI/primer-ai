"""Static security contracts for idempotent Zarinpal payment callbacks."""
import ast
from pathlib import Path
import unittest


SOURCE = Path(__file__).with_name("orders_module.py")


def _callback():
    tree = ast.parse(SOURCE.read_text(encoding="utf-8"))
    return next(
        node for node in ast.walk(tree)
        if isinstance(node, ast.AsyncFunctionDef) and node.name == "zarinpal_callback"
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


def _database_call_expressions(callback, method):
    return [
        ast.unparse(node.args[0])
        for node in ast.walk(callback)
        if isinstance(node, ast.Call)
        and _call_name(node.func) == f"database.{method}"
        and node.args
    ]


class PaymentCallbackSecurityTests(unittest.TestCase):
    def test_callback_short_circuits_already_paid_payment(self):
        source = ast.unparse(_callback())
        self.assertIn("payment['status'] == 'paid'", source)
        self.assertIn("status='paid'", source)

    def test_payment_state_changes_are_conditional_and_return_claim(self):
        expressions = _database_call_expressions(_callback(), "fetch_one")
        payment_updates = [
            source for source in expressions
            if "payments_table.update()" in source
        ]
        self.assertGreaterEqual(len(payment_updates), 3)
        for source in payment_updates:
            self.assertIn("payments_table.c.status != 'paid'", source)
            self.assertIn(".returning(", source)

    def test_order_downgrades_cannot_overwrite_paid_status(self):
        expressions = _database_call_expressions(_callback(), "execute")
        order_updates = [
            source for source in expressions
            if "orders_table.update()" in source
        ]
        self.assertGreaterEqual(len(order_updates), 2)
        for source in order_updates:
            self.assertIn("orders_table.c.status != 'paid'", source)

    def test_public_payment_routes_have_rate_limits(self):
        tree = ast.parse(SOURCE.read_text(encoding="utf-8"))
        functions = {
            node.name: node for node in ast.walk(tree)
            if isinstance(node, ast.AsyncFunctionDef)
        }
        expected = {
            "public_quote": "30/minute",
            "request_payment": "5/hour",
        }
        for name, limit in expected.items():
            decorators = [ast.unparse(item) for item in functions[name].decorator_list]
            self.assertTrue(
                any("limiter.limit" in item and limit in item for item in decorators),
                f"{name} must be rate limited to {limit}",
            )
            request_parameters = [
                argument for argument in functions[name].args.args
                if argument.arg == "request"
            ]
            self.assertTrue(request_parameters, f"{name} must expose Request for SlowAPI.")
            self.assertEqual(ast.unparse(request_parameters[0].annotation), "Request")


if __name__ == "__main__":
    unittest.main()

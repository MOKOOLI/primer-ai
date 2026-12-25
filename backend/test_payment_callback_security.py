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


class PaymentCallbackSecurityTests(unittest.TestCase):
    def test_callback_short_circuits_already_paid_payment(self):
        callback = _callback()
        source = ast.unparse(callback)
        self.assertIn('payment["status"] == "paid"', source)
        self.assertIn('status=paid', source)

    def test_payment_state_changes_are_conditional_and_return_claim(self):
        callback = _callback()
        updates = [
            node for node in ast.walk(callback)
            if isinstance(node, ast.Call) and _call_name(node.func) == "payments_table.update"
        ]
        self.assertGreaterEqual(len(updates), 3)
        for update in updates:
            source = ast.unparse(update)
            self.assertIn("payments_table.c.status != 'paid'", source)
            self.assertIn("returning", source)

    def test_order_downgrades_cannot_overwrite_paid_status(self):
        callback = _callback()
        updates = [
            node for node in ast.walk(callback)
            if isinstance(node, ast.Call) and _call_name(node.func) == "orders_table.update"
        ]
        self.assertGreaterEqual(len(updates), 2)
        for update in updates:
            self.assertIn("orders_table.c.status != 'paid'", ast.unparse(update))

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


if __name__ == "__main__":
    unittest.main()

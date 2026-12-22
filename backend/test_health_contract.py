"""Static route-contract checks that do not import production credentials or services."""
import ast
from pathlib import Path
import unittest


BACKEND = Path(__file__).parent


def _routes():
    tree = ast.parse((BACKEND / "main.py").read_text(encoding="utf-8"))
    found = {}
    for node in tree.body:
        if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            continue
        for decorator in node.decorator_list:
            if not isinstance(decorator, ast.Call) or not isinstance(decorator.func, ast.Attribute):
                continue
            owner = decorator.func.value
            if not isinstance(owner, ast.Name) or owner.id != "app" or not decorator.args:
                continue
            path = decorator.args[0]
            if isinstance(path, ast.Constant) and isinstance(path.value, str):
                found.setdefault((decorator.func.attr.upper(), path.value), []).append(node)
    return found


class HealthRouteContractTests(unittest.TestCase):
    def test_root_supports_get_and_head(self):
        routes = _routes()
        self.assertIn(("GET", "/"), routes)
        self.assertIn(("HEAD", "/"), routes)
        head = routes[("HEAD", "/")][0]
        self.assertEqual(head.name, "read_root_head")
        calls = [node for node in ast.walk(head) if isinstance(node, ast.Call)]
        self.assertTrue(any(isinstance(call.func, ast.Name) and call.func.id == "Response"
                            for call in calls))
        self.assertTrue(any(isinstance(keyword.value, ast.Dict) and
                            any(isinstance(key, ast.Constant) and key.value == "content-length"
                                for key in keyword.value.keys)
                            for call in calls for keyword in call.keywords))

    def test_liveness_and_database_readiness_are_separate_get_routes(self):
        routes = _routes()
        self.assertIn(("GET", "/health/live"), routes)
        self.assertIn(("GET", "/health"), routes)
        self.assertTrue(any(isinstance(node, ast.AsyncFunctionDef)
                            for node in routes[("GET", "/health")]))


if __name__ == "__main__":
    unittest.main()

import unittest
from unittest.mock import patch

from pharma_workspace import _is_production_runtime


class ProductionRuntimeDetectionTests(unittest.TestCase):
    def test_render_runtime_is_production_without_explicit_env_flag(self):
        with patch.dict("os.environ", {"RENDER": "true"}, clear=True):
            self.assertTrue(_is_production_runtime())

    def test_explicit_production_env_is_supported(self):
        with patch.dict("os.environ", {"ENV": "production"}, clear=True):
            self.assertTrue(_is_production_runtime())

    def test_local_runtime_is_not_production(self):
        with patch.dict("os.environ", {}, clear=True):
            self.assertFalse(_is_production_runtime())

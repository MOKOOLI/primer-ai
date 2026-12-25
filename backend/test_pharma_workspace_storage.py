import unittest
from unittest.mock import patch

from pharma_workspace import _is_production_runtime, _vault_storage_configuration_error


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

    def test_missing_required_settings_are_not_configured(self):
        self.assertEqual(
            _vault_storage_configuration_error({}),
            "Private document storage is not configured",
        )

    def test_render_rejects_http_endpoint_in_readiness_and_upload_config(self):
        env = {
            "RENDER": "true",
            "PHARMA_STORAGE_BUCKET": "private",
            "PHARMA_STORAGE_ACCESS_KEY_ID": "access",
            "PHARMA_STORAGE_SECRET_ACCESS_KEY": "secret",
            "PHARMA_STORAGE_PRIVATE_BUCKET_ACK": "true",
            "PHARMA_STORAGE_ENDPOINT_URL": "http://storage.example",
        }
        self.assertEqual(
            _vault_storage_configuration_error(env),
            "Private document storage endpoint must use HTTPS",
        )

    def test_render_accepts_https_endpoint(self):
        env = {
            "RENDER": "true",
            "PHARMA_STORAGE_BUCKET": "private",
            "PHARMA_STORAGE_ACCESS_KEY_ID": "access",
            "PHARMA_STORAGE_SECRET_ACCESS_KEY": "secret",
            "PHARMA_STORAGE_PRIVATE_BUCKET_ACK": "true",
            "PHARMA_STORAGE_ENDPOINT_URL": "https://storage.example",
        }
        self.assertIsNone(_vault_storage_configuration_error(env))

    def test_local_http_endpoint_remains_available_for_development(self):
        env = {
            "PHARMA_STORAGE_BUCKET": "private",
            "PHARMA_STORAGE_ACCESS_KEY_ID": "access",
            "PHARMA_STORAGE_SECRET_ACCESS_KEY": "secret",
            "PHARMA_STORAGE_PRIVATE_BUCKET_ACK": "true",
            "PHARMA_STORAGE_ENDPOINT_URL": "http://localhost:9000",
        }
        self.assertIsNone(_vault_storage_configuration_error(env))

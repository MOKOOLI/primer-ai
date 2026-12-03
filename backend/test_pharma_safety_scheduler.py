"""Tests for the Render Cron scheduler entrypoint."""
import contextlib
import io
import os
import unittest
from unittest.mock import Mock, patch

import requests

import pharma_safety_scheduler


class PharmaSafetySchedulerTests(unittest.TestCase):
    VALID_PAYLOAD = {
        "status": "completed", "users_due": 2, "users_checked": 2, "run_id": 9,
    }

    def test_missing_configuration_fails_without_network_call(self):
        with patch.dict(os.environ, {}, clear=True), patch.object(
            pharma_safety_scheduler.requests, "post"
        ) as post, contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(pharma_safety_scheduler.main(), 2)
        post.assert_not_called()

    def test_rejects_non_https_api_url(self):
        with patch.dict(os.environ, {
            "BIOAIFLOW_API_URL": "http://primer-ai.onrender.com",
            "PHARMA_SCHEDULER_SECRET": "test-secret",
        }, clear=True), patch.object(
            pharma_safety_scheduler.requests, "post"
        ) as post, contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(pharma_safety_scheduler.main(), 2)
        post.assert_not_called()

    def test_rejects_ambiguous_or_unsafe_api_origins(self):
        invalid_urls = (
            "https://user:pass@primer-ai.onrender.com",
            "https://primer-ai.onrender.com.evil.test",
            "https://primer-ai.onrender.com:8443",
            "https://primer-ai.onrender.com/path",
            "https://primer-ai.onrender.com?next=evil",
            "https://127.0.0.1",
            "https://localhost",
            "https://primer-ai.onrender.com#fragment",
        )
        for api_url in invalid_urls:
            with self.subTest(api_url=api_url), patch.dict(os.environ, {
                "BIOAIFLOW_API_URL": api_url,
                "PHARMA_SCHEDULER_SECRET": "test-secret",
            }, clear=True), patch.object(
                pharma_safety_scheduler.requests, "post"
            ) as post, contextlib.redirect_stderr(io.StringIO()):
                self.assertEqual(pharma_safety_scheduler.main(), 2)
                post.assert_not_called()

    def test_posts_with_secret_without_following_redirects(self):
        response = Mock(status_code=200)
        response.json.return_value = self.VALID_PAYLOAD
        with patch.dict(os.environ, {
            "BIOAIFLOW_API_URL": "https://primer-ai.onrender.com/",
            "PHARMA_SCHEDULER_SECRET": "test-secret",
        }, clear=True), patch.object(
            pharma_safety_scheduler.requests, "post", return_value=response
        ) as post, contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(pharma_safety_scheduler.main(), 0)

        post.assert_called_once_with(
            "https://primer-ai.onrender.com/pharma/alerts/internal/scheduler/run",
            headers={
                "X-Pharma-Scheduler-Token": "test-secret",
                "Accept": "application/json",
            },
            timeout=(10, 900),
            allow_redirects=False,
        )

    def test_partial_cycle_is_a_successful_cron_execution(self):
        response = Mock(status_code=200)
        response.json.return_value = {
            "status": "partial", "users_due": 3, "users_checked": 2, "run_id": 10,
        }
        with patch.dict(os.environ, {
            "BIOAIFLOW_API_URL": "https://primer-ai.onrender.com",
            "PHARMA_SCHEDULER_SECRET": "test-secret",
        }, clear=True), patch.object(
            pharma_safety_scheduler.requests, "post", return_value=response
        ), contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(pharma_safety_scheduler.main(), 0)

    def test_unexpected_status_returns_failure(self):
        response = Mock(status_code=200)
        response.json.return_value = {**self.VALID_PAYLOAD, "status": "running"}
        with patch.dict(os.environ, {
            "BIOAIFLOW_API_URL": "https://primer-ai.onrender.com",
            "PHARMA_SCHEDULER_SECRET": "test-secret",
        }, clear=True), patch.object(
            pharma_safety_scheduler.requests, "post", return_value=response
        ), contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(pharma_safety_scheduler.main(), 1)

    def test_redirect_response_is_rejected_without_parsing_body(self):
        response = Mock(status_code=302)
        with patch.dict(os.environ, {
            "BIOAIFLOW_API_URL": "https://primer-ai.onrender.com",
            "PHARMA_SCHEDULER_SECRET": "test-secret",
        }, clear=True), patch.object(
            pharma_safety_scheduler.requests, "post", return_value=response
        ), contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(pharma_safety_scheduler.main(), 1)
        response.json.assert_not_called()

    def test_non_object_json_is_rejected(self):
        response = Mock(status_code=200)
        response.json.return_value = ["unexpected", "payload"]
        with patch.dict(os.environ, {
            "BIOAIFLOW_API_URL": "https://primer-ai.onrender.com",
            "PHARMA_SCHEDULER_SECRET": "test-secret",
        }, clear=True), patch.object(
            pharma_safety_scheduler.requests, "post", return_value=response
        ), contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(pharma_safety_scheduler.main(), 1)

    def test_incomplete_or_invalid_counters_are_rejected(self):
        invalid_payloads = (
            {"status": "completed"},
            {**self.VALID_PAYLOAD, "users_due": -1},
            {**self.VALID_PAYLOAD, "users_checked": 3},
            {**self.VALID_PAYLOAD, "users_checked": True},
            {**self.VALID_PAYLOAD, "run_id": False},
        )
        for payload in invalid_payloads:
            with self.subTest(payload=payload):
                self.assertFalse(pharma_safety_scheduler._valid_scheduler_payload(payload))

    def test_invalid_json_fails_without_exposing_secret(self):
        response = Mock(status_code=200)
        response.json.side_effect = ValueError("upstream body contains sensitive data")
        stderr = io.StringIO()
        with patch.dict(os.environ, {
            "BIOAIFLOW_API_URL": "https://primer-ai.onrender.com",
            "PHARMA_SCHEDULER_SECRET": "test-secret",
        }, clear=True), patch.object(
            pharma_safety_scheduler.requests, "post", return_value=response
        ), contextlib.redirect_stderr(stderr):
            self.assertEqual(pharma_safety_scheduler.main(), 1)
        self.assertNotIn("test-secret", stderr.getvalue())
        self.assertNotIn("sensitive data", stderr.getvalue())

    def test_http_failure_is_sanitized(self):
        response = Mock(status_code=503)
        stderr = io.StringIO()
        with patch.dict(os.environ, {
            "BIOAIFLOW_API_URL": "https://primer-ai.onrender.com",
            "PHARMA_SCHEDULER_SECRET": "test-secret",
        }, clear=True), patch.object(
            pharma_safety_scheduler.requests, "post", return_value=response
        ), contextlib.redirect_stderr(stderr):
            self.assertEqual(pharma_safety_scheduler.main(), 1)
        self.assertNotIn("test-secret", stderr.getvalue())


if __name__ == "__main__":
    unittest.main()

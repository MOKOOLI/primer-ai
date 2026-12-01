"""Privacy regression tests for Telegram research-order notifications."""
import asyncio
import os
import unittest
from unittest.mock import patch

import orders_module


class FakeTelegramResponse:
    ok = True
    status_code = 200

    @staticmethod
    def json():
        return {"ok": True}


class TelegramOrderPrivacyTests(unittest.TestCase):
    ORDER = {
        "order_code": "BF-TEST12345",
        "created_at": "2026-11-30T12:00:00Z",
        "service_groups": '["bioinformatics"]',
        "services": '["PRIVATE CUSTOM SERVICE TEXT"]',
        "deliverables": '["CONFIDENTIAL DELIVERABLE"]',
        "deadline": "urgent",
        "budget_range": "over_40m",
        "full_name": "PRIVATE CUSTOMER NAME",
        "email": "private.customer@example.test",
        "phone": "+989121234567",
        "institution": "PRIVATE UNIVERSITY",
        "project_title": "CONFIDENTIAL PROJECT TITLE",
        "discipline": "PRIVATE DISCIPLINE",
        "data_type": "PRIVATE DATA TYPE",
        "sample_size": "PRIVATE SAMPLE SIZE",
        "methods_software": "PRIVATE METHODS",
        "project_summary": "CONFIDENTIAL PROJECT DESCRIPTION",
        "target_journal": "PRIVATE TARGET JOURNAL",
        "file_link": "https://private.example.test/file",
        "additional_notes": "PRIVATE NOTES",
    }

    def test_public_alert_contains_no_customer_or_project_details(self):
        sent = []

        def fake_post(url, json, timeout):
            sent.append(json)
            return FakeTelegramResponse()

        with patch.dict(os.environ, {
            "TELEGRAM_BOT_TOKEN": "test-token",
            "TELEGRAM_CHAT_ID": "public-channel",
        }, clear=True), patch("orders_module.requests.post", side_effect=fake_post):
            status = asyncio.run(orders_module._notify_telegram_new_order(self.ORDER))

        self.assertEqual(status, "sent_public_only")
        self.assertEqual(len(sent), 1)
        message = sent[0]["text"]
        self.assertIn("BF-TEST12345", message)
        for private_value in (
            "PRIVATE CUSTOMER NAME", "private.customer@example.test", "+989121234567",
            "PRIVATE UNIVERSITY", "CONFIDENTIAL PROJECT TITLE", "PRIVATE CUSTOM SERVICE TEXT",
            "CONFIDENTIAL DELIVERABLE", "CONFIDENTIAL PROJECT DESCRIPTION",
            "PRIVATE TARGET JOURNAL", "private.example.test", "PRIVATE NOTES",
            "بیش از ۴۰ میلیون تومان", "فوری؛ نیازمند بررسی",
        ):
            self.assertNotIn(private_value, message)

    def test_full_receipt_is_sent_only_to_distinct_private_admin_chat(self):
        sent = []

        def fake_post(url, json, timeout):
            sent.append((json.get("chat_id"), json["text"]))
            return FakeTelegramResponse()

        with patch.dict(os.environ, {
            "TELEGRAM_BOT_TOKEN": "test-token",
            "TELEGRAM_CHAT_ID": "public-channel",
            "TELEGRAM_ADMIN_CHAT_ID": "private-admin-chat",
        }, clear=True), patch("orders_module.requests.post", side_effect=fake_post):
            status = asyncio.run(orders_module._notify_telegram_new_order(self.ORDER))

        self.assertEqual(status, "sent")
        self.assertEqual([chat for chat, _ in sent], ["public-channel", "private-admin-chat"])
        self.assertNotIn("PRIVATE CUSTOMER NAME", sent[0][1])
        self.assertIn("PRIVATE CUSTOMER NAME", sent[1][1])
        self.assertIn("CONFIDENTIAL PROJECT DESCRIPTION", sent[1][1])


class OrderServiceGroupContractTests(unittest.TestCase):
    def test_frontend_service_group_ids_are_accepted_by_backend(self):
        # Keep these IDs aligned with the selectable groups in frontend/src/app/orders/page.tsx.
        frontend_group_ids = {
            "gene", "crispr", "docking", "bioinformatics", "omics",
            "statistics", "lab", "design", "publication",
        }
        self.assertTrue(
            frontend_group_ids.issubset(orders_module.ALLOWED_SERVICE_GROUPS),
            "Every order-form service group must be accepted by the backend.",
        )

    def test_legacy_study_design_group_remains_accepted(self):
        self.assertIn("study_design", orders_module.ALLOWED_SERVICE_GROUPS)


if __name__ == "__main__":
    unittest.main()

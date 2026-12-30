"""Federated regulatory landscape API contract tests."""
import asyncio
import unittest
from datetime import datetime, timezone
from unittest.mock import patch

from fastapi import APIRouter, HTTPException

import pharma_routes_research as routes


class RegulatoryLandscapeRouteTests(unittest.TestCase):
    def setUp(self):
        async def cached(key, loader, ttl):
            return loader(), datetime(2026, 12, 30, tzinfo=timezone.utc)
        self.router = APIRouter()
        routes.register_research_routes(
            self.router, get_current_user=lambda: None, cached=cached,
            load_drug=None, egress=None,
        )
        self.endpoint = next(
            route.endpoint for route in self.router.routes
            if getattr(route, "path", None) == "/regulatory/landscape"
        )

    @patch.object(routes, "search_clinical_trials")
    @patch.object(routes, "search_ema_records")
    @patch.object(routes, "fetch_ema_dataset")
    @patch.object(routes, "lookup_fda_approvals", return_value={"total": 1, "items": [{"application_number": "NDA123"}]})
    @patch.object(routes, "lookup_fda_labels")
    def test_federates_four_sources_without_claiming_identity(
        self, fda, fda_apps, ema_fetch, ema_search, trials
    ):
        fda.return_value = {"total": 1, "items": [{"set_id": "abc", "source_url": "https://example.org/fda"}]}
        ema_fetch.side_effect = lambda kind: {
            "kind": kind, "label": kind, "timestamp": "2026-12-30",
            "total_records": 1, "records": [], "source_url": "https://example.org/ema",
        }
        ema_search.return_value = [{
            "dataset": "medicines", "name": "Example medicine", "event_date": "2026-01-01",
            "source_url": "https://www.ema.europa.eu/en/medicines/example",
        }]
        trials.return_value = {
            "total_matches": 1, "returned": 1, "retrieved_at": "2026-12-30T00:00:00Z",
            "source_url": "https://clinicaltrials.gov/search?term=example",
            "items": [{"id": "NCT00000001", "record_type": "clinical_trial_registration"}],
        }
        result = asyncio.run(self.endpoint(q="Example medicine", limit=5, user={"id": 1}))
        self.assertEqual(result["status"], "available")
        self.assertEqual(result["identity_resolution"], "query_match_only")
        self.assertEqual(len(result["sources"]), 4)
        self.assertEqual(result["sources"][0]["items"][0]["regulatory_meaning"], "label_record_not_approval_proof")
        self.assertEqual(result["sources"][1]["provider"], "FDA Drugs@FDA Applications")
        self.assertEqual(result["sources"][2]["items"][0]["jurisdiction"], "European Union")
        self.assertEqual(result["sources"][3]["items"][0]["record_type"], "clinical_trial_registration")
        self.assertIn("not verified", result["interpretation"]["cross_source"])

    @patch.object(routes, "search_clinical_trials", side_effect=RuntimeError("offline"))
    @patch.object(routes, "search_ema_records", return_value=[])
    @patch.object(routes, "fetch_ema_dataset")
    @patch.object(routes, "lookup_fda_approvals", return_value={"total": 0, "items": []})
    @patch.object(routes, "lookup_fda_labels", return_value={"total": 0, "items": []})
    def test_returns_partial_result_when_one_source_fails(self, fda, fda_apps, ema_fetch, ema_search, trials):
        ema_fetch.side_effect = lambda kind: {
            "kind": kind, "label": kind, "timestamp": "",
            "total_records": 0, "records": [], "source_url": "https://example.org/ema",
        }
        result = asyncio.run(self.endpoint(q="Example medicine", limit=5, user={"id": 1}))
        self.assertEqual(result["status"], "partial")
        self.assertEqual(result["sources"][3]["status"], "failed")

    @patch.object(routes, "search_clinical_trials")
    @patch.object(routes, "search_ema_records")
    @patch.object(routes, "fetch_ema_dataset", side_effect=RuntimeError("offline"))
    @patch.object(routes, "lookup_fda_approvals", side_effect=RuntimeError("offline"))
    @patch.object(routes, "lookup_fda_labels", side_effect=RuntimeError("offline"))
    def test_fails_closed_when_all_sources_are_unavailable(self, fda, fda_apps, ema_fetch, ema_search, trials):
        trials.return_value = {"total_matches": 0, "returned": 0, "items": [],
                               "retrieved_at": "2026-12-30T00:00:00Z", "source_url": "https://example.org"}
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(self.endpoint(q="Example medicine", limit=5, user={"id": 1}))
        self.assertEqual(raised.exception.status_code, 502)

    def test_query_and_limit_are_validated_by_fastapi_contract(self):
        route = next(route for route in self.router.routes
                     if getattr(route, "path", None) == "/regulatory/landscape")
        params = {item.name: item for item in route.dependant.query_params}
        self.assertEqual(params["q"].field_info.min_length, 2)
        self.assertEqual(params["q"].field_info.max_length, 120)
        self.assertEqual(params["limit"].field_info.ge, 1)
        self.assertEqual(params["limit"].field_info.le, 20)


if __name__ == "__main__":
    unittest.main()

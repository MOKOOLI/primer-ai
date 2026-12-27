"""Tests for authenticated read-only pharma source discovery route contracts."""
import asyncio
import unittest

from starlette.requests import Request
from fastapi import HTTPException

from pharma_company_connectors import CompanySourceError
from pharma_company_source_routes import create_company_source_router


def fake_request():
    return Request({
        "type": "http",
        "http_version": "1.1",
        "method": "GET",
        "scheme": "https",
        "path": "/api/companies/sources/clinical-trials",
        "raw_path": b"/api/companies/sources/clinical-trials",
        "query_string": b"",
        "headers": [],
        "client": ("127.0.0.1", 12345),
        "server": ("testserver", 443),
    })


class FakeConnectors:
    async def clinical_trials_sponsor_search(self, q, page_size, cursor):
        return {"provider": "ClinicalTrials.gov", "items": [], "candidate_only": True,
                "query": q, "page_size": page_size, "cursor": cursor}

    async def europe_pmc_affiliation_search(self, q, page_size, cursor):
        return {"provider": "Europe PMC", "items": [], "candidate_only": True,
                "query": q, "page_size": page_size, "cursor": cursor}

    async def openfda_manufacturer_search(self, q, page_size, cursor):
        return {"provider": "openFDA", "items": [], "candidate_only": True,
                "query": q, "page_size": page_size, "cursor": cursor}


class FailingConnectors:
    async def clinical_trials_sponsor_search(self, q, page_size, cursor):
        raise CompanySourceError("upstream temporarily unavailable")


class PharmaCompanySourceRouteTests(unittest.TestCase):
    def setUp(self):
        self.router = create_company_source_router(
            get_current_user=lambda: {"id": 7, "email": "researcher@example.org"},
            connectors=FakeConnectors(),
        )
        self.routes = {route.path: route.endpoint for route in self.router.routes}

    def test_clinical_trials_route_returns_candidate_only_payload(self):
        endpoint = self.routes["/api/companies/sources/clinical-trials"]
        result = asyncio.run(endpoint(fake_request(), q="Example Pharma", page_size=10, cursor=None, user={"id": 7}))
        self.assertEqual(result["provider"], "ClinicalTrials.gov")
        self.assertTrue(result["candidate_only"])
        self.assertEqual(result["query"], "Example Pharma")

    def test_europe_pmc_route_returns_candidate_only_payload(self):
        endpoint = self.routes["/api/companies/sources/europe-pmc"]
        result = asyncio.run(endpoint(fake_request(), q="Example Pharma", page_size=10, cursor="*",
                                      user={"id": 7}))
        self.assertEqual(result["provider"], "Europe PMC")
        self.assertTrue(result["candidate_only"])

    def test_openfda_route_returns_candidate_only_payload(self):
        endpoint = self.routes["/api/companies/sources/openfda"]
        result = asyncio.run(endpoint(fake_request(), q="Example Pharma", page_size=10, cursor=20,
                                      user={"id": 7}))
        self.assertEqual(result["provider"], "openFDA")
        self.assertTrue(result["candidate_only"])
        self.assertEqual(result["cursor"], 20)

    def test_upstream_errors_are_not_returned_as_raw_exceptions(self):
        router = create_company_source_router(
            get_current_user=lambda: {"id": 7},
            connectors=FailingConnectors(),
        )
        endpoint = next(route.endpoint for route in router.routes
                        if route.path == "/api/companies/sources/clinical-trials")
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(endpoint(fake_request(), q="Example Pharma", page_size=10,
                                 cursor=None, user={"id": 7}))
        self.assertEqual(raised.exception.status_code, 503)


if __name__ == "__main__":
    unittest.main()

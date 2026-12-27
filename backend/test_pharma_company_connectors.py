"""Contract tests for source-attributed pharma company connectors."""
import asyncio
import unittest

import requests

from pharma_company_connectors import CompanySourceError, PharmaCompanyConnectors


class FakeResponse:
    def __init__(self, payload, status=200, headers=None):
        self.payload = payload
        self.status_code = status
        self.headers = headers or {}

    def json(self):
        return self.payload

    def raise_for_status(self):
        if self.status_code >= 400:
            raise requests.HTTPError(f"HTTP {self.status_code}")


class FakeGet:
    def __init__(self, responses):
        self.responses = list(responses)
        self.calls = []

    def __call__(self, url, **kwargs):
        self.calls.append((url, kwargs))
        return self.responses.pop(0)


class PharmaCompanyConnectorTests(unittest.TestCase):
    def test_clinical_trials_sponsor_search_returns_candidates_not_identity_claims(self):
        fake = FakeGet([FakeResponse({
            "totalCount": 1,
            "studies": [{
                "protocolSection": {
                    "identificationModule": {"nctId": "NCT00000001", "briefTitle": "Example study"},
                    "sponsorCollaboratorsModule": {
                        "leadSponsor": {"name": "Example Pharma Ltd", "class": "INDUSTRY"},
                        "collaborators": [{"name": "Research Hospital"}],
                    },
                    "statusModule": {"overallStatus": "RECRUITING"},
                }
            }],
            "nextPageToken": "next-token",
        })])
        connector = PharmaCompanyConnectors(request_get=fake, minimum_interval=0)
        result = asyncio.run(connector.clinical_trials_sponsor_search("Example Pharma", page_size=10))
        self.assertEqual(result["provider"], "ClinicalTrials.gov")
        self.assertEqual(len(result["items"]), 2)
        self.assertEqual(result["items"][0]["registry_role"], "lead_sponsor")
        self.assertEqual(result["items"][1]["registry_role"], "collaborator")
        self.assertEqual(result["items"][0]["match_status"], "candidate_only")
        self.assertEqual(result["next_cursor"], "next-token")
        self.assertEqual(fake.calls[0][1]["timeout"], (5, 20))
        self.assertFalse(fake.calls[0][1]["allow_redirects"])

    def test_europe_pmc_affiliation_search_normalizes_publication_identifiers(self):
        fake = FakeGet([FakeResponse({
            "hitCount": 1,
            "resultList": {"nextCursorMark": "cursor-2", "result": [{
                "id": "123", "source": "MED", "doi": "10.1000/example",
                "pmid": "123456", "pmcid": "PMC123", "title": "A drug discovery paper",
                "authorString": "A Author", "journalTitle": "Example Journal",
                "firstPublicationDate": "2025-04",
            }]},
        })])
        connector = PharmaCompanyConnectors(request_get=fake, minimum_interval=0)
        result = asyncio.run(connector.europe_pmc_affiliation_search("Example Pharma"))
        self.assertEqual(result["total_count"], 1)
        self.assertEqual(result["items"][0]["doi"], "10.1000/example")
        self.assertEqual(result["items"][0]["publication_date"], "2025-04")
        self.assertEqual(result["items"][0]["match_status"], "affiliation_candidate_only")
        self.assertEqual(result["next_cursor"], "cursor-2")

    def test_openfda_manufacturer_search_keeps_product_hits_as_candidates(self):
        fake = FakeGet([FakeResponse({
            "meta": {"results": {"total": 1}},
            "results": [{"openfda": {
                "manufacturer_name": ["Example Pharma Ltd"],
                "brand_name": ["ExampleBrand"],
                "generic_name": ["example ingredient"],
                "product_ndc": ["00000-0000"],
                "application_number": ["NDA000000"],
            }}],
        })])
        connector = PharmaCompanyConnectors(request_get=fake, minimum_interval=0)
        result = asyncio.run(connector.openfda_manufacturer_search("Example Pharma"))
        self.assertEqual(result["total_count"], 1)
        self.assertEqual(result["items"][0]["manufacturer_names"], ["Example Pharma Ltd"])
        self.assertEqual(result["items"][0]["match_status"], "manufacturer_candidate_only")

    def test_external_redirect_is_never_followed(self):
        fake = FakeGet([FakeResponse({}, status=302, headers={"Location": "https://attacker.example/collect"})])
        connector = PharmaCompanyConnectors(request_get=fake, minimum_interval=0)
        with self.assertRaises(CompanySourceError):
            asyncio.run(connector.clinical_trials_sponsor_search("Example Pharma"))
        self.assertEqual(len(fake.calls), 1)
        self.assertFalse(fake.calls[0][1]["allow_redirects"])

    def test_rate_limit_retries_are_bounded_and_respect_retry_after(self):
        fake = FakeGet([
            FakeResponse({}, status=429, headers={"Retry-After": "0"}),
            FakeResponse({"totalCount": 0, "studies": []}),
        ])
        connector = PharmaCompanyConnectors(request_get=fake, minimum_interval=0)
        result = asyncio.run(connector.clinical_trials_sponsor_search("Example Pharma"))
        self.assertEqual(result["items"], [])
        self.assertEqual(len(fake.calls), 2)

    def test_invalid_terms_and_cursors_are_rejected_before_network(self):
        fake = FakeGet([])
        connector = PharmaCompanyConnectors(request_get=fake, minimum_interval=0)
        with self.assertRaises(ValueError):
            asyncio.run(connector.clinical_trials_sponsor_search("x"))
        with self.assertRaises(ValueError):
            asyncio.run(connector.clinical_trials_sponsor_search("Example Pharma", cursor="bad\nvalue"))
        self.assertEqual(fake.calls, [])


if __name__ == "__main__":
    unittest.main()

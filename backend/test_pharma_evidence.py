import unittest
from unittest.mock import Mock, patch

import requests

from pharma_evidence import (
    MAX_RESPONSE_BYTES, _fetch_json, load_chembl_activities, load_clinical_study, search_clinical_trials,
)


class SourceResponse:
    def __init__(self, status=200, chunks=None, payload=None):
        self.status_code = status
        self.chunks = chunks if chunks is not None else [payload or b'{"ok": true}']
        self.headers = {}

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def raise_for_status(self):
        if self.status_code >= 400:
            raise requests.HTTPError(f"status {self.status_code}")

    def iter_content(self, chunk_size):
        yield from self.chunks


class PharmaEvidenceFetchTests(unittest.TestCase):
    @patch("pharma_evidence.requests.get")
    def test_fetch_uses_bounded_timeout_streaming_and_disables_redirects(self, get):
        get.return_value = SourceResponse(payload=b'{"ok": true}')
        self.assertEqual(_fetch_json("https://example.test/data"), {"ok": True})
        kwargs = get.call_args.kwargs
        self.assertEqual(kwargs["timeout"], (5, 30))
        self.assertTrue(kwargs["stream"])
        self.assertFalse(kwargs["allow_redirects"])

    @patch("pharma_evidence.requests.get")
    def test_fetch_rejects_oversized_source_response(self, get):
        get.return_value = SourceResponse(chunks=[b"x" * (MAX_RESPONSE_BYTES + 1)])
        with self.assertRaisesRegex(RuntimeError, "exceeds size limit"):
            _fetch_json("https://example.test/data")

    @patch("pharma_evidence.requests.get")
    def test_fetch_rejects_non_object_json(self, get):
        get.return_value = SourceResponse(payload=b'["not", "an", "object"]')
        with self.assertRaisesRegex(RuntimeError, "unexpected response"):
            _fetch_json("https://example.test/data")

    @patch("pharma_evidence.requests.get")
    def test_fetch_translates_transport_failures(self, get):
        get.side_effect = requests.Timeout("timeout")
        with self.assertRaisesRegex(RuntimeError, "unavailable"):
            _fetch_json("https://example.test/data")


class ChEMBLLoaderTests(unittest.TestCase):
    @patch("pharma_evidence._fetch_json")
    def test_loader_enforces_exact_query_and_returns_source_provenance(self, fetch):
        fetch.return_value = {
            "activities": [{
                "molecule_chembl_id": "CHEMBL25", "assay_type": "B",
                "activity_id": 123, "assay_chembl_id": "CHEMBL1",
                "document_chembl_id": "CHEMBL2", "target_chembl_id": "CHEMBL3",
            }],
            "page_meta": {"total_count": 1, "next": None},
        }
        result = load_chembl_activities("chembl25", "b")
        self.assertEqual(result["items"][0]["activity_id"], 123)
        self.assertEqual(result["total_count"], 1)
        self.assertIn("CHEMBL25", result["source_url"])
        self.assertIn("limit=25", result["source_url"])
        self.assertTrue(result["items"][0]["assay_url"].endswith("/assay/CHEMBL1.json"))
        self.assertEqual(fetch.call_args.args[1]["offset"], 0)

    def test_loader_rejects_invalid_identifiers_and_assay_types_without_fetching(self):
        with patch("pharma_evidence._fetch_json") as fetch:
            for args in [("../CHEMBL25", "A"), ("CHEMBL25", "Z"), ("CHEMBL25", "A", -25),
                         ("CHEMBL25", "A", 1), ("CHEMBL25", "A", 10025)]:
                with self.subTest(args=args), self.assertRaises(ValueError):
                    load_chembl_activities(*args)
            fetch.assert_not_called()

    @patch("pharma_evidence._fetch_json")
    def test_loader_rejects_provider_rows_outside_requested_filter(self, fetch):
        fetch.return_value = {
            "activities": [{"molecule_chembl_id": "CHEMBL999", "assay_type": "A"}],
            "page_meta": {"total_count": 1},
        }
        with self.assertRaisesRegex(RuntimeError, "outside the requested filter"):
            load_chembl_activities("CHEMBL25", "A")


class ClinicalTrialsLoaderTests(unittest.TestCase):
    def test_loader_rejects_invalid_nct_id_before_network_call(self):
        with patch("pharma_evidence._fetch_json") as fetch:
            with self.assertRaises(ValueError):
                load_clinical_study("NCT123")
            fetch.assert_not_called()

    @patch("pharma_evidence._fetch_json")
    def test_loader_rejects_mismatched_provider_record(self, fetch):
        fetch.return_value = {"protocolSection": {"identificationModule": {"nctId": "NCT00000002"}}}
        with self.assertRaisesRegex(RuntimeError, "different study"):
            load_clinical_study("NCT00000001")

    @patch("pharma_evidence._fetch_json")
    def test_loader_bounds_long_fields_and_outcome_lists(self, fetch):
        fetch.return_value = {
            "protocolSection": {
                "identificationModule": {"nctId": "NCT00000001", "briefTitle": "Trial"},
                "statusModule": {"overallStatus": "COMPLETED"},
                "designModule": {"studyType": "INTERVENTIONAL", "enrollmentInfo": {"count": 1}},
                "eligibilityModule": {"eligibilityCriteria": "x" * 30001},
                "outcomesModule": {"primaryOutcomes": [{"measure": str(i)} for i in range(25)]},
                "armsInterventionsModule": {"interventions": [{"name": str(i)} for i in range(35)]},
            }
        }
        result = load_clinical_study("NCT00000001")
        self.assertEqual(len(result["eligibility_criteria"]), 30000)
        self.assertTrue(result["eligibility_truncated"])
        self.assertEqual(len(result["primary_outcomes"]), 20)
        self.assertTrue(result["outcomes_truncated"])
        self.assertEqual(len(result["interventions"]), 30)
        self.assertTrue(result["interventions_truncated"])


if __name__ == "__main__":
    unittest.main()


class ClinicalTrialsSearchTests(unittest.TestCase):
    @patch("pharma_evidence._fetch_json")
    def test_search_returns_only_valid_nct_records_with_role_and_provenance(self, fetch):
        fetch.return_value = {
            "totalCount": 21,
            "studies": [{
                "protocolSection": {
                    "identificationModule": {"nctId": "NCT00000001", "briefTitle": "Example study"},
                    "statusModule": {"overallStatus": "RECRUITING", "startDateStruct": {"date": "2026-01"}},
                    "designModule": {"studyType": "INTERVENTIONAL", "phases": ["PHASE2"]},
                    "sponsorCollaboratorsModule": {"leadSponsor": {"name": "Example sponsor"}},
                    "conditionsModule": {"conditions": ["Condition A"]},
                    "armsInterventionsModule": {"interventions": [{"type": "DRUG", "name": "Drug A"}]},
                }
            }, {"protocolSection": {"identificationModule": {"nctId": "not-an-nct"}}}],
        }
        result = search_clinical_trials("drug A", 10)
        self.assertEqual(result["total_matches"], 21)
        self.assertEqual(len(result["items"]), 1)
        item = result["items"][0]
        self.assertEqual(item["id"], "NCT00000001")
        self.assertEqual(item["record_type"], "clinical_trial_registration")
        self.assertEqual(item["jurisdiction"], "registry")
        self.assertEqual(item["sponsor"], "Example sponsor")
        self.assertTrue(item["source_url"].endswith("/NCT00000001"))
        self.assertIn("query.term", fetch.call_args.args[1])

    def test_search_rejects_short_long_and_invalid_limits_before_fetch(self):
        with patch("pharma_evidence._fetch_json") as fetch:
            for query, limit in [("x", 10), ("valid query", 0), ("valid query", 21), ("a" * 121, 10)]:
                with self.subTest(query=query[:8], limit=limit), self.assertRaises(ValueError):
                    search_clinical_trials(query, limit)
            fetch.assert_not_called()

    @patch("pharma_evidence._fetch_json")
    def test_search_rejects_unexpected_payload(self, fetch):
        fetch.return_value = {"studies": "not-a-list"}
        with self.assertRaisesRegex(RuntimeError, "unexpected study list"):
            search_clinical_trials("example drug")

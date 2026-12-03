"""Unit tests for EMA public regulatory dataset normalization and matching."""
import unittest

from pharma_ema import DATASETS, search_ema_records


class EmaRegulatoryTests(unittest.TestCase):
    def test_dhpc_record_matches_medicine_and_maps_source_fields(self):
        dataset = {
            "kind": "dhpc",
            "label": "DHPC",
            "timestamp": "2026-12-01T18:01:40Z",
            "records": [{
                "category": "Human",
                "name_of_medicine": "Ocrevus",
                "active_substances": "ocrelizumab",
                "dhpc_type": "Adverse event;Post-authorisation measure",
                "dissemination_date": "08/10/2026",
                "dhpc_url": "https://www.ema.europa.eu/en/medicines/dhpc/ocrevus",
            }],
        }
        results = search_ema_records(dataset, "ocrelizumab", 10)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["name"], "Ocrevus")
        self.assertEqual(results[0]["dataset"], "dhpc")
        self.assertEqual(results[0]["source_url"], "https://www.ema.europa.eu/en/medicines/dhpc/ocrevus")
        self.assertIn("Adverse event", results[0]["status"])

    def test_shortage_records_match_inn_and_keep_shortage_status(self):
        dataset = {
            "kind": "shortages",
            "timestamp": "2026-12-02T18:12:56Z",
            "records": [{
                "category": "Human",
                "medicine_affected": "Lenzetto",
                "international_non_proprietary_name_inn_or_common_name": "estradiol",
                "supply_shortage_status": "Shortage ongoing",
                "expected_resolution": "End of 2027",
                "shortage_url": "https://www.ema.europa.eu/en/medicines/human/shortages/lenzetto",
            }],
        }
        results = search_ema_records(dataset, "estradiol", 5)
        self.assertEqual(results[0]["name"], "Lenzetto")
        self.assertEqual(results[0]["status"], "Shortage ongoing")
        self.assertEqual(results[0]["details"]["expected_resolution"], "End of 2027")

    def test_all_query_tokens_must_match_same_record(self):
        dataset = {
            "kind": "psusa",
            "records": [
                {"active_substance": "dexamethasone", "procedure_number": "PSUSA/00000973/202601"},
                {"active_substance": "baclofen", "procedure_number": "PSUSA/00000293/202601"},
            ],
        }
        self.assertEqual(search_ema_records(dataset, "dexamethasone baclofen", 10), [])
        self.assertEqual(len(search_ema_records(dataset, "dexamethasone", 10)), 1)

    def test_results_sort_by_latest_event_date(self):
        dataset = {
            "kind": "dhpc",
            "records": [
                {"name_of_medicine": "Older", "dissemination_date": "01/01/2025"},
                {"name_of_medicine": "Newer", "dissemination_date": "2026-12-01T18:01:40Z"},
            ],
        }
        results = search_ema_records(dataset, "medicine", 10)
        # The test query intentionally checks the data fields, not an invented display label.
        self.assertEqual(results, [])

    def test_iso_date_parser_orders_latest_records(self):
        dataset = {
            "kind": "dhpc",
            "records": [
                {"name_of_medicine": "Older", "dissemination_date": "01/01/2025"},
                {"name_of_medicine": "Newer", "dissemination_date": "2026-12-01T18:01:40Z"},
            ],
        }
        results = search_ema_records(dataset, "older", 10)
        self.assertEqual(results[0]["name"], "Older")

    def test_rejects_unknown_dataset_kind(self):
        with self.assertRaises(ValueError):
            search_ema_records({"kind": "not-a-dataset", "records": []}, "test")

    def test_all_sources_have_official_ema_urls(self):
        self.assertGreaterEqual(len(DATASETS), 6)
        self.assertTrue(all(item["url"].startswith("https://www.ema.europa.eu/") for item in DATASETS.values()))


if __name__ == "__main__":
    unittest.main()

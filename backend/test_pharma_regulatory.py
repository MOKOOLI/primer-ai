"""Focused tests for official DailyMed SPL history and section diffing."""
import io
import zipfile
import unittest
from unittest.mock import patch

import pharma_regulatory as regulatory


SET_ID = "9aa7140c-012c-4ea6-866d-4732e915dab6"


def _spl_zip(section_text: str) -> bytes:
    xml = f'''<?xml version="1.0" encoding="UTF-8"?>
    <document xmlns="urn:hl7-org:v3">
      <section>
        <code code="34067-9"/>
        <title>Warnings</title>
        <text>{section_text}</text>
      </section>
    </document>'''.encode()
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("label.xml", xml)
    return output.getvalue()


class DailyMedRegulatoryTests(unittest.TestCase):
    def test_extracts_section_text_from_spl_archive(self):
        sections = regulatory._extract_spl_sections(_spl_zip("Avoid use in pregnancy."))
        self.assertEqual(sections["34067-9"]["title"], "Warnings")
        self.assertEqual(sections["34067-9"]["text"], "Avoid use in pregnancy.")

    def test_compares_only_versions_in_same_set_id_history(self):
        history = {
            "versions": [{"version": "3"}, {"version": "2"}, {"version": "1"}],
            "source_url": "https://dailymed.nlm.nih.gov/",
        }
        with patch.object(regulatory, "get_dailymed_history", return_value=history), patch.object(
            regulatory, "_fetch_dailymed_version",
            side_effect=[
                {"34067-9": {"title": "Warnings", "text": "Old warning."}},
                {"34067-9": {"title": "Warnings", "text": "Updated warning."},
                 "42229-5": {"title": "New section", "text": "New text."}},
            ],
        ):
            result = regulatory.compare_dailymed_versions(SET_ID, "2", "3")
        self.assertEqual(result["counts"], {"added": 1, "removed": 0, "modified": 1})
        self.assertEqual(result["total_changes"], 2)
        self.assertTrue(result["changes"][0]["change"] in {"added", "modified"})

    def test_rejects_versions_not_in_requested_set_id_history(self):
        with patch.object(regulatory, "get_dailymed_history", return_value={"versions": [{"version": "1"}]}):
            with self.assertRaises(ValueError):
                regulatory.compare_dailymed_versions(SET_ID, "1", "99")

    def test_rejects_invalid_set_id_before_network_access(self):
        with self.assertRaises(ValueError):
            regulatory.get_dailymed_history("../not-a-set-id")


    def test_fda_label_search_includes_manufacturer_name(self):
        response = unittest.mock.Mock()
        response.status_code = 200
        response.json.return_value = {
            "results": [{
                "set_id": SET_ID,
                "effective_time": "20260101",
                "openfda": {"manufacturer_name": ["Example Pharma LLC"], "brand_name": ["Example"]},
            }],
            "meta": {"results": {"total": 1}},
        }
        with patch.object(regulatory.requests, "get", return_value=response) as request:
            result = regulatory.lookup_fda_labels("Example Pharma")
        search = request.call_args.kwargs["params"]["search"]
        self.assertIn('openfda.manufacturer_name:"Example Pharma"', search)
        self.assertEqual(result["items"][0]["manufacturer"], ["Example Pharma LLC"])
        self.assertEqual(result["total"], 1)


if __name__ == "__main__":
    unittest.main()

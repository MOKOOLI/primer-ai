import unittest
from unittest.mock import patch, MagicMock

from pharma_patents import _normalise_publication, _normalise_simple_family, lookup_epo_simple_family


class EpoNormalisationTests(unittest.TestCase):
    def test_extracts_known_jsonld_fields_without_inventing_missing_values(self):
        payload = {
            "@graph": [{
                "http://data.epo.org/linked-data/def/patent/titleOfInvention": [
                    {"@value": "Example cell therapy composition", "@language": "en"}
                ],
                "http://data.epo.org/linked-data/def/patent/publicationDate": {"@value": "2024-01-10"},
                "http://data.epo.org/linked-data/def/patent/publicationNumber": {"@value": "1234567"},
                "http://data.epo.org/linked-data/def/patent/publicationKind": {"@id": "https://example.test/A1"},
                "http://data.epo.org/def/patent/familyMemberOf": {"@id": "https://data.epo.org/linked-data/data/simple-family/7654321"},
            }]
        }
        result = _normalise_publication(payload)
        self.assertEqual(result["title"], "Example cell therapy composition")
        self.assertEqual(result["publication_date"], "2024-01-10")
        self.assertEqual(result["publication_number"], "1234567")
        self.assertEqual(result["publication_kind"], "A1")
        self.assertEqual(result["family_identifier"], "7654321")
        self.assertIsNone(result["application_number"])
        self.assertEqual(result["applicants"], [])

    def test_prefers_english_title_when_multiple_languages_are_present(self):
        payload = {
            "@graph": [{
                "http://data.epo.org/linked-data/def/patent/titleOfInvention": [
                    {"@value": "Composition de thérapie cellulaire", "@language": "fr"},
                    {"@value": "Cell therapy composition", "@language": "en"},
                ]
            }]
        }
        result = _normalise_publication(payload)
        self.assertEqual(result["title"], "Cell therapy composition")

    def test_normalises_family_member_links_and_embedded_records_separately(self):
        payload = {
            "@graph": [{
                "http://data.epo.org/def/patent/familyMember": [
                    {"@id": "https://data.epo.org/linked-data/data/publication/EP/1234567/A1/2024-01-10"},
                    {"@id": "https://data.epo.org/linked-data/data/publication/WO/7654321/A1/2024-02-11"},
                ],
                "http://data.epo.org/linked-data/def/patent/memberRecord": {
                    "http://data.epo.org/linked-data/def/patent/publicationNumber": {"@value": "1234567"},
                    "http://data.epo.org/linked-data/def/patent/publicationDate": {"@value": "2024-01-10"},
                    "http://data.epo.org/linked-data/def/patent/titleOfInvention": [
                        {"@value": "Cell therapy invention", "@language": "en"}
                    ],
                },
            }]
        }
        result = _normalise_simple_family(payload)
        self.assertEqual(result["member_reference_count"], 2)
        self.assertEqual(result["embedded_member_record_count"], 1)
        self.assertEqual(result["members"][0]["publication_number"], "1234567")
        self.assertEqual(result["members"][0]["title"], "Cell therapy invention")

    def test_empty_family_record_has_no_members_or_references(self):
        result = _normalise_simple_family({"@graph": []})
        self.assertEqual(result["member_references"], [])
        self.assertEqual(result["members"], [])
        self.assertEqual(result["member_reference_count"], 0)

    @patch("pharma_patents.requests.get")
    def test_simple_family_lookup_returns_source_record(self, mocked_get):
        response = MagicMock()
        response.status_code = 200
        response.headers = {"content-length": "13"}
        response.iter_content.return_value = [b'{"@graph":[]}']
        response.__enter__.return_value = response
        mocked_get.return_value = response

        result = lookup_epo_simple_family("7654321")

        self.assertTrue(result["found"])
        self.assertEqual(result["family_identifier"], "7654321")
        self.assertEqual(result["record"], {"@graph": []})
        self.assertIn("/simple-family/7654321.json", result["source_url"])
        mocked_get.assert_called_once()

    def test_simple_family_lookup_rejects_non_numeric_identifier(self):
        with self.assertRaises(ValueError):
            lookup_epo_simple_family("../7654321")

    def test_simple_family_lookup_rejects_empty_identifier(self):
        with self.assertRaises(ValueError):
            lookup_epo_simple_family("")

    def test_empty_record_returns_empty_summary(self):
        result = _normalise_publication({})
        self.assertIsNone(result["title"])
        self.assertIsNone(result["family_identifier"])
        self.assertEqual(result["applicants"], [])


if __name__ == "__main__":
    unittest.main()

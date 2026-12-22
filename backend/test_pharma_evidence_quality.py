import unittest

from pharma_evidence_quality import assess_chembl_activity, assess_clinical_study


class ClinicalRegistryAssessmentTests(unittest.TestCase):
    def test_complete_registry_record_scores_full_metadata_completeness(self):
        study = {
            "id": "NCT00000001", "title": "Example", "status": "COMPLETED",
            "study_type": "INTERVENTIONAL", "phases": ["PHASE2"],
            "enrollment_count": 80, "conditions": ["Condition"],
            "interventions": [{"name": "Treatment"}],
            "primary_outcomes": [{"measure": "Response"}], "sponsor": "Sponsor",
            "eligibility_criteria": "Adults", "source_url": "https://clinicaltrials.gov/study/NCT00000001",
        }
        result = assess_clinical_study(study)
        self.assertEqual(result["assessment"]["score"], 100)
        self.assertEqual(result["review_flags"], [])
        self.assertIn("does not assess", result["interpretation"])

    def test_missing_registry_fields_are_explicit_flags(self):
        result = assess_clinical_study({"id": "NCT00000002", "title": "Sparse"})
        self.assertLess(result["assessment"]["score"], 100)
        codes = {item["code"] for item in result["review_flags"]}
        self.assertIn("NO_PRIMARY_OUTCOME_RECORDED", codes)
        self.assertIn("ENROLLMENT_NOT_REPORTED", codes)

    def test_truncated_source_fields_are_disclosed(self):
        result = assess_clinical_study({
            "id": "NCT00000003", "eligibility_truncated": True, "outcomes_truncated": True
        })
        codes = {item["code"] for item in result["review_flags"]}
        self.assertIn("ELIGIBILITY_TEXT_TRUNCATED", codes)
        self.assertIn("OUTCOMES_TRUNCATED", codes)

    def test_chembl_activity_flags_duplicates_and_validity_comments(self):
        result = assess_chembl_activity({"chembl_id": "CHEMBL25", "assay_type": "B",
            "items": [{"activity_id": 1, "molecule_chembl_id": "CHEMBL25",
                       "standard_type": "IC50", "standard_value": "12",
                       "standard_units": "nM", "assay_type": "B",
                       "potential_duplicate": 1, "data_validity_comment": "Potential error"}]})
        item = result["items"][0]
        codes = {flag["code"] for flag in item["review_flags"]}
        self.assertIn("POTENTIAL_DUPLICATE", codes)
        self.assertIn("DATA_VALIDITY_COMMENT", codes)
        self.assertLess(item["assessment"]["score"], 100)
        self.assertIn("not assay validity", result["interpretation"])

    def test_empty_chembl_page_is_valid_and_preserves_pagination(self):
        result = assess_chembl_activity({"chembl_id": "CHEMBL25", "items": [],
                                         "offset": 25, "total_count": 50,
                                         "source_url": "https://www.ebi.ac.uk/chembl/api/data/activity.json"})
        self.assertEqual(result["items"], [])
        self.assertEqual(result["offset"], 25)
        self.assertEqual(result["total_count"], 50)
        self.assertTrue(result["source_url"].startswith("https://www.ebi.ac.uk/"))

    def test_zero_duplicate_flag_is_not_treated_as_true(self):
        result = assess_chembl_activity({"chembl_id": "CHEMBL25", "items": [
            {"potential_duplicate": "0", "standard_flag": 1}
        ]})
        self.assertNotIn("POTENTIAL_DUPLICATE",
                         {flag["code"] for flag in result["items"][0]["review_flags"]})

    def test_rejects_invalid_normalized_inputs(self):
        with self.assertRaises(ValueError):
            assess_clinical_study([])
        with self.assertRaises(ValueError):
            assess_chembl_activity({"items": None})


if __name__ == "__main__":
    unittest.main()

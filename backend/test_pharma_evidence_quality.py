import unittest
from unittest.mock import patch

from pharma_evidence import load_clinical_study
from pharma_evidence_quality import (assess_chembl_activity, assess_clinical_study,
                                     characterize_clinical_study)


class ClinicalRegistryAssessmentTests(unittest.TestCase):
    @patch("pharma_evidence._fetch_json")
    def test_clinical_study_exposes_results_and_adverse_event_module_availability(self, mocked_fetch):
        mocked_fetch.return_value = {
            "protocolSection": {
                "identificationModule": {"nctId": "NCT00000004", "briefTitle": "Example trial"},
                "statusModule": {"overallStatus": "COMPLETED",
                                 "resultsFirstPostDateStruct": {"date": "2025-03-01"}},
                "designModule": {"studyType": "INTERVENTIONAL", "phases": ["PHASE2"],
                                 "enrollmentInfo": {"count": 40, "type": "ACTUAL"}},
            },
            "resultsSection": {
                "outcomeMeasuresModule": {"outcomeMeasures": [
                    {"type": "PRIMARY", "title": "Change in score", "timeFrame": "Week 12"}
                ]},
                "adverseEventsModule": {"seriousEvents": [{"organSystem": "Cardiac"}],
                                        "otherEvents": [{"organSystem": "General"}]},
                "participantFlowModule": {"groups": []},
                "baselineCharacteristicsModule": {"measures": []},
            },
        }
        study = load_clinical_study("NCT00000004")
        results = study["trial_results"]
        self.assertTrue(results["available"])
        self.assertEqual(results["outcome_measure_count"], 1)
        self.assertEqual(results["outcome_measures"][0]["title"], "Change in score")
        self.assertEqual(results["serious_adverse_event_categories"], 1)
        self.assertEqual(results["other_adverse_event_categories"], 1)
        self.assertTrue(results["participant_flow_available"])
        self.assertEqual(study["results_first_posted"], "2025-03-01")

    @patch("pharma_evidence._fetch_json")
    def test_clinical_study_preserves_design_population_and_primary_outcome_context(self, mocked_fetch):
        mocked_fetch.return_value = {
            "protocolSection": {
                "identificationModule": {"nctId": "NCT00000006", "briefTitle": "Design-rich trial"},
                "designModule": {
                    "studyType": "INTERVENTIONAL", "phases": ["PHASE3"],
                    "designInfo": {
                        "allocation": "RANDOMIZED", "interventionModel": "PARALLEL",
                        "primaryPurpose": "TREATMENT",
                        "maskingInfo": {"masking": "DOUBLE", "maskingDescription": "Participant and investigator"},
                    },
                    "enrollmentInfo": {"count": 240, "type": "ACTUAL"},
                },
                "eligibilityModule": {
                    "sex": "FEMALE", "minimumAge": "18 Years", "maximumAge": "65 Years",
                    "stdAges": ["ADULT"], "healthyVolunteers": False,
                    "eligibilityCriteria": "Adults with confirmed condition",
                },
                "conditionsModule": {"conditions": ["Condition X"]},
                "outcomesModule": {"primaryOutcomes": [
                    {"measure": "Overall response", "timeFrame": "Week 24",
                     "description": "Predefined response endpoint"}
                ]},
            },
        }
        study = load_clinical_study("NCT00000006")
        profile = characterize_clinical_study(study)
        self.assertEqual(profile["design"]["classification"], "interventional")
        self.assertEqual(profile["design"]["allocation"], "RANDOMIZED")
        self.assertEqual(profile["design"]["masking"], "DOUBLE")
        self.assertEqual(profile["population"]["sex"], "FEMALE")
        self.assertEqual(profile["population"]["enrollment_count"], 240)
        self.assertEqual(profile["outcomes"]["primary_outcomes"][0]["measure"], "Overall response")

    def test_unrecognized_study_type_is_not_inferred(self):
        profile = characterize_clinical_study({"id": "NCT00000007", "study_type": "OTHER"})
        self.assertEqual(profile["design"]["classification"], "unknown")
        self.assertEqual(profile["design"]["source_study_type"], "OTHER")
        self.assertIn("remain unknown", profile["interpretation"])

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

    def test_observational_study_is_not_penalized_for_non_applicable_phase_or_interventions(self):
        study = {
            "id": "NCT00000005", "title": "Observational cohort", "status": "COMPLETED",
            "study_type": "OBSERVATIONAL", "enrollment_count": 120,
            "conditions": ["Condition"], "primary_outcomes": [{"measure": "Outcome"}],
            "sponsor": "Sponsor", "eligibility_criteria": "Adults",
        }
        result = assess_clinical_study(study)
        self.assertEqual(result["assessment"]["score"], 100)
        fields = {item["field"]: item["present"] for item in result["assessment"]["checks"]}
        self.assertTrue(fields["phase_or_not_applicable"])
        self.assertTrue(fields["interventions_or_not_applicable"])

    def test_boolean_is_not_accepted_as_an_enrollment_count(self):
        result = assess_clinical_study({
            "id": "NCT00000008", "title": "Boolean enrollment", "status": "COMPLETED",
            "study_type": "OBSERVATIONAL", "enrollment_count": True,
            "conditions": ["Condition"], "primary_outcomes": [{"measure": "Outcome"}],
            "sponsor": "Sponsor", "eligibility_criteria": "Adults",
        })
        fields = {item["field"]: item["present"] for item in result["assessment"]["checks"]}
        self.assertFalse(fields["enrollment_count"])
        self.assertIn("ENROLLMENT_NOT_REPORTED", {flag["code"] for flag in result["review_flags"]})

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

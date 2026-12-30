"""Tests for conservative, jurisdiction- and claim-scoped source assessment."""
import unittest

from pharma_company_evidence_policy import assess_evidence_source


class PharmaCompanyEvidencePolicyTests(unittest.TestCase):
    def test_companies_house_is_scoped_to_company_registry_claims(self):
        result = assess_evidence_source("https://find-and-update.company-information.service.gov.uk/company/123")
        self.assertEqual(result["classification"], "classified_official_source")
        self.assertEqual(result["jurisdiction"], "GB")
        self.assertIn("legal_entity_name", result["claim_scopes"])
        self.assertNotIn("product_regulatory_record", result["claim_scopes"])
        self.assertEqual(result["legal_entity_identity_support"], "limited_registry_only")

    def test_fda_record_does_not_establish_company_identity(self):
        result = assess_evidence_source("https://api.fda.gov/drug/drugsfda.json")
        self.assertIn("product_regulatory_record", result["claim_scopes"])
        self.assertEqual(result["legal_entity_identity_support"], "not_established")

    def test_trial_registry_only_supports_trial_and_listed_role_claims(self):
        result = assess_evidence_source("https://clinicaltrials.gov/api/v2/studies")
        self.assertEqual(result["source_class"], "clinical_trial_registry")
        self.assertIn("listed_sponsor_or_collaborator", result["claim_scopes"])
        self.assertNotIn("legal_entity_name", result["claim_scopes"])

    def test_lookalike_and_unknown_hosts_are_not_trusted(self):
        for url in (
            "https://clinicaltrials.gov.attacker.example/study/NCT00000000",
            "https://example.org/company",
            "http://find-and-update.company-information.service.gov.uk/company/1",
            "https://user:pass@clinicaltrials.gov/study/NCT1",
        ):
            with self.subTest(url=url):
                result = assess_evidence_source(url)
                self.assertEqual(result["classification"], "unclassified")
                self.assertEqual(result["claim_scopes"], [])
                self.assertEqual(result["legal_entity_identity_support"], "not_established")

    def test_iranian_company_candidate_is_not_auto_classified_from_generic_site(self):
        result = assess_evidence_source("https://example.ir/company/123")
        self.assertEqual(result["classification"], "unclassified")
        self.assertEqual(result["jurisdiction"], None)
        self.assertEqual(result["legal_entity_identity_support"], "not_established")

    def test_invalid_and_oversized_urls_fail_closed(self):
        self.assertEqual(assess_evidence_source("not a url")["classification"], "unclassified")
        self.assertEqual(assess_evidence_source("https://example.org/" + "x" * 2050)["reason"], "invalid_or_oversized_url")


if __tests__name__ == "__main__":
    unittest.main()

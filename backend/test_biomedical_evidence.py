import unittest

from biomedical_evidence import (
    classify_provider_result,
    infer_identifier_namespace,
    normalize_evidence_record,
    normalize_identifier,
)


class BiomedicalIdentifierTests(unittest.TestCase):
    def test_doi_url_and_prefix_normalize_to_same_key(self):
        a = normalize_identifier("DOI", "https://doi.org/10.1038/abc.123")
        b = normalize_identifier("DOI", "doi: 10.1038/ABC.123")
        self.assertEqual(a["canonical_key"], b["canonical_key"])

    def test_ensembl_version_is_preserved_separately(self):
        value = normalize_identifier("ENSEMBL_GENE", "ENSG00000141510.18")
        self.assertEqual(value["identifier"], "ENSG00000141510")
        self.assertEqual(value["version"], "18")

    def test_pmcid_prefix_is_added(self):
        self.assertEqual(normalize_identifier("PMCID", "12345")["identifier"], "PMC12345")

    def test_ambiguous_numeric_ids_are_not_inferred(self):
        self.assertIsNone(infer_identifier_namespace("12345"))

    def test_unambiguous_ids_are_inferred(self):
        self.assertEqual(infer_identifier_namespace("CHEMBL25"), "CHEMBL")
        self.assertEqual(infer_identifier_namespace("NCT00000001"), "NCT")
        self.assertEqual(infer_identifier_namespace("ENSG00000141510"), "ENSEMBL_GENE")

    def test_invalid_identifier_rejected(self):
        with self.assertRaises(ValueError):
            normalize_identifier("CHEMBL", "CHEMBL-25")


class BiomedicalEvidenceContractTests(unittest.TestCase):
    def record(self, **updates):
        data = {
            "source_record_id": "12345",
            "source_url": "https://europepmc.org/article/MED/12345",
            "retrieved_at": "2026-12-30T12:00:00Z",
            "claim": "A source-reported association.",
            "study_model": "human_observational",
            "sample_size": 120,
            "direction_of_effect": "positive",
            "finding_polarity": "supports",
        }
        data.update(updates)
        return data

    def test_normalization_preserves_provenance_and_explicit_fields(self):
        result = normalize_evidence_record("Europe PMC", self.record())
        self.assertEqual(result["provider"], "Europe PMC")
        self.assertEqual(result["source_record_id"], "12345")
        self.assertEqual(result["sample_size"], 120)
        self.assertEqual(result["finding_polarity"], "supports")
        self.assertEqual(result["schema_version"], "bioaiflow-biomedical-evidence/v1")

    def test_source_host_must_match_declared_provider(self):
        with self.assertRaises(ValueError):
            normalize_evidence_record("Europe PMC", self.record(source_url="https://attacker.example/paper"))

    def test_http_and_credential_urls_rejected(self):
        with self.assertRaises(ValueError):
            normalize_evidence_record("Europe PMC", self.record(source_url="http://europepmc.org/x"))
        with self.assertRaises(ValueError):
            normalize_evidence_record("Europe PMC", self.record(source_url="https://user:pass@europepmc.org/x"))

    def test_naive_retrieval_timestamp_rejected(self):
        with self.assertRaises(ValueError):
            normalize_evidence_record("Europe PMC", self.record(retrieved_at="2026-12-30T12:00:00"))

    def test_missing_retrieval_timestamp_is_not_replaced_with_processing_time(self):
        with self.assertRaisesRegex(ValueError, "retrieved_at is required"):
            normalize_evidence_record("Europe PMC", self.record(retrieved_at=None))

    def test_missing_sample_size_stays_unknown(self):
        result = normalize_evidence_record("Europe PMC", self.record(sample_size=None))
        self.assertIsNone(result["sample_size"])

    def test_retrieval_empty_is_not_a_negative_biological_finding(self):
        self.assertEqual(classify_provider_result("available", 0), "no_records_returned")
        self.assertNotEqual(classify_provider_result("available", 0), "negative")
        self.assertEqual(classify_provider_result("failed", 0), "provider_failed")


if __name__ == "__main__":
    unittest.main()

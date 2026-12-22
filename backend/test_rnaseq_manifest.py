"""Tests for paired-end RNA-seq manifest validation."""
import unittest
from rnaseq_manifest import validate_rnaseq_samplesheet

class RnaSeqManifestTests(unittest.TestCase):
    def setUp(self):
        self.csv = ("sample,fastq_1,fastq_2,condition\n"
                    "c1,data/c1_R1.fastq.gz,data/c1_R2.fastq.gz,control\n"
                    "c2,data/c2_R1.fastq.gz,data/c2_R2.fastq.gz,control\n"
                    "t1,data/t1_R1.fastq.gz,data/t1_R2.fastq.gz,treatment\n"
                    "t2,data/t2_R1.fastq.gz,data/t2_R2.fastq.gz,treatment\n")
    def test_valid_two_group_manifest(self):
        result = validate_rnaseq_samplesheet(self.csv, "control", "treatment")
        self.assertTrue(result["valid"])
        self.assertEqual(result["n_samples"], 4)
        self.assertEqual(result["replicates"], {"control": 2, "treatment": 2})
    def test_rejects_duplicate_samples_and_reused_fastq(self):
        with self.assertRaisesRegex(ValueError, "duplicate sample"):
            validate_rnaseq_samplesheet(self.csv.replace("c2,", "c1,"), "control", "treatment")
        with self.assertRaisesRegex(ValueError, "reused"):
            validate_rnaseq_samplesheet(self.csv.replace("data/t2_R2.fastq.gz", "data/t1_R1.fastq.gz"), "control", "treatment")
    def test_requires_biological_replicates(self):
        # Keep four rows so this specifically exercises the per-condition replicate guard.
        reduced = self.csv.replace("t2,data/t2_R1.fastq.gz,data/t2_R2.fastq.gz,treatment\n", "c3,data/c3_R1.fastq.gz,data/c3_R2.fastq.gz,control\n")
        with self.assertRaisesRegex(ValueError, "at least two"):
            validate_rnaseq_samplesheet(reduced, "control", "treatment")
    def test_rejects_invalid_condition_and_bad_header(self):
        with self.assertRaisesRegex(ValueError, "condition"):
            validate_rnaseq_samplesheet(self.csv.replace("treatment\n", "treated\n", 1), "control", "treatment")
        with self.assertRaisesRegex(ValueError, "Missing required columns"):
            validate_rnaseq_samplesheet("sample,fastq_1,condition\nc1,a,control", "control", "treatment")
    def test_rejects_shell_metacharacters_in_condition_labels(self):
        with self.assertRaisesRegex(ValueError, "safe identifiers"):
            validate_rnaseq_samplesheet(self.csv, "control; touch /tmp/pwned", "treatment")
        with self.assertRaisesRegex(ValueError, "safe identifiers"):
            validate_rnaseq_samplesheet(self.csv, "control", "treat'ment")
    def test_rejects_identical_group_labels(self):
        with self.assertRaisesRegex(ValueError, "distinct"):
            validate_rnaseq_samplesheet(self.csv, "control", "control")

if __name__ == "__main__":
    unittest.main()

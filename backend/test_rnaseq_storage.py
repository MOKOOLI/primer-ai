"""Unit tests for safe RNA-seq private-storage contracts."""
import unittest
import uuid

from rnaseq_storage import (
    MAX_FASTQ_BYTES, StorageConfig, make_object_key,
    validate_fastq_name, validate_upload_declaration,
)


class RnaSeqStorageContractTests(unittest.TestCase):
    def test_valid_fastq_declaration(self):
        digest = "a" * 64
        result = validate_upload_declaration("sample_R1.fastq.gz", 1024, digest)
        self.assertEqual(result, ("sample_R1.fastq.gz", 1024, digest))

    def test_rejects_path_traversal_and_non_fastq_files(self):
        for name in ("../sample.fastq.gz", "/tmp/sample.fastq.gz",
                     "folder/sample.fastq.gz", "sample.fastq", "x..fastq.gz"):
            with self.subTest(name=name), self.assertRaises(ValueError):
                validate_fastq_name(name)

    def test_rejects_invalid_size_and_checksum(self):
        for size in (0, -1, MAX_FASTQ_BYTES + 1, True, "not-a-number"):
            with self.subTest(size=size), self.assertRaises(ValueError):
                validate_upload_declaration("sample.fastq.gz", size, "a" * 64)
        with self.assertRaises(ValueError):
            validate_upload_declaration("sample.fastq.gz", 10, "bad")

    def test_object_key_is_opaque_and_server_generated(self):
        job_id = str(uuid.uuid4())
        key = make_object_key(job_id)
        self.assertRegex(key, r"^rnaseq/v1/jobs/[0-9a-f-]{36}/inputs/[0-9a-f-]{36}\\.fastq\\.gz$")
        self.assertNotIn("sample", key)
        with self.assertRaises(ValueError):
            make_object_key("../outside")

    def test_storage_requires_explicit_private_bucket_configuration(self):
        with self.assertRaises(RuntimeError):
            StorageConfig.from_env({})
        config = StorageConfig.from_env({
            "RNASEQ_S3_BUCKET": "private-bucket",
            "RNASEQ_S3_REGION": "eu-central-1",
        })
        self.assertEqual(config.bucket, "private-bucket")
        self.assertEqual(config.address_style, "path")


if __name__ == "__main__":
    unittest.main()

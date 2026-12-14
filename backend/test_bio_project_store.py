"""Unit tests for bounded research dossier persistence helpers."""
import unittest

from bio_project_store import MAX_DOSSIER_BYTES, decode_dossier, serialize_dossier


class BioProjectStoreTests(unittest.TestCase):
    def test_round_trip_and_integrity_hash(self):
        dossier = {"schema": "bioaiflow.research-dossier.v1", "project": {"name": "Test"}, "results": {}}
        encoded, digest = serialize_dossier(dossier)
        decoded, verified = decode_dossier(encoded, digest)
        self.assertEqual(decoded, dossier)
        self.assertTrue(verified)
        self.assertFalse(decode_dossier(encoded + " ", digest)[1])

    def test_rejects_non_object_and_non_json_values(self):
        for value in ([], "not a dossier", None):
            with self.assertRaises(ValueError):
                serialize_dossier(value)
        with self.assertRaises(ValueError):
            serialize_dossier({"bad": float("nan")})

    def test_enforces_encoded_utf8_size_limit(self):
        with self.assertRaisesRegex(ValueError, "1.5 MB"):
            serialize_dossier({"payload": "x" * MAX_DOSSIER_BYTES})


if __name__ == "__main__":
    unittest.main()

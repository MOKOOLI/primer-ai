import test from "node:test";
import assert from "node:assert/strict";
import { buildEvidenceCsv, buildEvidenceJson, evidenceExportFilename } from "./evidence-review-export.mjs";

test("CSV exports clinical completeness checks with provenance", () => {
  const csv = buildEvidenceCsv({ record_type: "clinical", identifier: "NCT00000001", assessment: {
    provider: "ClinicalTrials.gov", retrieved_at: "2026-12-22T10:00:00Z", source_url: "https://clinicaltrials.gov/study/NCT00000001",
    assessment: { score: 80, checks: [{ field: "title", present: true, weight: 10 }] }
  }});
  assert.match(csv, /record_type/);
  assert.match(csv, /NCT00000001/);
  assert.match(csv, /title/);
  assert.match(csv, /ClinicalTrials\.gov/);
});

test("CSV exports ChEMBL rows and item review flags", () => {
  const csv = buildEvidenceCsv({ record_type: "chembl", identifier: "CHEMBL25", assessment: {
    provider: "ChEMBL", items: [{ molecule_chembl_id: "CHEMBL25", assessment: { score: 70 },
      review_flags: [{ code: "POTENTIAL_DUPLICATE", severity: "review" }] }]
  }});
  assert.match(csv, /POTENTIAL_DUPLICATE/);
  assert.match(csv, /CHEMBL25/);
});

test("CSV neutralizes spreadsheet formula injection", () => {
  const csv = buildEvidenceCsv({ identifier: "=HYPERLINK(\"https://bad\")", assessment: { provider: "Test" }});
  assert.match(csv, /'=HYPERLINK/);
});

test("CSV quotes commas, quotes and newlines", () => {
  const csv = buildEvidenceCsv({ identifier: "NCT00000001", assessment: { provider: "A, \"B\"\nC" }});
  assert.match(csv, /\"A, \"\"B\"\"\nC\"/);
});

test("empty assessments still produce a valid header and provenance row", () => {
  const csv = buildEvidenceCsv({ identifier: "NCT00000001", assessment: {}});
  assert.equal(csv.split("\r\n").length, 2);
});

test("JSON export preserves the complete review object", () => {
  const report = { schema: "bioaiflow-evidence-review/v1", assessment: { score: 88 } };
  assert.deepEqual(JSON.parse(buildEvidenceJson(report)), report);
});

test("filename strips path separators and unsupported characters", () => {
  assert.equal(evidenceExportFilename("../../nct-123", "csv"), "bioaiflow-evidence-review-_ _NCT-123.csv".replace("_ _", "__"));
  assert.equal(evidenceExportFilename("CHEMBL25", "json"), "bioaiflow-evidence-review-CHEMBL25.json");
});

test("filename bounds untrusted identifiers", () => {
  assert.equal(evidenceExportFilename("A".repeat(100), "exe").length, "bioaiflow-evidence-review-".length + 32 + 5);
});

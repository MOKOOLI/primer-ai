import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const layout = readFileSync(new URL("./layout.tsx", import.meta.url), "utf8");
const metadata = readFileSync(new URL("./primer-metadata.ts", import.meta.url), "utf8");

test("structured software identity is pharmaceutical research intelligence", () => {
  assert.match(layout, /BioAIFlow Pharmaceutical Research Intelligence & AI Drug Discovery/);
  assert.match(layout, /Drug target and biological pathway evidence exploration/);
  assert.match(layout, /Omics and bioinformatics analysis workflows/);
  assert.doesNotMatch(layout, /BioAIFlow Life Sciences Intelligence Platform/);
});

test("global software schema does not misrepresent molecular utility tools as the platform core", () => {
  assert.doesNotMatch(layout, /PCR primer design|RT-qPCR analysis|CRISPR guide exploration/);
  assert.match(layout, /Clinical study registry discovery/);
  assert.match(layout, /Scientific evidence review and research dossiers/);
});

test("canonical metadata describes the current pharma AI product", () => {
  assert.match(metadata, /literature discovery, drug-target and compound evidence/);
  assert.match(metadata, /AI-assisted drug-discovery workflows/);
  assert.match(metadata, /Pharma Research Intelligence & AI Drug Discovery/);
});

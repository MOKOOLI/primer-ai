import test from "node:test";
import assert from "node:assert/strict";
import { calculateReproducibilityCoverage, hasLineageCycle, validateArtifactGraph } from "./research-lineage.mjs";

test("detects a directed cycle in lineage", () => {
  assert.equal(hasLineageCycle([{sourceId:"a",targetId:"b"},{sourceId:"b",targetId:"c"},{sourceId:"c",targetId:"a"}]), true);
});
test("accepts an acyclic lineage graph", () => {
  assert.equal(hasLineageCycle([{sourceId:"a",targetId:"b"},{sourceId:"a",targetId:"c"},{sourceId:"c",targetId:"d"}]), false);
});
test("reports missing references, self-links and duplicate edges", () => {
  const errors=validateArtifactGraph([{id:"a"},{id:"b"}],[{sourceId:"a",targetId:"b",relationship:"derived-from"},{sourceId:"a",targetId:"b",relationship:"derived-from"},{sourceId:"b",targetId:"b",relationship:"uses"},{sourceId:"x",targetId:"a",relationship:"uses"}]);
  assert.deepEqual(errors.sort(),["cycle","duplicate-edge","missing-artifact","self-reference"]);
});
test("reproducibility coverage counts documented metadata only", () => {
  assert.deepEqual(calculateReproducibilityCoverage({datasetVersion:"v1",protocolVersion:"p2",software:"R"}),{documented:3,total:7,percentage:43});
});

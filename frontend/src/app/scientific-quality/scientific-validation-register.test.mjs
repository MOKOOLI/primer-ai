import test from "node:test";
import assert from "node:assert/strict";
import { validationClasses, validationStatusLabels, validationWorkflows } from "./scientific-validation-register.mjs";

test("workflow register has unique stable IDs and complete evidence plans", () => {
  const ids = validationWorkflows.map((workflow) => workflow.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(validationWorkflows.length >= 7);
  for (const workflow of validationWorkflows) {
    assert.ok(workflow.name.trim());
    assert.ok(workflow.classification.length > 0);
    assert.ok(workflow.classification.every((value) => validationClasses.includes(value)));
    assert.ok(workflow.status.trim());
    assert.ok(validationStatusLabels[workflow.validationState]);
    assert.ok(workflow.evidence.trim());
    for (const key of ["valid", "boundary", "invalid", "referenceCheck", "status"]) {
      assert.ok(workflow.fixturePlan[key].trim(), `${workflow.name} missing fixturePlan.${key}`);
    }
  }
});

test("all four scientific method classes are represented without misclassifying planning-only work", () => {
  const represented = new Set(validationWorkflows.flatMap((workflow) => workflow.classification));
  for (const classification of ["deterministic", "heuristic", "external-annotation", "ai-assisted"]) {
    assert.ok(represented.has(classification), `Missing classification: ${classification}`);
  }
  assert.deepEqual(validationWorkflows.find((workflow) => workflow.id === "05").classification, ["planning-only"]);
});

test("AI-assisted workflow separates assistance from scientific validation", () => {
  const copilot = validationWorkflows.find((workflow) => workflow.classification.includes("ai-assisted"));
  assert.ok(copilot);
  assert.match(copilot.evidence, /not a validated scientific result/i);
  assert.match(copilot.fixturePlan.invalid, /prompt injection/i);
  assert.match(copilot.fixturePlan.referenceCheck, /Human-reviewed/i);
});

test("external annotation claims are limited to mocked parser evidence", () => {
  const integrations = validationWorkflows.find((workflow) => workflow.id === "07");
  assert.equal(integrations.validationState, "mocked-integration-only");
  assert.match(integrations.evidence, /do not certify source uptime/i);
  assert.match(integrations.fixturePlan.referenceCheck, /retrieval timestamp/i);
});

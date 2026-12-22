import test from "node:test";
import assert from "node:assert/strict";
import { routeValidationStateLabels, scientificToolRoutes } from "./scientific-tool-route-register.mjs";

test("route register contains stable, unique route identities", () => {
  assert.ok(scientificToolRoutes.length >= 25);
  const ids = scientificToolRoutes.map((route) => route.id);
  const keys = scientificToolRoutes.map((route) => `${route.method} ${route.path}`);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(keys).size, keys.length);
});

test("every route has an explicit execution, access and evidence boundary", () => {
  for (const route of scientificToolRoutes) {
    assert.ok(route.id && route.method && route.path.startsWith("/"));
    assert.ok(route.family && route.execution && route.access && route.limitation);
    assert.ok(routeValidationStateLabels[route.state], `Unknown state for ${route.id}`);
    assert.ok(["GET", "POST", "GET/POST"].includes(route.method));
  }
});

test("protein, literature and asynchronous job routes match the backend API inventory", () => {
  const keys = new Set(scientificToolRoutes.map((route) => `${route.method} ${route.path}`));
  for (const key of [
    "GET /protein-structure",
    "GET /protein-annotations",
    "GET /literature",
    "POST /explain-residue",
    "POST /predict-structure",
    "GET /verify-primer/{job_id}",
    "GET/POST /suggest-protocol",
  ]) assert.ok(keys.has(key), `Missing backend route: ${key}`);
  assert.equal(scientificToolRoutes.length, 38);
  assert.ok(keys.has("GET /pharma/intelligence/dossier"));
});

test("RNA-seq routes never imply a deployed production runner", () => {
  const rnaseq = scientificToolRoutes.filter((route) => route.path.includes("/rnaseq/"));
  assert.ok(rnaseq.length >= 7);
  assert.ok(rnaseq.every((route) => route.state === "planning-or-contract-only" || route.state === "authenticated-metadata-only"));
  assert.ok(rnaseq.some((route) => route.path === "/bio/rnaseq/jobs" && route.state === "authenticated-metadata-only"));
});

test("external integrations expose provider provenance limitations", () => {
  const external = scientificToolRoutes.filter((route) => route.state === "external-source-provenance-required");
  assert.ok(external.length >= 5);
  assert.ok(external.every((route) => /release|timestamp|reference|assembly|database|Ensembl|Primer-BLAST|accession|platform|indexing|metadata|primary evidence|model assumptions|experimentally determined/i.test(route.limitation)));
});

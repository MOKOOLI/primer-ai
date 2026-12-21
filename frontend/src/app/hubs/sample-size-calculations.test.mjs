import test from "node:test";
import assert from "node:assert/strict";
import { calculateSampleSize, inverseNormal } from "./sample-size-calculations.mjs";

test("inverse normal quantiles match standard reference values", () => {
  assert.ok(Math.abs(inverseNormal(0.975) - 1.95996398454) < 1e-8);
  assert.ok(Math.abs(inverseNormal(0.8) - 0.84162123357) < 1e-8);
  assert.ok(Math.abs(inverseNormal(0.2) + 0.84162123357) < 1e-8);
  assert.throws(() => inverseNormal(0), RangeError);
  assert.throws(() => inverseNormal(1), RangeError);
});

test("independent means uses equal-allocation formula and attrition adjustment", () => {
  assert.deepEqual(calculateSampleSize({
    design: "independent-means", alpha: 0.05, power: 0.8,
    attrition: 10, difference: 5, sd: 8,
  }), { base: 41, adjusted: 46, total: 92 });
});

test("paired means reports complete pairs, not twice the number of pairs", () => {
  assert.deepEqual(calculateSampleSize({
    design: "paired-means", alpha: 0.05, power: 0.8,
    attrition: 10, difference: 5, pairedSd: 7,
  }), { base: 16, adjusted: 18, total: 18 });
});

test("two proportions uses pooled-null normal approximation", () => {
  assert.deepEqual(calculateSampleSize({
    design: "two-proportions", alpha: 0.05, power: 0.8,
    attrition: 10, p1: 40, p2: 60,
  }), { base: 97, adjusted: 108, total: 216 });
});

test("zero attrition does not inflate sample size", () => {
  assert.deepEqual(calculateSampleSize({
    design: "independent-means", alpha: 0.05, power: 0.8,
    attrition: 0, difference: 5, sd: 8,
  }), { base: 41, adjusted: 41, total: 82 });
});

test("invalid alpha, power, attrition, differences and SD are rejected", () => {
  const base = { design: "independent-means", alpha: 0.05, power: 0.8, attrition: 0, difference: 5, sd: 8 };
  assert.deepEqual(calculateSampleSize({ ...base, alpha: 0 }), { error: "alpha" });
  assert.deepEqual(calculateSampleSize({ ...base, alpha: 1 }), { error: "alpha" });
  assert.deepEqual(calculateSampleSize({ ...base, power: 0.5 }), { error: "power" });
  assert.deepEqual(calculateSampleSize({ ...base, power: 1 }), { error: "power" });
  assert.deepEqual(calculateSampleSize({ ...base, attrition: -1 }), { error: "attrition" });
  assert.deepEqual(calculateSampleSize({ ...base, attrition: 50.1 }), { error: "attrition" });
  assert.deepEqual(calculateSampleSize({ ...base, difference: 0 }), { error: "difference" });
  assert.deepEqual(calculateSampleSize({ ...base, sd: -2 }), { error: "sd" });
});

test("invalid or identical proportions are rejected", () => {
  const base = { design: "two-proportions", alpha: 0.05, power: 0.8, attrition: 0, p1: 40, p2: 60 };
  assert.deepEqual(calculateSampleSize({ ...base, p1: 0 }), { error: "proportions" });
  assert.deepEqual(calculateSampleSize({ ...base, p2: 100 }), { error: "proportions" });
  assert.deepEqual(calculateSampleSize({ ...base, p2: 40 }), { error: "proportions" });
});

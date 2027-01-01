import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
const englishForm = readFileSync(new URL("../EnglishOrdersPage.tsx", import.meta.url), "utf8");
const persianForm = readFileSync(new URL("../page.tsx", import.meta.url), "utf8");

test("new tracking links keep bearer tokens in fragments, not query strings", () => {
  assert.match(englishForm, /\/orders\/track#token=/);
  assert.match(persianForm, /\/orders\/track#token=/);
  assert.match(page, /window\.location\.hash/);
  assert.match(page, /window\.history\.replaceState/);
  assert.doesNotMatch(englishForm, /\/orders\/track\?token=/);
  assert.doesNotMatch(persianForm, /\/orders\/track\?token=/);
});

test("tracking lookup sends bearer token in a POST body with no-store semantics", () => {
  assert.match(page, /method:\s*"POST"/);
  assert.match(page, /body:\s*JSON\.stringify\(\{\s*token\s*\}\)/);
  assert.match(page, /cache:\s*"no-store"/);
  assert.match(page, /referrerPolicy:\s*"no-referrer"/);
  assert.match(page, /fetch\(\`\$\{API\}\/orders\/track\`/);
  assert.doesNotMatch(page, /\/orders\/track\/\$\{encodeURIComponent\(token\)\}/);
});

test("tracking page supports an explicit bilingual refresh without exposing the bearer token", () => {
  assert.match(page, /loadTracking = useCallback/);
  assert.match(page, /onClick=\{\(\) => void loadTracking\(true\)\}/);
  assert.match(page, /disabled=\{refreshing\}/);
  assert.match(page, /aria-label=\{fa \? "به‌روزرسانی وضعیت سفارش" : "Refresh order status"\}/);
  assert.match(page, /Last updated:/);
  assert.match(page, /آخرین به‌روزرسانی:/);
  assert.match(page, /cache: "no-store"/);
  assert.match(page, /referrerPolicy: "no-referrer"/);
  assert.match(page, /new AbortController\(\)/);
});

test("failed manual refresh keeps the last successful tracking data visible", () => {
  assert.match(page, /setData\(payload as Tracking\)/);
  assert.match(page, /آخرین اطلاعات دریافت‌شده نمایش داده می‌شود/);
  assert.match(page, /the last successfully retrieved information is still shown/);
});

test("tracking lookup errors offer a retry in both languages", () => {
  assert.match(page, /Try again/);
  assert.match(page, /تلاش دوباره/);
  assert.match(page, /token && <button type="button"/);
});

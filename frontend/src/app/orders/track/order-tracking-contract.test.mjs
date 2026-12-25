import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");

test("tracking page has route-aware Persian and English presentation", () => {
  assert.match(source, /usePathname\(\)/);
  assert.match(source, /pathname === "\/fa\/orders\/track"/);
  assert.match(source, /lang=\{locale\} dir=\{t\.direction\}/);
  assert.match(source, /eyebrow: "پیگیری سفارش"/);
  assert.match(source, /eyebrow: "ORDER TRACKING"/);
});

test("all known order states are localized and unknown states are not leaked", () => {
  for (const status of [
    "received", "under_review", "needs_information", "quoted",
    "awaiting_payment", "paid", "in_progress", "quality_review",
    "delivered", "completed", "cancelled",
  ]) {
    assert.match(source, new RegExp(status + ":"));
  }
  assert.match(source, /unknownStatus: "وضعیت در حال بررسی"/);
  assert.match(source, /unknownStatus: "Status update pending"/);
  assert.match(source, /\|\| t\.unknownStatus/);
  assert.match(source, /statusSteps: OrderStatus\[\] = \["received", "under_review", "quoted", "awaiting_payment", "paid"/);
  assert.match(source, /const done = currentIndex >= index;/);
  assert.match(source, /progressStatus = data\?\.status === "needs_information" \? "under_review" : data\?\.status/);
  assert.match(source, /progressStatus === step \? "font-black text-teal-900"/);
  assert.doesNotMatch(source, /currentIndex >= index \|\| data\.status === "cancelled"/);
});

test("tracking errors use locale-safe fallback copy", () => {
  assert.match(source, /containsPersian = \/\[\\u0600-\\u06FF\]\//);
  assert.match(source, /containsEnglish = \/\[A-Za-z\]\//);
  assert.match(source, /untranslated \? t\.networkError/);
});

test("tracking bearer token is delivered in a POST body and removed from the browser URL", () => {
  assert.match(source, /fragmentParams = new URLSearchParams\(window\.location\.hash/);
  assert.match(source, /fragmentParams\.get\("token"\) \|\| queryParams\.get\("token"\)/);
  assert.match(source, /queryParams\.delete\("token"\)/);
  assert.match(source, /window\\.history\\.replaceState\\(window\\.history\\.state, "", window\\.location\\.pathname/);
  assert.match(source, /method: "POST"/);
  assert.match(source, /body: JSON\.stringify\(\{ token: value \}\)/);
  assert.match(source, /cache: "no-store"/);
  assert.match(source, /queueMicrotask\(\(\) =>/);
  assert.match(source, /return \(\) => \{ active = false; \}/);
  assert.match(source, /fetch\(\`\$\{API\}\/orders\/track\`/);
  assert.doesNotMatch(source, /\/orders\/track\/\$\{encodeURIComponent\(value\)\}/);
});

const englishLayout = readFileSync(new URL("./layout.tsx", import.meta.url), "utf8");
const persianLayout = readFileSync(new URL("../../fa/orders/track/layout.tsx", import.meta.url), "utf8");

test("private tracking routes are noindex and expose reciprocal locale alternates", () => {
  assert.match(englishLayout, /canonical: "\/orders\/track"/);
  assert.match(persianLayout, /canonical: "\/fa\/orders\/track"/);
  for (const layout of [englishLayout, persianLayout]) {
    assert.match(layout, /index: false, follow: false/);
    assert.match(layout, /referrer: "no-referrer"/);
    assert.match(layout, /languages: \{ en: "\/orders\/track", fa: "\/fa\/orders\/track", "x-default": "\/orders\/track" \}/);
  }
});

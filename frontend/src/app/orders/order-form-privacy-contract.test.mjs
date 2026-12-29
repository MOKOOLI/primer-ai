import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { waitForApiReady } from "./api-readiness.mjs";

const app = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const englishForm = readFileSync(resolve(app, "orders/EnglishOrdersPage.tsx"), "utf8");
const persianForm = readFileSync(resolve(app, "orders/page.tsx"), "utf8");
const englishPrivacy = readFileSync(resolve(app, "privacy/page.tsx"), "utf8");
const persianPrivacy = readFileSync(resolve(app, "fa/privacy/page.tsx"), "utf8");

function countItems(source, key) {
  const arrays = [...source.matchAll(new RegExp(key + `\\s*:\\s*\\[([^\\]]*)\\]`, "g"))];
  return arrays.reduce((total, match) => total + (match[1].match(/"(?:[^"\\\\]|\\\\.)*"/g) || []).length, 0);
}
function groupIds(source, key) {
  return [...source.matchAll(new RegExp(key + `\\s*:\\s*"([^"]+)"`, "g"))].map(match => match[1]);
}

const backend = readFileSync(resolve(app, "../../../backend/orders_module.py"), "utf8");

test("both order forms obtain consent for the full submitted request, not only contact details", () => {
  assert.match(englishForm, /consent to processing all information I submit/);
  assert.match(englishForm, /selected services and deliverables/);
  assert.match(persianForm, /پردازش تمام اطلاعاتی که در این فرم وارد یا انتخاب می‌کنم/);
  assert.match(persianForm, /خدمات و خروجی‌های انتخاب‌شده/);
});

test("both privacy notices explain restricted Telegram receipts and public-channel limits", () => {
  assert.match(englishPrivacy, /public-channel alerts contain only the tracking code/);
  assert.match(englishPrivacy, /authorized administrators.*restricted private Telegram chat/);
  assert.match(englishPrivacy, /Telegram is not a secure research-data workspace/);
  assert.match(persianPrivacy, /کانال عمومی فقط کد پیگیری/);
  assert.match(persianPrivacy, /گفت‌وگوی خصوصی و محدود تلگرام برای مدیران مجاز/);
  assert.match(persianPrivacy, /تلگرام محیط امن تبادل داده‌های پژوهشی نیست/);
  assert.match(englishForm, /authorized administrators through a restricted Telegram chat/);
  assert.match(persianForm, /گفت‌وگوی محدود مدیران مجاز/);
});

test("English pharmaceutical form captures the same procurement and data-classification choices as Persian", () => {
  for (const value of ["to_be_discussed", "purchase_order", "contract", "direct_invoice"]) {
    assert.ok(englishForm.includes('value="' + value + '"') || englishForm.includes('value="' + value + '">'));
    assert.ok(persianForm.includes('value="' + value + '"'));
  }
  for (const value of ["public_or_non_sensitive", "internal_non_sensitive", "confidential_pending_nda"]) {
    assert.ok(englishForm.includes('value="' + value + '"') || englishForm.includes('value="' + value + '">'));
    assert.ok(persianForm.includes('value="' + value + '"'));
  }
  assert.match(englishForm, /"Procurement method: " \+ procurementMode/);
  assert.match(persianForm, /روش خرید\/تأمین:/);
});

test("order notification privacy language matches the backend's public/private split", () => {
  assert.match(backend, /if public_chat_id:/);
  assert.match(backend, /if admin_chat_id and admin_chat_id != public_chat_id:/);
  assert.match(backend, /private_sections/);
  assert.match(backend, /public_sections/);
});

test("English and Persian order catalogues expose the same ten service groups and 101 choices", () => {
  assert.deepEqual(groupIds(englishForm, "id"), groupIds(persianForm, "id"));
  assert.equal(groupIds(englishForm, "id").length, 10);
  assert.equal(countItems(englishForm, "services"), 101);
  assert.equal(countItems(persianForm, "items"), 101);
});


test("order readiness probe retries a sleeping API and accepts only database-ready responses", async () => {
  let calls = 0;
  let sleeps = 0;
  const ready = await waitForApiReady("https://api.example/", {
    attempts: 3,
    timeoutMs: 1000,
    delayMs: 0,
    sleep: async () => { sleeps += 1; },
    fetchImpl: async (url, options) => {
      calls += 1;
      assert.equal(url, "https://api.example/health");
      assert.equal(options.method, "GET");
      if (calls === 1) return { ok: false, status: 503, json: async () => ({ status: "starting" }) };
      return { ok: true, status: 200, json: async () => ({ ok: true, status: "ready", database: "connected" }) };
    },
  });
  assert.equal(ready, true);
  assert.equal(calls, 2);
  assert.equal(sleeps, 1);
});

test("order readiness probe fails closed after bounded retries", async () => {
  let calls = 0;
  const ready = await waitForApiReady("https://api.example", {
    attempts: 3,
    timeoutMs: 1000,
    delayMs: 0,
    sleep: async () => {},
    fetchImpl: async () => {
      calls += 1;
      return { ok: false, status: 503, json: async () => ({ detail: "not ready" }) };
    },
  });
  assert.equal(ready, false);
  assert.equal(calls, 3);
});

test("both order forms verify API readiness before their single non-idempotent order POST", () => {
  const persian = readFileSync(resolve(app, "orders/page.tsx"), "utf8");
  const english = readFileSync(resolve(app, "orders/EnglishOrdersPage.tsx"), "utf8");
  for (const [locale, source] of [["Persian", persian], ["English", english]]) {
    const readiness = source.indexOf("await waitForApiReady(API)");
    const orderPost = source.search(/fetch\(API\s*\+\s*["']\/orders["']/);
    assert.ok(readiness >= 0, locale + " form is missing the readiness probe");
    assert.ok(orderPost > readiness, locale + " form must probe readiness before POST /orders");
  }
});

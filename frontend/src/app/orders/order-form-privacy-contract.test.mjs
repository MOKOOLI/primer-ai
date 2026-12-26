import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const directory = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(directory, "page.tsx"), "utf8");

function quotedValues(block) {
  return [...block.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
}

test("every service and deliverable has an English display label", () => {
  const groupsBlock = source.slice(source.indexOf("const groups ="), source.indexOf("const deliverables ="));
  const serviceBlocks = [...groupsBlock.matchAll(/items:\s*\[([\s\S]*?)\]\s*\}/g)];
  assert.equal(serviceBlocks.length, 10, "Expected all ten service groups");

  const services = [...new Set(serviceBlocks.flatMap((match) => quotedValues(match[1])))];
  const deliverablesBlock = source.slice(source.indexOf("const deliverables ="), source.indexOf("const inputClass ="));
  const deliverables = quotedValues(deliverablesBlock.slice(deliverablesBlock.indexOf("["), deliverablesBlock.indexOf("];")));
  const labelsBlock = source.slice(source.indexOf("const serviceEnglish"), source.indexOf("const initialForm"));
  const labels = new Set([...labelsBlock.matchAll(/^\s*"([^"]+)":/gm)].map((match) => match[1]));

  for (const item of [...services, ...deliverables]) {
    assert.ok(labels.has(item), `Missing English label for canonical catalogue value: ${item}`);
  }
  assert.equal(services.length, 101, "Catalogue size changed; review translations and update this contract");
  assert.equal(deliverables.length, 9, "Deliverable catalogue size changed; review translations and update this contract");
});

test("locale and direction are derived from the route", () => {
  assert.match(source, /const pathname = usePathname\(\)/);
  assert.match(source, /const isEnglish = !pathname\.startsWith\("\/fa"\)/);
  assert.match(source, /lang=\{isEnglish\?"en":"fa"\} dir=\{isEnglish\?"ltr":"rtl"\}/);
  assert.match(source, /sector=pharma/);
  assert.match(source, /sector=research-validation/);
});

test("English display labels do not replace canonical service and deliverable payload values", () => {
  assert.match(source, /const displayService = \(item:string\) => isEnglish \? serviceEnglish\[item\] \|\| item : item/);
  assert.match(source, /const next = services\.includes\(item\) \? services\.filter\(x=>x!==item\) : \[\.\.\.services,item\]/);
  assert.match(source, /service_groups:selectedGroups,services,deliverables:selectedDeliverables/);
  assert.match(source, /<option key=\{x\} value=\{x\}>/);
});

test("localized success tracking links retain the private token and locale route", () => {
  assert.match(source, /isEnglish\?"\/orders\/track":"\/fa\/orders\/track"/);
  assert.match(source, /#token=\$\{encodeURIComponent\(data\.tracking_token\)\}/);
});

test("order submission safeguards and field limits remain in place", () => {
  assert.match(source, /if\(!form\.consent\)/);
  assert.match(source, /form\.website/);
  assert.match(source, /autoComplete="off"/);
  assert.match(source, /type="email" maxLength=\{254\}/);
  assert.match(source, /required minLength=\{30\} maxLength=\{6000\}/);
  assert.match(source, /maxLength=\{3000\}/);
  assert.match(source, /type="url" maxLength=\{1000\}/);
  assert.match(source, /t\.privacyWarning|t\.pharmaWarning/);
});

test("remaining visible section headings, hero tags and footer are localized", () => {
  for (const label of [
    "01 / SELECT SERVICES",
    "02 / PROJECT BRIEF",
    "03 / DELIVERABLES",
    "04 / REVIEW & SUBMIT",
    "YOUR REQUEST",
  ]) {
    assert.ok(source.includes(label), `Missing English locale label: ${label}`);
  }
  assert.match(source, /isEnglish\?"01 \/ SELECT SERVICES":"۰۱ \/ انتخاب خدمات"/);
  assert.match(source, /isEnglish\?"02 \/ PROJECT BRIEF":"۰۲ \/ مشخصات پروژه"/);
  assert.match(source, /isEnglish\?"03 \/ DELIVERABLES":"۰۳ \/ خروجی‌ها"/);
  assert.match(source, /isEnglish\?"04 \/ REVIEW & SUBMIT":"۰۴ \/ بازبینی و ثبت"/);
  assert.match(source, /isEnglish\?"YOUR REQUEST":"خلاصه درخواست"/);
  assert.match(source, /isEnglish\?"BioAIFlow · Research & Computational Biology":"BioAIFlow · پژوهش و زیست‌شناسی محاسباتی"/);
  assert.match(source, /ارزیابی اهداف دارویی/);
  assert.match(source, /طراحی مطالعه/);
  assert.match(source, /آمار زیستی/);
});

test("success and network-error fallbacks follow the active locale", () => {
  assert.match(source, /data\.order_code\|\|\(isEnglish\?"Submitted":"ثبت شد"\)/);
  assert.match(source, /untranslatedEnglishError=!isEnglish/);
  assert.match(source, /!message\|\|untranslatedEnglishError\?t\.networkError:message/);
});

test("pharma organization metadata is localized without changing canonical option values", () => {
  assert.match(source, /function buildPharmaNotes\(\)/);
  assert.match(source, /Additional organizational request details:/);
  assert.match(source, /اطلاعات تکمیلی درخواست سازمانی:/);
  assert.match(source, /Research & Development \(R&D\)/);
  assert.match(source, /تحقیق‌وتوسعه \(R&D\)/);
  assert.match(source, /Required before sharing details/);
  assert.match(source, /پیش از تبادل جزئیات لازم است/);
  assert.match(source, /Confidential; only after NDA and secure-channel approval/);
  assert.match(source, /اطلاعات محرمانه؛ فقط پس از NDA و تأیید مسیر امن/);
  assert.match(source, /additional_notes:buildPharmaNotes\(\)/);
  assert.match(source, /value="confidential_pending_nda"/);
  assert.match(source, /value="required_before_details"/);
  assert.match(source, /value="purchase_order"/);
});

const englishLayout = readFileSync(resolve(directory, "layout.tsx"), "utf8");
const persianLayout = readFileSync(resolve(directory, "../fa/orders/layout.tsx"), "utf8");

test("order form pages publish reciprocal language alternates and canonical URLs", () => {
  assert.match(englishLayout, /canonical: "\/orders"/);
  assert.match(persianLayout, /canonical: "\/fa\/orders"/);
  for (const layout of [englishLayout, persianLayout]) {
    assert.match(layout, /languages: \{ en: "\/orders", fa: "\/fa\/orders", "x-default": "\/orders" \}/);
    assert.match(layout, /https:\/\/bioaiflow\.ir/);
    assert.doesNotMatch(layout, /https:\/\/www\.bioaiflow\.ir/);
  }
  assert.match(englishLayout, /url: `\$\{SITE_URL\}\/orders`/);
  assert.match(persianLayout, /url: `\$\{SITE_URL\}\/fa\/orders`/);
});

test("privacy notice discloses restricted Telegram handling in both locales", () => {
  assert.match(source, /restricted BioAIFlow administrator chat in Telegram/);
  assert.match(source, /a public channel receives only a limited non-identifying notice/);
  assert.match(source, /Telegram is not a secure research-data workspace/);
  assert.match(source, /authorized administrators through a restricted Telegram chat/);
  assert.match(source, /گفت‌وگوی محدود مدیران BioAIFlow در تلگرام/);
  assert.match(source, /کانال عمومی فقط اعلان محدود و فاقد اطلاعات هویتی دریافت می‌کند/);
  assert.match(source, /تلگرام محیط امن تبادل داده‌های پژوهشی نیست/);
  assert.match(source, /ارسال جزئیات مرتبط سفارش برای مدیران مجاز در گفت‌وگوی محدود تلگرام/);
});


test("global header starts with the route locale before effects run", () => {
  const header = readFileSync(resolve(directory, "../GlobalSiteHeader.tsx"), "utf8");
  assert.ok(
    header.includes('useState<Lang>(() => isHome || pathname === "/fa" || pathname.startsWith("/fa/") ? "fa" : "en")'),
    "The initial header language must follow the current route on non-home pages.",
  );
});

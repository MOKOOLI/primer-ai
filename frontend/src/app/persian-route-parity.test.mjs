import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const app = resolve(root, "src/app");

const localizedRoutes = [
  "fa/research/pharma-data-bank/page.tsx",
  "fa/research/evidence-review/page.tsx",
  "fa/research/evidence-review/layout.tsx",
  "fa/research/intelligence-dossier/page.tsx",
  "fa/research/intelligence-dossier/layout.tsx",
  "fa/pharma/workspace/page.tsx",
  "fa/pharma/workspace/operations/page.tsx",
  "fa/pharma/workspace/reviews/page.tsx",
  "fa/orders/page.tsx",
  "fa/orders/layout.tsx",
  "fa/about/page.tsx",
  "fa/methodology/page.tsx",
  "fa/scientific-quality/page.tsx",
  "fa/institutional/page.tsx",
  "fa/privacy/page.tsx",
  "fa/portfolio/page.tsx",
  "fa/partners/page.tsx",
];

test("primary Persian navigation destinations have explicit route implementations", () => {
  for (const route of localizedRoutes) {
    assert.ok(existsSync(resolve(app, route)), `Missing localized route: /${route.replace(/\/page\.tsx$/, "")}`);
  }
});

test("homepage exposes all six specialist hubs", () => {
  const homepage = readFileSync(resolve(app, "page.tsx"), "utf8");
  assert.match(homepage, /research-development-validation/);
  assert.match(homepage, /شش حوزه تخصصی، یک جهان به‌هم‌پیوسته/);
  assert.match(homepage, /SIX SPECIALIST HUBS/);
});

test("localized client workspaces derive language from the URL, not stale local storage", () => {
  const localizedClients = [
    "research/evidence-review/page.tsx",
    "research/intelligence-dossier/page.tsx",
    "pharma/workspace/page.tsx",
    "pharma/workspace/operations/page.tsx",
    "pharma/workspace/reviews/page.tsx",
  ];
  for (const route of localizedClients) {
    const source = readFileSync(resolve(app, route), "utf8");
    assert.match(source, /window\.location\.pathname/ , `Locale must follow the route in ${route}`);
    assert.doesNotMatch(source, /setLang\(window\.localStorage\.getItem\(["']lang["']\)/,
      `Stale local-storage locale must not override ${route}`);
  }
});

test("private Persian research workspaces remain noindex", () => {
  for (const route of ["fa/research/evidence-review/layout.tsx", "fa/research/intelligence-dossier/layout.tsx", "fa/pharma/workspace/layout.tsx"]) {
    const source = readFileSync(resolve(app, route), "utf8");
    assert.match(source, /index:\s*false/);
  }
});

test("public Persian research pages are discoverable in sitemap", () => {
  const sitemap = readFileSync(resolve(app, "sitemap.ts"), "utf8");
  for (const route of ["/fa/research/pharma-data-bank", "/fa/orders", "/fa/methodology", "/fa/scientific-quality", "/fa/institutional", "/fa/about", "/fa/privacy", "/fa/portfolio", "/fa/partners"]) {
    assert.ok(sitemap.includes(route), `Sitemap is missing ${route}`);
  }
});


test("public metadata uses the non-www canonical production origin", () => {
  const metadataFiles = [
    "layout.tsx",
    "primer-metadata.ts",
    "about/page.tsx",
    "fa/about/page.tsx",
    "sitemap.ts",
    "methodology/page.tsx",
    "fa/methodology/page.tsx",
    "scientific-quality/page.tsx",
    "fa/scientific-quality/page.tsx",
    "partners/page.tsx",
    "fa/partners/page.tsx",
    "portfolio/page.tsx",
    "fa/portfolio/page.tsx",
    "institutional/page.tsx",
    "fa/institutional/page.tsx",
    "hubs/page.tsx",
    "fa/hubs/page.tsx",
    "hubs/[slug]/page.tsx",
    "fa/hubs/[slug]/page.tsx",
  ];
  for (const file of metadataFiles) {
    const source = readFileSync(resolve(app, file), "utf8");
    assert.doesNotMatch(source, /https:\/\/www\.bioaiflow\.ir/,
      `Legacy www origin must not appear in ${file}`);
  }

  // The shared metadata base resolves relative canonical URLs across the app.
  // Sitemap URLs are absolute and must independently use the same origin.
  for (const file of ["primer-metadata.ts", "sitemap.ts"]) {
    const source = readFileSync(resolve(app, file), "utf8");
    assert.match(source, /https:\/\/bioaiflow\.ir/,
      `Canonical production origin fallback must be explicit in ${file}`);
  }
});

test("English hub collection advertises reciprocal Persian and English alternates", () => {
  const source = readFileSync(resolve(app, "hubs/page.tsx"), "utf8");
  assert.match(source, /languages:\s*\{\s*en:\s*["']\/hubs["'],\s*fa:\s*["']\/fa\/hubs["']\s*\}/);
});


test("methodology and scientific-quality pages publish reciprocal locale alternates", () => {
  const pairs = [
    ["methodology/page.tsx", "/methodology", "/fa/methodology"],
    ["fa/methodology/page.tsx", "/methodology", "/fa/methodology"],
    ["scientific-quality/page.tsx", "/scientific-quality", "/fa/scientific-quality"],
    ["fa/scientific-quality/page.tsx", "/scientific-quality", "/fa/scientific-quality"],
    ["partners/page.tsx", "/partners", "/fa/partners"],
    ["fa/partners/page.tsx", "/partners", "/fa/partners"],
    ["portfolio/page.tsx", "/portfolio", "/fa/portfolio"],
    ["fa/portfolio/page.tsx", "/portfolio", "/fa/portfolio"],
    ["institutional/page.tsx", "/institutional", "/fa/institutional"],
    ["fa/institutional/page.tsx", "/institutional", "/fa/institutional"],
  ];
  for (const [file, english, persian] of pairs) {
    const source = readFileSync(resolve(app, file), "utf8");
    assert.ok(source.includes(english), `Missing English alternate in ${file}`);
    assert.ok(source.includes(persian), `Missing Persian alternate in ${file}`);
  }
});

test("sitemap uses the canonical non-www origin and includes both public locale pages", () => {
  const sitemap = readFileSync(resolve(app, "sitemap.ts"), "utf8");
  assert.doesNotMatch(sitemap, /https:\/\/www\.bioaiflow\.ir/);
  assert.match(sitemap, /https:\/\/bioaiflow\.ir/);
  for (const route of ["/methodology", "/fa/methodology", "/scientific-quality", "/fa/scientific-quality"]) {
    assert.ok(sitemap.includes(route), `Sitemap is missing ${route}`);
  }
});


test("all six specialist hub detail pages have matching Persian content and reciprocal locale alternates", () => {
  const hubData = readFileSync(resolve(app, "hubs/hub-data.ts"), "utf8");
  const englishPage = readFileSync(resolve(app, "hubs/[slug]/page.tsx"), "utf8");
  const persianPage = readFileSync(resolve(app, "fa/hubs/[slug]/page.tsx"), "utf8");
  const slugs = [...hubData.matchAll(/slug:\s*"([^"]+)"/g)].map((match) => match[1]);

  assert.equal(slugs.length, 6, "Expected six specialist hubs in the shared catalogue");
  assert.equal(new Set(slugs).size, slugs.length, "Hub slugs must be unique");
  for (const slug of slugs) {
    assert.ok(persianPage.includes(slug + ":{") || persianPage.includes('"' + slug + '":{'),
      "Missing Persian hub copy for " + slug);
  }
  assert.ok(englishPage.includes("languages: { canonical:") === false || englishPage.includes("languages: { en:") || englishPage.includes("languages: {en:"),
    "English hub page must declare locale alternates");
  assert.ok(englishPage.includes('fa: `/fa/hubs/${hub.slug}`'),
    "English hub page must link to the matching Persian detail route");
  assert.ok(persianPage.includes('languages:{fa:`/fa/hubs/${slug}`,en:`/hubs/${slug}`}'),
    "Persian hub page must publish reciprocal locale alternates");
  assert.ok(persianPage.includes("function toPersianPath("),
    "Persian hub links must use the locale-aware path helper");
});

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
  "fa/login/page.tsx",
  "fa/login/layout.tsx",
  "fa/forgot-password/page.tsx",
  "fa/forgot-password/layout.tsx",
  "fa/reset-password/page.tsx",
  "fa/reset-password/layout.tsx",
  "fa/orders/track/page.tsx", "fa/orders/track/layout.tsx",
  "fa/pay/[token]/page.tsx", "fa/pay/[token]/layout.tsx",
  "fa/pay/result/page.tsx", "fa/pay/result/layout.tsx",
  "fa/pricing/page.tsx", "fa/pricing/layout.tsx",
  "fa/research-copilot/page.tsx", "fa/research-copilot/layout.tsx",
  "fa/research/bioinformatics-suite/page.tsx", "fa/research/bioinformatics-suite/layout.tsx",
  "fa/services/bioinformatics-analysis/page.tsx", "fa/services/bioinformatics-analysis/layout.tsx",
  "fa/workspace/page.tsx", "fa/workspace/layout.tsx",
  "fa/roadmap/page.tsx", "fa/roadmap/layout.tsx",
  "fa/orders/layout.tsx",
  "fa/about/page.tsx",
  "fa/methodology/page.tsx",
  "fa/scientific-quality/page.tsx",
  "fa/institutional/page.tsx",
  "fa/privacy/page.tsx",
  "fa/portfolio/page.tsx",
  "fa/partners/page.tsx",
  "fa/industry/page.tsx",
];

test("industry solutions are available in both locales and expose commercial pathways", () => {
  const english = readFileSync(resolve(app, "industry/page.tsx"), "utf8");
  const persian = readFileSync(resolve(app, "fa/industry/page.tsx"), "utf8");
  const content = readFileSync(resolve(app, "IndustrySolutionsPage.tsx"), "utf8");
  assert.match(english, /IndustrySolutionsPage lang="en"/);
  assert.match(persian, /IndustrySolutionsPage lang="fa"/);
  for (const term of ["DrugTarget AI", "Patent Intelligence", "Molecule Intelligence", "Literature Copilot", "Pharma Opportunity Radar", "Technology Transfer", "scientific integrity"]) assert.ok(content.toLowerCase().includes(term.toLowerCase()), `Missing industry capability: ${term}`);
  assert.ok(content.includes("orders?sector=pharma"));
  assert.match(content, /imageCredits/);
});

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
  for (const route of ["/fa/research/pharma-data-bank", "/fa/orders", "/fa/methodology", "/fa/scientific-quality", "/fa/institutional", "/fa/about", "/fa/privacy", "/fa/portfolio", "/fa/partners", "/fa/roadmap"]) {
    assert.ok(sitemap.includes(route), `Sitemap is missing ${route}`);
  }
});


test("English specialist-hub directory reports the actual six-hub catalogue", () => {
  const directory = readFileSync(resolve(app, "hubs/page.tsx"), "utf8");
  const registry = readFileSync(resolve(app, "hubs/hub-data.ts"), "utf8");
  assert.match(directory, /One platform · Six specialist hubs/);
  assert.equal((registry.match(/slug: "/g) || []).length, 6);
});

test("authentication pages derive their language from the route", () => {
  for (const route of ["login/page.tsx", "forgot-password/page.tsx", "reset-password/page.tsx"]) {
    const source = readFileSync(resolve(app, route), "utf8");
    assert.match(source, /usePathname/ , `Missing route-aware locale in ${route}`);
    assert.ok(source.includes('pathname.startsWith("/fa/")'), `Locale must follow /fa/ in ${route}`);
  }
  const login = readFileSync(resolve(app, "login/page.tsx"), "utf8");
  const forgot = readFileSync(resolve(app, "forgot-password/page.tsx"), "utf8");
  const reset = readFileSync(resolve(app, "reset-password/page.tsx"), "utf8");
  assert.match(login, /fa \? "\/fa\/forgot-password" : "\/forgot-password"/);
  assert.match(forgot, /fa \? "\/fa\/login" : "\/login"/);
  assert.match(reset, /fa \? "\/fa\/login" : "\/login"/);
  assert.match(login, /htmlFor="login-email"/);
  assert.match(login, /id="login-email"/);
  assert.match(login, /htmlFor="login-password"/);
  assert.match(login, /id="login-password"/);
});

test("login and password-reset routes are excluded from search indexing", () => {
  for (const route of [
    "login/layout.tsx", "forgot-password/layout.tsx", "reset-password/layout.tsx",
    "fa/login/layout.tsx", "fa/forgot-password/layout.tsx", "fa/reset-password/layout.tsx",
    "pricing/layout.tsx", "fa/pricing/layout.tsx",
    "research-copilot/layout.tsx", "fa/research-copilot/layout.tsx", "fa/workspace/layout.tsx",
    "fa/orders/track/layout.tsx", "fa/pay/[token]/layout.tsx", "fa/pay/result/layout.tsx",
    "admin/orders/layout.tsx", "orders/track/layout.tsx", "pay/[token]/layout.tsx", "pay/result/layout.tsx", "workspace/layout.tsx",
  ]) {
    const source = readFileSync(resolve(app, route), "utf8");
    assert.match(source, /index:\s*false/, `Auth route must be noindex: ${route}`);
  }
});


test("orders route renders a real English form outside the Persian namespace", () => {
  const route = readFileSync(resolve(app, "orders/page.tsx"), "utf8");
  const english = readFileSync(resolve(app, "orders/EnglishOrdersPage.tsx"), "utf8");
  assert.match(route, /usePathname/);
  assert.match(route, /if \(!isPersianRoute\) return <EnglishOrdersPage \/>/);
  assert.match(english, /lang="en" dir="ltr"/);
  assert.match(english, /Submit research request/);
  assert.match(english, /fetch\(API \+ "\/orders"/);
  assert.match(english, /service_groups: selectedGroups/);
});


test("order confirmation preserves the Persian tracking route", () => {
  const route = readFileSync(resolve(app, "orders/page.tsx"), "utf8");
  assert.match(route, /\$\{isPersianRoute\?"\/fa":""\}\/orders\/track#token=/);
  const english = readFileSync(resolve(app, "orders/EnglishOrdersPage.tsx"), "utf8");
  assert.match(english, /\/orders\/track#token=/);
  assert.doesNotMatch(english, /\/fa\/orders\/track/);
});

test("research copilot language and shell direction follow the route", () => {
  const page = readFileSync(resolve(app, "research-copilot/page.tsx"), "utf8");
  const shell = readFileSync(resolve(app, "components/ResearchPageShell.tsx"), "utf8");
  assert.match(page, /usePathname/);
  assert.match(page, /lang=\{fa \? "fa" : "en"\}/);
  assert.match(shell, /lang\s*=\s*"en"/);
  assert.match(shell, /dir=\{fa\?"rtl":"ltr"\}/);
});


test("Persian research, service and workspace destinations have dedicated RTL pages", () => {
  for (const route of [
    "fa/research/bioinformatics-suite/page.tsx",
    "fa/services/bioinformatics-analysis/page.tsx",
    "fa/workspace/page.tsx",
  ]) {
    const source = readFileSync(resolve(app, route), "utf8");
    assert.match(source, /lang="fa" dir="rtl"/, `Persian route must declare RTL language: ${route}`);
  }
  const copilotRoute = readFileSync(resolve(app, "fa/research-copilot/page.tsx"), "utf8");
  assert.match(copilotRoute, /research-copilot\/page/);
});

test("public Persian bioinformatics and service routes are included in the sitemap", () => {
  const sitemap = readFileSync(resolve(app, "sitemap.ts"), "utf8");
  assert.match(sitemap, /"\/fa\/research\/bioinformatics-suite"/);
  assert.match(sitemap, /"\/fa\/services\/bioinformatics-analysis"/);
});


test("About page declares the active language and text direction", () => {
  const about = readFileSync(resolve(app, "AboutUs.tsx"), "utf8");
  assert.match(about, /lang=\{lang\} dir=\{fa \? "rtl" : "ltr"\}/);
  assert.match(about, /pharmaceutical research intelligence/);
  assert.doesNotMatch(about, /The Primer AI story/);
});


test("tracking and payment pages follow the active route language", () => {
  for (const route of ["orders/track/page.tsx", "pay/[token]/page.tsx", "pay/result/page.tsx"]) {
    const source = readFileSync(resolve(app, route), "utf8");
    assert.match(source, /usePathname/);
    assert.match(source, /lang=\{fa\?"fa":"en"\}/);
    assert.match(source, /dir=\{fa\?"rtl":"ltr"\}/);
  }
});


test("Persian order tracking localizes expired, invalid and unavailable responses", () => {
  const tracking = readFileSync(resolve(app, "orders/track/page.tsx"), "utf8");
  assert.match(tracking, /fa && response\.status === 404/);
  assert.match(tracking, /fa && response\.status === 410/);
  assert.match(tracking, /اعتبار لینک پیگیری به پایان رسیده است/);
  assert.match(tracking, /دریافت وضعیت سفارش ناموفق بود/);
  assert.match(tracking, /ارتباط با سرور برقرار نشد/);
});

test("payment result does not treat URL parameters alone as proof of payment", () => {
  const result = readFileSync(resolve(app, "pay/result/page.tsx"), "utf8");
  assert.match(result, /Payment gateway return received/);
  assert.match(result, /not, by itself, proof of payment/);
  assert.match(result, /server-side verification/);
  assert.doesNotMatch(result, /Payment confirmed|transaction was confirmed by the server/);
});

test("order tracking progress includes awaiting payment and does not mark cancelled requests complete", () => {
  const tracking = readFileSync(resolve(app, "orders/track/page.tsx"), "utf8");
  assert.match(tracking, /"awaiting_payment"/);
  assert.match(tracking, /data\.status === "needs_information" \? "under_review" : data\.status/);
  assert.match(tracking, /const done = currentIndex >= index;/);
  assert.doesNotMatch(tracking, /currentIndex >= index \|\| data\.status === "cancelled"/);
});


test("global navigation search covers key pharma pages and tools", () => {
  const header = readFileSync(resolve(app, "GlobalSiteHeader.tsx"), "utf8");
  for (const item of ["Pharma Data Bank", "Evidence Review", "Intelligence Dossier", "Primer Design", "RT-qPCR Analysis", "Research Copilot"]) {
    assert.ok(header.includes(item), `Search index should include ${item}`);
  }
  assert.match(header, /Find a page, hub or tool/);
});

test("research evidence pages expose their active document language", () => {
  for (const route of ["research/evidence-review/page.tsx", "research/intelligence-dossier/page.tsx"]) {
    const source = readFileSync(resolve(app, route), "utf8");
    assert.match(source, /lang=\{lang\} dir=\{fa \? "rtl" : "ltr"\}/);
  }
});

test("password reset token routes suppress referrer headers", () => {
  for (const route of ["reset-password/layout.tsx", "fa/reset-password/layout.tsx"]) {
    const source = readFileSync(resolve(app, route), "utf8");
    assert.match(source, /referrer: "no-referrer"/);
  }
});


test("homepage language selector broadcasts changes to the global site header", () => {
  const homepage = readFileSync(resolve(app, "page.tsx"), "utf8");
  assert.match(homepage, /document\.documentElement\.lang = lang/);
  assert.match(homepage, /new CustomEvent\("bioaiflow:language-change", \{ detail: lang \}\)/);
});


test("homepage hero communicates pharmaceutical research intelligence in both languages", () => {
  const homepage = readFileSync(resolve(app, "page.tsx"), "utf8");
  assert.match(homepage, /Drug targets · evidence · omics · knowledge graphs/);
  assert.match(homepage, /اهداف دارویی · شواهد · اُمیکس · گراف دانش/);
  assert.doesNotMatch(homepage, /hero_lane: "Gene · primers · qPCR · structure"/);
});

test("global site header listens for homepage locale changes", () => {
  const header = readFileSync(resolve(app, "GlobalSiteHeader.tsx"), "utf8");
  assert.match(header, /addEventListener\("bioaiflow:language-change", syncHomepageLocale\)/);
  assert.match(header, /setLang\(nextLang\)/);
  assert.match(header, /removeEventListener\("bioaiflow:language-change", syncHomepageLocale\)/);
});

test("Persian order submission localizes API and network failures", () => {
  const orders = readFileSync(resolve(app, "orders/page.tsx"), "utf8");
  assert.match(orders, /if\(isPersianRoute\)\{/);
  assert.match(orders, /response\.status === 429/);
  assert.match(orders, /response\.status >= 500/);
  assert.match(orders, /برخی اطلاعات درخواست نیاز به بررسی دارد/);
  assert.match(orders, /ارتباط با سرور برقرار نشد/);
  assert.match(orders, /Your request could not be submitted/);
});

test("Persian secure payment localizes API and network errors", () => {
  const payment = readFileSync(resolve(app, "pay/[token]/page.tsx"), "utf8");
  assert.match(payment, /localizedApiError/);
  assert.match(payment, /status\s*===\s*404/);
  assert.match(payment, /تعداد درخواست‌ها بیش از حد مجاز است/);
  assert.match(payment, /سرویس پرداخت در دسترس نیست/);
  assert.match(payment, /ارتباط با سرور یا درگاه برقرار نشد/);
  assert.match(payment, /نشانی امن درگاه پرداخت از سرور دریافت نشد/);
  assert.match(payment, /www\.zarinpal\.com/);
  assert.match(payment, /sandbox\.zarinpal\.com/);
  assert.match(payment, /redirect\.protocol === "https:"/);
  assert.match(payment, /Please check your connection/);
});


test("private order tracking uses a localized fallback for unknown backend statuses", () => {
  const tracking = readFileSync(resolve(app, "orders/track/page.tsx"), "utf8");
  assert.ok(tracking.includes('statusLabels[data.status]?.[fa?"fa":"en"] || (fa ? "وضعیت در حال بررسی" : "Status update pending")'));
});

test("order tracking locale metadata is reciprocal and token pages stay private", () => {
  for (const [route, canonical] of [["orders/track/layout.tsx", "/orders/track"], ["fa/orders/track/layout.tsx", "/fa/orders/track"]]) {
    const source = readFileSync(resolve(app, route), "utf8");
    assert.ok(source.includes('canonical: "' + canonical + '"'));
    assert.ok(source.includes('languages: { en: "/orders/track", fa: "/fa/orders/track", "x-default": "/orders/track" }'));
    assert.ok(source.includes('index: false, follow: false'));
    assert.ok(source.includes('referrer: "no-referrer"'));
  }
});

 
test("About pages position BioAIFlow around pharmaceutical research and expose clear next steps", () => {
  const about = readFileSync(resolve(app, "AboutUs.tsx"), "utf8");
  const englishRoute = readFileSync(resolve(app, "about/page.tsx"), "utf8");
  const persianRoute = readFileSync(resolve(app, "fa/about/page.tsx"), "utf8");
  assert.match(about, /Pharmaceutical research intelligence at BioAIFlow/);
  assert.match(about, /هوشمندی پژوهش دارویی در BioAIFlow/);
  assert.match(about, /Explore Pharma Intelligence/);
  assert.match(about, /Submit a research brief/);
  assert.match(englishRoute, /Pharmaceutical Research Intelligence/);
  assert.match(persianRoute, /هوشمندی پژوهش دارویی/);
});

 
test("empty pharmaceutical company directory offers a localized dossier request path", () => {
  const directory = readFileSync(resolve(app, "companies/CompanyDirectoryPage.tsx"), "utf8");
  assert.match(directory, /Request a company dossier/);
  assert.match(directory, /درخواست ایجاد پرونده شرکت/);
  assert.match(directory, /\/fa\/orders\?sector=pharma/);
  assert.match(directory, /\/orders\?sector=pharma/);
});

 
test("Pharma hub uses pharmaceutical research-intelligence positioning in both locales", () => {
  const data = readFileSync(resolve(app, "hubs/hub-data.ts"), "utf8");
  const translations = readFileSync(resolve(app, "hubs/HubText.tsx"), "utf8");
  const english = readFileSync(resolve(app, "hubs/[slug]/page.tsx"), "utf8");
  const persian = readFileSync(resolve(app, "fa/hubs/[slug]/page.tsx"), "utf8");
  assert.match(data, /Pharmaceutical Research Intelligence Hub/);
  assert.match(translations, /هاب هوشمندی پژوهش دارویی/);
  assert.match(english, /Pharmaceutical Research Intelligence & AI Drug Discovery/);
  assert.match(persian, /هوشمندی پژوهش دارویی و کشف دارو با هوش مصنوعی/);
  assert.match(english, /Request a pharmaceutical research project/);
  assert.match(translations, /درخواست پروژه پژوهش دارویی/);
});

 
test("Persian Pharma hub imports the shared locale translator for its partnership CTA", () => {
  const persian = readFileSync(resolve(app, "fa/hubs/[slug]/page.tsx"), "utf8");
  const translations = readFileSync(resolve(app, "hubs/HubText.tsx"), "utf8");
  assert.match(persian, /import \{ HubText \} from "\.\.\/\.\.\/\.\.\/hubs\/HubText"/);
  assert.match(persian, /Request a pharmaceutical research project/);
  assert.match(translations, /درخواست پروژه پژوهش دارویی/);
});


test("hub content locale follows the route and does not override it from localStorage", () => {
  const source = readFileSync(resolve(app, "hubs/HubText.tsx"), "utf8");
  assert.match(source, /import \{ usePathname \} from "next\/navigation"/);
  assert.match(source, /pathname\.startsWith\("\/fa\/"\)/);
  assert.doesNotMatch(source, /localStorage\.getItem\("lang"\)/);
  assert.doesNotMatch(source, /bioaiflow:language-change/);
});


test("public order forms expose reciprocal English and Persian hreflang metadata", () => {
  for (const [route, canonical] of [["orders/layout.tsx", "/orders"], ["fa/orders/layout.tsx", "/fa/orders"]]) {
    const source = readFileSync(resolve(app, route), "utf8");
    assert.match(source, new RegExp('canonical: "' + canonical.replaceAll("/", "\\/") + '"'));
    assert.match(source, /languages: \{ en: "\/orders", fa: "\/fa\/orders", "x-default": "\/orders" \}/);
  }
});


test("conventional PCR and qPCR guides have distinct search intent and reciprocal navigation", () => {
  const pcr = readFileSync(resolve(app, "learn/pcr-primer-design-guide/page.tsx"), "utf8");
  const qpcr = readFileSync(resolve(app, "learn/qpcr-primer-design-guide/page.tsx"), "utf8");
  assert.match(pcr, /Conventional PCR Primer Design: Tm, GC%/);
  assert.match(pcr, /Conventional PCR primer design: a practical guide/);
  assert.match(pcr, /Keep endpoint PCR and qPCR assay design distinct/);
  assert.match(pcr, /qPCR-specific primer design and validation guide/);
  assert.match(qpcr, /Conventional PCR primer design fundamentals/);
});


test("public SEO metadata uses the verified www canonical origin matching the Vercel 308 redirect", () => {
  const files = [
    "layout.tsx", "primer-metadata.ts", "sitemap.ts", "robots.ts",
    "hubs/page.tsx", "fa/hubs/page.tsx", "hubs/[slug]/page.tsx", "fa/hubs/[slug]/page.tsx",
    "institutional/page.tsx", "fa/institutional/page.tsx",
    "methodology/page.tsx", "fa/methodology/page.tsx",
    "partners/page.tsx", "fa/partners/page.tsx",
    "portfolio/page.tsx", "fa/portfolio/page.tsx",
    "scientific-quality/page.tsx", "fa/scientific-quality/page.tsx",
  ];
  for (const file of files) {
    const source = readFileSync(resolve(app, file), "utf8");
    assert.ok(!source.includes("https://bioaiflow.ir"), "Apex absolute URL remains in " + file);
  }
  for (const file of ["layout.tsx", "primer-metadata.ts", "sitemap.ts", "robots.ts"]) {
    const source = readFileSync(resolve(app, file), "utf8");
    assert.ok(source.includes("https://www.bioaiflow.ir"), "Canonical www fallback is missing from " + file);
  }
});

test("institutional, methodology, partnerships, portfolio and quality pages declare reciprocal language alternates", () => {
  const pairs = [
    ["institutional/page.tsx", "/institutional", "/fa/institutional"],
    ["fa/institutional/page.tsx", "/institutional", "/fa/institutional"],
    ["methodology/page.tsx", "/methodology", "/fa/methodology"],
    ["fa/methodology/page.tsx", "/methodology", "/fa/methodology"],
    ["partners/page.tsx", "/partners", "/fa/partners"],
    ["fa/partners/page.tsx", "/partners", "/fa/partners"],
    ["portfolio/page.tsx", "/portfolio", "/fa/portfolio"],
    ["fa/portfolio/page.tsx", "/portfolio", "/fa/portfolio"],
    ["scientific-quality/page.tsx", "/scientific-quality", "/fa/scientific-quality"],
    ["fa/scientific-quality/page.tsx", "/scientific-quality", "/fa/scientific-quality"],
    ["hubs/page.tsx", "/hubs", "/fa/hubs"],
    ["fa/hubs/page.tsx", "/hubs", "/fa/hubs"],
  ];
  for (const [file, english, persian] of pairs) {
    const source = readFileSync(resolve(app, file), "utf8");
    assert.ok(source.includes(english), "Missing English alternate in " + file);
    assert.ok(source.includes(persian), "Missing Persian alternate in " + file);
    assert.ok(source.includes('"x-default"'), "Missing x-default alternate in " + file);
  }
});

test("privacy pages expose reciprocal locale metadata on the canonical production origin", () => {
  const english = readFileSync(resolve(app, "privacy/layout.tsx"), "utf8");
  const persian = readFileSync(resolve(app, "fa/privacy/page.tsx"), "utf8");
  for (const source of [english, persian]) {
    assert.ok(source.includes('languages: { en: "/privacy", fa: "/fa/privacy", "x-default": "/privacy" }'));
    assert.ok(!source.includes("https://bioaiflow.ir"));
  }
  assert.ok(english.includes("https://www.bioaiflow.ir"));
});

test("AI discovery file describes current pharmaceutical platform scope and six public hubs accurately", () => {
  const llms = readFileSync(resolve(root, "public/llms.txt"), "utf8");
  assert.ok(llms.includes("Canonical website: https://www.bioaiflow.ir/"));
  assert.match(llms, /artificial intelligence and digital transformation in the pharmaceutical industry/i);
  assert.match(llms, /directory of six specialist hubs/i);
  assert.match(llms, /not currently a production self-service execution service/i);
  assert.ok(!llms.includes("https://bioaiflow.ir"));
  assert.doesNotMatch(llms, /github\.com\//);
  for (const route of ["/hubs/pharma", "/hubs/bioinformatics", "/hubs/molecular-biology", "/hubs/research-development-validation", "/hubs/research-education", "/hubs/collaboration"]) {
    assert.ok(llms.includes("https://www.bioaiflow.ir" + route), "Missing canonical hub " + route);
  }
});

test("robots policy permits search retrieval while keeping model-training crawlers disallowed", () => {
  const robots = readFileSync(resolve(app, "robots.ts"), "utf8");
  assert.ok(robots.includes('userAgent: "OAI-SearchBot", allow: "/"'));
  assert.ok(robots.includes('userAgent: "ChatGPT-User", allow: "/"'));
  assert.ok(robots.includes('userAgent: "PerplexityBot", allow: "/"'));
  assert.ok(robots.includes('userAgent: "GPTBot", disallow: "/"'));
  assert.ok(robots.includes('userAgent: "ClaudeBot", disallow: "/"'));
  assert.ok(robots.includes('userAgent: "Google-Extended", disallow: "/"'));
  assert.ok(robots.includes("sitemap.xml"));
  assert.ok(robots.includes("SITE_URL"));
  assert.ok(robots.includes("https://www.bioaiflow.ir"));
});


test("company watchlist history is organization-scoped and preserves incomplete source evidence", () => {
  const dossier = readFileSync(resolve(app, "PharmaCompanyDossier.tsx"), "utf8");
  const orgRoutes = readFileSync(resolve(root, "../backend/pharma_routes_org.py"), "utf8");
  assert.match(dossier, /kind=company_watchlist_scan/);
  assert.match(dossier, /kind: "company_watchlist_scan"/);
  assert.match(dossier, /source_error_details/);
  assert.match(dossier, /incomplete_counts/);
  assert.match(dossier, /Select an organization to retain scan history/);
  assert.match(dossier, /Saved scan history \(latest 20\)/);
  assert.match(dossier, /No background monitoring is performed/);
  assert.match(orgRoutes, /organization_id: str, kind: str \| None = None/);
  assert.match(orgRoutes, /query = query\.where\(library\.c\.kind == kind\)/);
});

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type Lang = "fa" | "en";
const languages: { code: Lang; label: string }[] = [
  { code: "fa", label: "فارسی" },
  { code: "en", label: "English" },
];
const entries = [
  { title: "دایرکتوری شرکت‌های دارویی", en: "Pharma Company Directory", href: "/companies", terms: "شرکت دارویی شرکت داروسازی زیست فناوری دارو API واکسن زیست مشابه تولید قراردادی pharma company pharmaceutical biotech directory Iran global manufacturer CDMO" },
  { title: "راهکارهای صنعتی دارو", en: "Pharma & Biotech Industry Solutions", href: "/industry", terms: "خدمات صنعتی شرکت دارویی قرارداد پروژه تحقیق توسعه درآمد هوش مصنوعی pharma industry solutions business services" },
  { title: "هوشمندی صنعت دارو", en: "Pharma Intelligence Hub", href: "/hubs/pharma", terms: "داروسازی شرکت دارویی تحقیق توسعه کشف دارو رقبا pharma drug company research development drug discovery" },
  { title: "بانک داده پژوهش دارویی", en: "Pharma Data Bank", href: "/research/pharma-data-bank", terms: "هدف دارویی ترکیب مسیر پروتئین مقاله کارآزمایی بالینی pharma target compound pathway protein publication clinical trial" },
  { title: "بازبینی شواهد", en: "Evidence Review", href: "/research/evidence-review", terms: "شواهد بالینی کیفیت کامل بودن داده شناسه کارآزمایی chembl evidence review clinical trial quality completeness" },
  { title: "پرونده هوشمندی دارویی", en: "Intelligence Dossier", href: "/research/intelligence-dossier", terms: "گراف دانش پرونده هدف ترکیب رابطه منبع dossier knowledge graph target compound provenance" },
  { title: "میزکار بیوانفورماتیک", en: "Bioinformatics Suite", href: "/research/bioinformatics-suite", terms: "اومیکس ژنومیک مسیر شبکه واریانت RNA seq bioinformatics omics genomics pathways network variant" },
  { title: "خدمات تحلیل بیوانفورماتیک", en: "Bioinformatics Services", href: "/services/bioinformatics-analysis", terms: "خدمات تحلیل داده RNA seq single cell docking آمار زیستی service analysis" },
  { title: "طراحی پرایمر", en: "Primer Design", href: "/tools/primer-design", terms: "پرایمر PCR اختصاصیت primer design pcr specificity" },
  { title: "تحلیل RT-qPCR", en: "RT-qPCR Analysis", href: "/tools/qpcr-analysis", terms: "کیفیت Ct ΔCt ΔΔCt qPCR expression gene analysis" },
  { title: "کاوش ژن و پروتئین", en: "Gene & Protein Explorer", href: "/tools/gene-protein-explorer", terms: "ژن پروتئین شناسه توالی ساختار gene protein explorer sequence structure" },
  { title: "دستیار پژوهش", en: "Research Copilot", href: "/research-copilot", terms: "هوش مصنوعی پرسش پژوهشی دستیار ai copilot research assistant" },
  { title: "فضای کاری پژوهش", en: "Research Workspace", href: "/workspace", terms: "فضای کار پروژه پرونده پژوهش workspace project dossier" },
  { title: "توسعه و اعتبارسنجی پژوهش", en: "Research Development & Validation", href: "/hubs/research-development-validation", terms: "طراحی مطالعه اعتبارسنجی روش آماری SOP تکرارپذیری research design validation assay validation statistics reproducibility" },
  { title: "بیوانفورماتیک", en: "Bioinformatics", href: "/hubs/bioinformatics", terms: "ژنومیک تحلیل داده ژن پروتئین genomics data analysis gene protein" },
  { title: "زیست‌شناسی مولکولی", en: "Molecular Biology", href: "/hubs/molecular-biology", terms: "پرایمر PCR qPCR توالی یابی آزمایشگاه primer sequencing" },
  { title: "پژوهش و آموزش", en: "Research & Education", href: "/hubs/research-education", terms: "مقاله آموزش پژوهش یادگیری paper education research" },
  { title: "همکاری علمی", en: "Scientific Collaboration", href: "/hubs/collaboration", terms: "متخصص شبکه همکاری پروژه scientist network collaboration project" },
  { title: "همه هاب‌های تخصصی", en: "All Specialist Hubs", href: "/hubs", terms: "هاب‌ها حوزه‌ها مسیرها hubs categories" },
  { title: "روش‌شناسی علمی", en: "Scientific Methodology", href: "/methodology", terms: "روش تحقیق اعتبارسنجی شفافیت تکرارپذیری methodology validation reproducibility" },
  { title: "کیفیت علمی", en: "Scientific Quality", href: "/scientific-quality", terms: "کیفیت علمی کنترل کیفیت روش اعتبارسنجی quality assurance scientific quality" },
  { title: "سبد خروجی‌های پژوهشی", en: "Research Portfolio", href: "/portfolio", terms: "گزارش خروجی پژوهش مقاله نمونه portfolio deliverables report" },
  { title: "پژوهش سازمانی", en: "Institutional Research", href: "/institutional", terms: "سازمان شرکت دارویی آزمایشگاه دانشگاه همکاری institutional organization" },
  { title: "همکاری‌ها", en: "Partners", href: "/partners", terms: "همکاری شریک مشارکت علمی partners collaboration" },
  { title: "نقشه راه", en: "Roadmap", href: "/roadmap", terms: "برنامه توسعه آینده roadmap product plans" },
  { title: "طرح‌ها و دسترسی", en: "Plans & Access", href: "/pricing", terms: "قیمت اشتراک دسترسی پرداخت plans pricing access subscription" },
  { title: "خدمات پژوهشی", en: "Research Services", href: "/orders", terms: "خدمات سفارش پروژه همکاری research services order" },
  { title: "درباره ما", en: "About BioAIFlow", href: "/about", terms: "درباره درباره ما about bioaiflow" },
];

export default function GlobalSiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === "/";
  const [lang, setLang] = useState<Lang>("fa");
  const localizedHref = (href: string, targetLang: Lang = lang) => {
    if (!href.startsWith("/") || href.startsWith("/fa/") || href === "/fa") return href;
    if (targetLang !== "fa" || href === "/") return href;
    return `/fa${href}`;
  };
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (isHome) {
      try {
        const saved = window.localStorage.getItem("lang");
        if (saved === "fa" || saved === "en") setLang(saved);
        else setLang("fa");
      } catch { setLang("fa"); }
    } else {
      const routeLang: Lang = pathname === "/fa" || pathname.startsWith("/fa/") ? "fa" : "en";
      setLang(routeLang);
      try { window.localStorage.setItem("lang", routeLang); } catch {}
    }
  }, [isHome, pathname]);

  useEffect(() => {
    if (!isHome) return;
    const syncHomepageLocale = (event: Event) => {
      const nextLang = (event as CustomEvent<Lang>).detail;
      if (nextLang === "fa" || nextLang === "en") setLang(nextLang);
    };
    window.addEventListener("bioaiflow:language-change", syncHomepageLocale);
    return () => window.removeEventListener("bioaiflow:language-change", syncHomepageLocale);
  }, [isHome]);

  useEffect(() => {
    if (!isHome) return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
    try { window.localStorage.setItem("lang", lang); } catch {}
    window.dispatchEvent(new CustomEvent("bioaiflow:language-change", { detail: lang }));
  }, [lang, isHome]);

  useEffect(() => {
    const keepLocale = (event: MouseEvent) => {
      const element = event.target as Element | null;
      const anchor = element?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const rawHref = anchor.getAttribute("href");
      if (!rawHref || anchor.hasAttribute("download") || rawHref.startsWith("#") || /^(mailto:|tel:|sms:|javascript:)/i.test(rawHref)) return;
      let destination: URL;
      try { destination = new URL(rawHref, window.location.origin); } catch { return; }
      if (destination.origin !== window.location.origin || destination.pathname.startsWith("/api/") || destination.pathname.startsWith("/_next/")) return;
      const activeLocale: Lang = isHome ? lang : pathname === "/fa" || pathname.startsWith("/fa/") ? "fa" : "en";
      if (activeLocale !== "fa" || destination.pathname === "/" || destination.pathname === "/fa" || destination.pathname.startsWith("/fa/")) return;
      const localizedPath = `/fa${destination.pathname}${destination.search}${destination.hash}`;
      anchor.setAttribute("href", localizedPath);
      if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        router.push(localizedPath);
      }
    };
    document.addEventListener("click", keepLocale, true);
    return () => document.removeEventListener("click", keepLocale, true);
  }, [isHome, lang, pathname, router]);

  useEffect(() => {
    setSearchOpen(false);
    setQuery("");
  }, [pathname]);

  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    if (!q) return entries.slice(0, 6);
    return entries.filter((item) => (item.title + " " + item.en + " " + item.terms).toLocaleLowerCase().includes(q)).slice(0, 7);
  }, [query]);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/90 bg-white/95 shadow-[0_4px_18px_-16px_rgba(15,45,55,.35)] backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 md:px-8">
        <Link href="/" className="shrink-0 text-xl font-black tracking-tight text-[#153b4a]">BioAIFlow<span className="text-emerald-600">.</span></Link>
        <div className="order-3 flex w-full flex-1 items-center gap-2 md:order-2 md:w-auto">
          <div className="relative min-w-0 flex-1">
            <label htmlFor="bioaiflow-site-search" className="sr-only">{lang === "fa" ? "یافتن صفحه، هاب یا ابزار" : "Find a page, hub or tool"}</label>
            <input id="bioaiflow-site-search" value={query} onFocus={() => setSearchOpen(true)} onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); }} onKeyDown={(event) => { if (event.key === "Escape") setSearchOpen(false); }} placeholder={lang === "fa" ? "یافتن صفحه، هاب یا ابزار..." : "Find a page, hub or tool..."} className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100" />
            <button type="button" aria-label={lang === "fa" ? "نمایش نتایج جست‌وجو" : "Show search results"} onClick={() => setSearchOpen((value) => !value)} className="absolute inset-y-0 end-2 px-2 text-slate-500">⌕</button>
            {searchOpen && <div className="absolute inset-x-0 top-12 z-[60] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <div className="px-3 py-2 text-[11px] font-bold text-slate-400">{lang === "fa" ? "صفحه‌ها، هاب‌ها و ابزارها" : "Pages, hubs and tools"}</div><p className="px-3 pb-2 text-[10px] leading-5 text-slate-400">{lang === "fa" ? "برای جست‌وجوی رکوردهای علمی از بانک داده پژوهش دارویی استفاده کنید." : "Use the Pharma Data Bank to explore scientific records."}</p>
              {results.length ? results.map((item) => <Link key={item.href} href={localizedHref(item.href)} onClick={() => setSearchOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-900"><span className="block font-semibold">{lang === "fa" ? item.title : item.en}</span><span className="mt-0.5 block text-[11px] text-slate-400">{item.en}</span></Link>) : <p className="px-3 py-4 text-sm text-slate-500">{lang === "fa" ? "نتیجه‌ای پیدا نشد؛ عبارت دیگری را امتحان کنید." : "No results found. Try another term."}</p>}
            </div>}
          </div>
          <select aria-label={lang === "fa" ? "انتخاب زبان" : "Select language"} value={lang} onChange={(event) => {
            const nextLang = event.target.value as Lang;
            if (!isHome) {
              const englishPath = pathname === "/fa" ? "/" : pathname.startsWith("/fa/") ? pathname.slice(3) : pathname;
              const nextPath = nextLang === "fa" ? `/fa${englishPath}` : englishPath;
              router.push(nextPath + window.location.search);
            } else {
              setLang(nextLang);
            }
          }} className="h-10 shrink-0 rounded-xl border border-slate-200 bg-white px-2 text-sm font-semibold text-slate-700 outline-none focus:border-emerald-400">
            {languages.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
          </select>
        </div>
        <nav className="order-2 ms-auto flex shrink-0 items-center gap-2 text-xs font-semibold text-slate-600 md:order-3 md:gap-3">
          <Link href={localizedHref("/industry")} aria-current={pathname.includes("/industry") ? "page" : undefined} className="rounded-lg bg-[#eaf5f3] px-3 py-2 font-bold text-emerald-800 transition hover:bg-emerald-100">{lang === "fa" ? "راهکارهای صنعتی" : "For Industry"}</Link>
          <Link href={localizedHref("/companies")} aria-current={pathname.includes("/companies") ? "page" : undefined} className="rounded-lg bg-[#eaf5f3] px-3 py-2 font-bold text-emerald-800 transition hover:bg-emerald-100">{lang === "fa" ? "شرکت‌های دارویی" : "Companies"}</Link>
          <Link href={localizedHref("/hubs")} className="hidden hover:text-emerald-700 sm:inline">{lang === "fa" ? "هاب‌ها" : "Hubs"}</Link>
          <a href="mailto:bioaiflow@gmail.com" className="hidden hover:text-emerald-700 sm:inline">{lang === "fa" ? "ارتباط با ادمین" : "Contact admin"}</a>
          <a href="https://t.me/Bioaiflow_admin" target="_blank" rel="noopener noreferrer" aria-label="Telegram support" className="rounded-lg bg-[#eaf5f3] px-3 py-2 text-emerald-800 hover:bg-emerald-100">Telegram</a>
        </nav>
      </div>
    </header>
  );
}

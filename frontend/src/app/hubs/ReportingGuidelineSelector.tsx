"use client";

import { useEffect, useState } from "react";

type Language = "en" | "fa";
type StudyType = "randomized" | "observational" | "systematic-review" | "review-protocol" | "animal" | "diagnostic" | "prediction" | "case-report" | "qualitative" | "economic" | "other";

const guidance: Record<StudyType, { code: string; name: string; purpose: string; url: string; companion?: { code: string; name: string; url: string } }> = {
  randomized: { code: "CONSORT", name: "Consolidated Standards of Reporting Trials", purpose: "Randomized trial reports; choose the relevant trial-specific extension where applicable.", url: "https://www.consort-spirit.org/", companion: { code: "SPIRIT", name: "Standard Protocol Items: Recommendations for Interventional Trials", url: "https://www.consort-spirit.org/" } },
  observational: { code: "STROBE", name: "Strengthening the Reporting of Observational Studies in Epidemiology", purpose: "Cohort, case-control and cross-sectional observational studies; use the design-specific checklist.", url: "https://www.strobe-statement.org/" },
  "systematic-review": { code: "PRISMA", name: "Preferred Reporting Items for Systematic Reviews and Meta-Analyses", purpose: "Systematic reviews and meta-analyses; select an extension for the review type when needed.", url: "https://www.prisma-statement.org/" },
  "review-protocol": { code: "PRISMA-P", name: "PRISMA for Review Protocols", purpose: "Protocols for systematic reviews and meta-analyses, before the review is completed.", url: "https://www.prisma-statement.org/Extensions/Protocols" },
  animal: { code: "ARRIVE", name: "Animal Research: Reporting of In Vivo Experiments", purpose: "In vivo animal research; consult the Essential 10 and Recommended Set.", url: "https://arriveguidelines.org/" },
  diagnostic: { code: "STARD", name: "Standards for Reporting Diagnostic Accuracy Studies", purpose: "Studies evaluating diagnostic accuracy, including index tests against a reference standard.", url: "https://www.equator-network.org/reporting-guidelines/stard/" },
  prediction: { code: "TRIPOD", name: "Transparent Reporting of a multivariable prediction model for Individual Prognosis Or Diagnosis", purpose: "Development or validation of prediction models; check the current TRIPOD guidance and extensions.", url: "https://www.tripod-statement.org/" },
  "case-report": { code: "CARE", name: "CAse REport guidelines", purpose: "Clinical case reports; check any relevant specialty-specific guidance.", url: "https://www.care-statement.org/" },
  qualitative: { code: "COREQ / SRQR", name: "Qualitative research reporting guidance", purpose: "COREQ is tailored to interviews and focus groups; SRQR provides broader qualitative reporting guidance.", url: "https://www.equator-network.org/reporting-guidelines/coreq/", companion: { code: "SRQR", name: "Standards for Reporting Qualitative Research", url: "https://www.equator-network.org/reporting-guidelines/srqr/" } },
  economic: { code: "CHEERS", name: "Consolidated Health Economic Evaluation Reporting Standards", purpose: "Health economic evaluations; use the current CHEERS checklist.", url: "https://www.equator-network.org/reporting-guidelines/cheers/" },
  other: { code: "EQUATOR Network", name: "Reporting guideline library", purpose: "Search the library by study design, research area and reporting purpose before selecting a checklist.", url: "https://www.equator-network.org/" },
};

const copy = {
  en: {
    eyebrow: "Transparent reporting support", title: "Research Reporting Guideline Selector",
    intro: "Choose the closest study type to find a commonly used reporting guideline and its official resource. This is a starting point—not an automated determination of every applicable checklist or extension.",
    label: "Study type", select: "Select a study type",
    options: [["randomized", "Randomized controlled trial"], ["observational", "Observational study"], ["systematic-review", "Completed systematic review / meta-analysis"], ["review-protocol", "Systematic review protocol"], ["animal", "In vivo animal study"], ["diagnostic", "Diagnostic accuracy study"], ["prediction", "Prediction model study"], ["case-report", "Clinical case report"], ["qualitative", "Qualitative interview / focus-group research"], ["economic", "Health economic evaluation"], ["other", "Other / unsure"]] as [StudyType, string][],
    recommended: "Suggested starting point", purpose: "When it is commonly used", companion: "Related guidance", open: "Official guideline resource",
    noteTitle: "Important: match the guideline to the actual methods",
    note: "Reporting guidelines improve completeness of reporting; they do not certify study quality, replace protocol registration, ethics review, or risk-of-bias assessment. Check the latest version, relevant extensions, journal instructions and the EQUATOR library with your supervisor or methods specialist.",
    empty: "Choose a study type to see a suggested reporting resource.",
  },
  fa: {
    eyebrow: "پشتیبانی از گزارش‌دهی شفاف", title: "انتخاب‌گر راهنمای گزارش‌دهی پژوهش",
    intro: "نزدیک‌ترین نوع مطالعه را انتخاب کنید تا یک راهنمای رایج گزارش‌دهی و منبع رسمی آن نمایش داده شود. این پیشنهاد نقطه شروع است، نه تشخیص خودکار همه چک‌لیست‌ها و ضمائم قابل‌اعمال.",
    label: "نوع مطالعه", select: "نوع مطالعه را انتخاب کنید",
    options: [["randomized", "کارآزمایی تصادفی‌سازی‌شده"], ["observational", "مطالعه مشاهده‌ای"], ["systematic-review", "مرور نظام‌مند / فراتحلیل تکمیل‌شده"], ["review-protocol", "پروتکل مرور نظام‌مند"], ["animal", "مطالعه حیوانی in vivo"], ["diagnostic", "مطالعه دقت تشخیصی"], ["prediction", "مطالعه مدل پیش‌بینی"], ["case-report", "گزارش مورد بالینی"], ["qualitative", "پژوهش کیفی مبتنی بر مصاحبه / گروه کانونی"], ["economic", "ارزیابی اقتصادی سلامت"], ["other", "سایر / نامشخص"]] as [StudyType, string][],
    recommended: "پیشنهاد اولیه", purpose: "موارد کاربرد رایج", companion: "راهنمای مرتبط", open: "منبع رسمی راهنما",
    noteTitle: "مهم: راهنما را با روش واقعی مطالعه تطبیق دهید",
    note: "راهنماهای گزارش‌دهی به کامل‌بودن گزارش کمک می‌کنند؛ اما کیفیت مطالعه را گواهی نمی‌کنند و جایگزین ثبت پروتکل، بررسی اخلاق یا ارزیابی خطر سوگیری نیستند. نسخه جدید، ضمائم مرتبط، دستورالعمل مجله و کتابخانه EQUATOR را با استاد راهنما یا متخصص روش‌شناسی بررسی کنید.",
    empty: "برای مشاهده راهنمای پیشنهادی، نوع مطالعه را انتخاب کنید.",
  },
} as const;

export function ReportingGuidelineSelector({ language = "en", onGuidelineChange }: { language?: Language; onGuidelineChange?: (summary: string | null) => void }) {
  const fa = language === "fa";
  const t = copy[language];
  const [studyType, setStudyType] = useState<StudyType | "">("");
  const selected = studyType ? guidance[studyType] : null;

  useEffect(() => {
    onGuidelineChange?.(selected ? `${selected.code} — ${selected.name}` : null);
  }, [onGuidelineChange, selected]);

  return (
    <section dir={fa ? "rtl" : "ltr"} lang={language} aria-labelledby="reporting-guideline-selector-title" className="rounded-3xl border border-cyan-200 bg-white p-5 shadow-sm md:p-8">
      <div className="max-w-3xl">
        <p className="text-[10px] font-bold uppercase tracking-[.18em] text-cyan-800">{t.eyebrow}</p>
        <h2 id="reporting-guideline-selector-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{t.title}</h2>
        <p className="mt-3 text-sm leading-8 text-slate-600">{t.intro}</p>
      </div>
      <label className="mt-6 block max-w-2xl">
        <span className="mb-2 block text-sm font-bold text-slate-800">{t.label}</span>
        <select value={studyType} onChange={(event) => setStudyType(event.target.value as StudyType | "")} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none focus:border-cyan-700">
          <option value="">{t.select}</option>
          {t.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {selected ? (
        <div className="mt-6 rounded-2xl border border-cyan-100 bg-cyan-50/50 p-5">
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-cyan-800">{t.recommended}</p>
          <h3 className="mt-2 text-xl font-black text-[#102b3b]">{selected.code}</h3>
          <p className="mt-1 text-sm font-semibold text-slate-800">{selected.name}</p>
          <p className="mt-3 text-sm leading-7 text-slate-700"><strong>{t.purpose}:</strong> {selected.purpose}</p>
          {selected.companion && <p className="mt-3 text-sm text-slate-700"><strong>{t.companion}:</strong> {selected.companion.code} — {selected.companion.name}</p>}
          <a href={selected.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex text-sm font-bold text-cyan-900 underline underline-offset-4">{t.open} ↗</a>
          {selected.companion && <a href={selected.companion.url} target="_blank" rel="noreferrer" className="ms-5 inline-flex text-sm font-bold text-cyan-900 underline underline-offset-4">{selected.companion.code} ↗</a>}
        </div>
      ) : <p className="mt-5 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">{t.empty}</p>}
      <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <h3 className="text-sm font-bold text-amber-950">{t.noteTitle}</h3>
        <p className="mt-2 text-xs leading-7 text-amber-950">{t.note}</p>
      </div>
    </section>
  );
}

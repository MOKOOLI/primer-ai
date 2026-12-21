"use client";

import { useEffect, useMemo, useState } from "react";

type Language = "en" | "fa";
type Design = "experimental" | "observational" | "review" | "computational" | "assay" | "other";

const copy = {
  en: {
    eyebrow: "Rule-based design review",
    title: "Research Design Assistant",
    intro: "Describe the study at a high level. The assistant checks completeness and flags design questions to resolve before protocol lock. It does not calculate sample size or replace expert statistical review.",
    design: "Study design",
    designs: [
      ["experimental", "Experimental / laboratory"],
      ["observational", "Observational"],
      ["review", "Systematic review / meta-analysis"],
      ["computational", "Bioinformatics / computational"],
      ["assay", "Assay / method validation"],
      ["other", "Other / exploratory"],
    ],
    question: "Research question and primary endpoint",
    groups: "Groups, comparators and controls",
    sampling: "Population / sample and eligibility",
    bias: "Bias control, randomization or blinding (if relevant)",
    analysis: "Analysis plan and sample-size rationale",
    run: "Review study design",
    clear: "Clear",
    results: "Review findings",
    gaps: "Missing or underspecified items",
    checks: "Design-specific questions",
    ready: "All core fields are populated. Expert review is still needed.",
    empty: "Add the core study details to generate a review.",
    missing: "Complete or justify this item before finalizing the protocol.",
    questions: {
      experimental: ["Are biological and technical replicates distinguished?", "Are positive and negative controls appropriate to the assay?", "Are randomization, blinding and batch effects addressed where feasible?", "Is the primary endpoint defined before data collection?"],
      observational: ["Are the source population and recruitment period defined?", "Are inclusion and exclusion criteria explicit?", "Are key confounders identified and their handling prespecified?", "Is missing-data handling described?"],
      review: ["Are databases, search dates and full search strategies documented?", "Are eligibility criteria and screening processes prespecified?", "Are duplicate screening and risk-of-bias methods described?", "Is a synthesis plan specified, including heterogeneity where relevant?"],
      computational: ["Are data sources, versions and access dates recorded?", "Are training, validation and test data separated appropriately?", "Is data leakage considered?", "Are code, parameters and reproducibility details documented?"],
      assay: ["Are intended use and measurable performance characteristics defined?", "Are reference materials and controls specified?", "Are precision, accuracy, range and robustness considered where relevant?", "Are acceptance criteria set before evaluating results?"],
      other: ["Is the design appropriate to the stated question?", "Are the primary outcome and decision criteria explicit?", "Are assumptions and limitations documented?", "Is there a plan to preserve traceability and reproducibility?"],
    } as Record<Design, string[]>,
    disclaimer: "This is a transparent rule-based completeness aid—not an AI scientific verdict, statistical analysis, ethics review, regulatory assessment or validation certificate.",
  },
  fa: {
    eyebrow: "بازبینی قاعده‌محور طراحی",
    title: "دستیار طراحی پژوهش",
    intro: "مشخصات کلی مطالعه را وارد کنید. ابزار کامل‌بودن اطلاعات را بررسی و پرسش‌هایی را که باید پیش از نهایی‌سازی پروتکل پاسخ داده شوند مشخص می‌کند. این ابزار حجم نمونه را محاسبه نمی‌کند و جایگزین بازبینی آماری تخصصی نیست.",
    design: "نوع طراحی مطالعه",
    designs: [
      ["experimental", "آزمایشی / آزمایشگاهی"],
      ["observational", "مشاهده‌ای"],
      ["review", "مرور نظام‌مند / فراتحلیل"],
      ["computational", "بیوانفورماتیک / محاسباتی"],
      ["assay", "اعتبارسنجی آزمون / روش"],
      ["other", "سایر / اکتشافی"],
    ],
    question: "پرسش پژوهش و پیامد اصلی",
    groups: "گروه‌ها، مقایسه‌گرها و کنترل‌ها",
    sampling: "جامعه / نمونه و معیارهای انتخاب",
    bias: "کنترل سوگیری، تصادفی‌سازی یا کورسازی (در صورت کاربرد)",
    analysis: "برنامه تحلیل و منطق حجم نمونه",
    run: "بازبینی طراحی مطالعه",
    clear: "پاک کردن",
    results: "یافته‌های بازبینی",
    gaps: "موارد ناقص یا مبهم",
    checks: "پرسش‌های اختصاصی نوع طراحی",
    ready: "همه فیلدهای اصلی تکمیل شده‌اند؛ بازبینی تخصصی همچنان ضروری است.",
    empty: "برای تولید بازبینی، اطلاعات اصلی مطالعه را وارد کنید.",
    missing: "پیش از نهایی‌سازی پروتکل این مورد را تکمیل یا توجیه کنید.",
    questions: {
      experimental: ["آیا تکرارهای زیستی از تکرارهای فنی تفکیک شده‌اند؟", "آیا کنترل‌های مثبت و منفی برای آزمون مناسب‌اند؟", "آیا تصادفی‌سازی، کورسازی و اثر بچ در صورت امکان بررسی شده‌اند؟", "آیا پیامد اصلی پیش از گردآوری داده تعریف شده است؟"],
      observational: ["جامعه منبع و بازه زمانی جذب مشخص است؟", "معیارهای ورود و خروج روشن هستند؟", "عوامل مخدوش‌کننده مهم شناسایی و نحوه مدیریت آن‌ها از پیش تعیین شده است؟", "روش مدیریت داده‌های گمشده شرح داده شده است؟"],
      review: ["پایگاه‌ها، تاریخ جست‌وجو و راهبرد کامل جست‌وجو ثبت شده‌اند؟", "معیارهای ورود و فرایند غربالگری از پیش تعیین شده‌اند؟", "غربالگری مستقل و روش ارزیابی خطر سوگیری مشخص است؟", "برنامه سنتز شواهد و در صورت لزوم ناهمگنی تعریف شده است؟"],
      computational: ["منابع داده، نسخه‌ها و تاریخ دسترسی ثبت شده‌اند؟", "مجموعه‌های آموزش، اعتبارسنجی و آزمون به‌درستی جدا شده‌اند؟", "خطر نشت داده بررسی شده است؟", "کد، پارامترها و جزئیات بازتولیدپذیری مستند شده‌اند؟"],
      assay: ["کاربرد موردنظر و ویژگی‌های عملکردی قابل‌اندازه‌گیری تعریف شده‌اند؟", "مواد مرجع و کنترل‌ها مشخص هستند؟", "دقت، صحت، دامنه و استحکام در صورت ارتباط بررسی شده‌اند؟", "معیارهای پذیرش پیش از ارزیابی نتایج تعیین شده‌اند؟"],
      other: ["آیا طراحی با پرسش پژوهش تناسب دارد؟", "پیامد اصلی و معیارهای تصمیم‌گیری روشن هستند؟", "فرض‌ها و محدودیت‌ها مستند شده‌اند؟", "برای رهگیری و بازتولیدپذیری داده برنامه وجود دارد؟"],
    } as Record<Design, string[]>,
    disclaimer: "این ابزار فقط یک کمک‌ابزار شفاف و قاعده‌محور برای بررسی کامل‌بودن اطلاعات است؛ نه داوری علمی هوشمند، تحلیل آماری، بررسی اخلاق، ارزیابی رگولاتوری یا گواهی اعتبارسنجی.",
  },
} as const;

const fieldKeys = ["question", "groups", "sampling", "bias", "analysis"] as const;

export function ResearchDesignAssistant({ language = "en", onSummaryChange }: { language?: Language; onSummaryChange?: (value: string | null) => void }) {
  const fa = language === "fa";
  const t = copy[language];
  const [design, setDesign] = useState<Design>("experimental");
  const [values, setValues] = useState<Record<(typeof fieldKeys)[number], string>>({
    question: "", groups: "", sampling: "", bias: "", analysis: "",
  });
  const [reviewed, setReviewed] = useState(false);

  const missing = useMemo(() => fieldKeys.filter((key) => !values[key].trim()), [values]);
  const questions = t.questions[design];
  useEffect(() => {
    onSummaryChange?.(JSON.stringify({ studyDesign: design, completedCoreFields: fieldKeys.length - missing.length, totalCoreFields: fieldKeys.length, missingFields: missing, reviewGenerated: reviewed, limitation: "Rule-based completeness review only; no scientific or statistical validity is established." }));
  }, [design, missing, onSummaryChange, reviewed]);

  return (
    <section dir={fa ? "rtl" : "ltr"} lang={fa ? "fa" : "en"} className="rounded-3xl border border-sky-200 bg-white p-5 shadow-sm md:p-8" aria-labelledby="research-design-assistant-title">
      <div className="max-w-3xl">
        <p className="text-[10px] font-bold uppercase tracking-[.18em] text-sky-700">{t.eyebrow}</p>
        <h2 id="research-design-assistant-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{t.title}</h2>
        <p className="mt-3 text-sm leading-8 text-slate-600">{t.intro}</p>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="block md:col-span-2">
          <span className="mb-2 block text-sm font-bold text-slate-800">{t.design}</span>
          <select value={design} onChange={(event) => { setDesign(event.target.value as Design); setReviewed(false); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
            {t.designs.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {fieldKeys.map((key, index) => {
          const label = t[key];
          return <label key={key} className={index === 0 ? "block md:col-span-2" : "block"}>
            <span className="mb-2 block text-sm font-bold text-slate-800">{label}</span>
            <textarea rows={index === 0 ? 3 : 2} value={values[key]} onChange={(event) => { setValues((current) => ({ ...current, [key]: event.target.value })); setReviewed(false); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-7 outline-none focus:border-sky-600" />
          </label>;
        })}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => setReviewed(true)} className="rounded-xl bg-sky-800 px-5 py-3 text-sm font-bold text-white hover:bg-sky-900">{t.run}</button>
        <button type="button" onClick={() => { setValues({ question: "", groups: "", sampling: "", bias: "", analysis: "" }); setDesign("experimental"); setReviewed(false); }} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700">{t.clear}</button>
      </div>
      {reviewed && <div className="mt-7 space-y-5 border-t border-slate-200 pt-6">
        <h3 className="text-lg font-extrabold text-[#102b3b]">{t.results}</h3>
        {missing.length > 0 ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <h4 className="font-bold text-amber-950">{t.gaps} ({missing.length})</h4>
          <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-7 text-amber-950">{missing.map((key) => <li key={key}>{t[key]} — {t.missing}</li>)}</ul>
        </div> : <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-7 text-emerald-950">{t.ready}</p>}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <h4 className="font-bold text-[#102b3b]">{t.checks}</h4>
          <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-7 text-slate-700">{questions.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
        <p className="text-xs leading-7 text-slate-500">{t.disclaimer}</p>
      </div>}
    </section>
  );
}

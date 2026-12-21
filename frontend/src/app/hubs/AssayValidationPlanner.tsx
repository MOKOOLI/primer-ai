"use client";

import { useEffect, useMemo, useState } from "react";

type Language = "en" | "fa";
const fields = ["intendedUse", "analyte", "matrix", "controls", "criteria", "precision", "accuracy", "range", "robustness", "records"] as const;
type Field = (typeof fields)[number];
type Values = Record<Field, string>;

const copy = {
  en: {
    eyebrow: "Fit-for-purpose assay planning",
    title: "Assay Validation Planner",
    intro: "Build a pre-validation checklist for an analytical or laboratory method. Define intended use, sample matrix, controls and performance criteria before collecting validation evidence.",
    labels: {
      intendedUse: "Intended use and decision the assay will support",
      analyte: "Analyte / target and measurement principle",
      matrix: "Sample matrix, population and relevant range",
      controls: "Reference materials, positive / negative controls and calibrators",
      criteria: "Predefined acceptance criteria and their rationale",
      precision: "Precision plan: repeatability, intermediate precision and replicates",
      accuracy: "Accuracy / trueness plan and comparison method",
      range: "Measuring range, dilution, detection or quantification limits (as relevant)",
      robustness: "Robustness, interference, stability and critical operating conditions",
      records: "SOP, equipment, operators, lot tracking, deviations and raw-data records",
    } as Record<Field, string>,
    review: "Generate planning checklist",
    reset: "Clear planner",
    summary: "Planning review",
    complete: "All planning topics have an entry. This does not establish that the method has passed validation.",
    gaps: "Topics needing definition",
    prompt: "Add a fit-for-purpose plan or document why this characteristic is not applicable.",
    guidance: "Suggested evidence to prepare",
    evidence: [
      "A protocol approved before testing, with version control and predefined acceptance criteria.",
      "A documented design covering runs, days, operators, instruments, reagent lots and replicate structure as appropriate.",
      "Traceable reference materials, calibrators and controls with suitability and lot information.",
      "Raw data, calculations, exclusions, deviations and an auditable analysis record.",
      "A final report that compares observed performance with the prespecified criteria and states limitations.",
    ],
    note: "This is a planning aid, not a validation execution, statistical calculation, regulatory determination or certification. Select characteristics according to intended use, risk and applicable standards; obtain qualified scientific and quality review.",
  },
  fa: {
    eyebrow: "برنامه‌ریزی آزمون متناسب با کاربرد",
    title: "برنامه‌ریز اعتبارسنجی آزمون",
    intro: "چک‌لیست پیش از اعتبارسنجی یک روش تحلیلی یا آزمایشگاهی را بسازید. کاربرد موردنظر، ماتریکس نمونه، کنترل‌ها و معیارهای عملکرد را پیش از گردآوری شواهد اعتبارسنجی تعریف کنید.",
    labels: {
      intendedUse: "کاربرد موردنظر و تصمیمی که آزمون پشتیبانی می‌کند",
      analyte: "آنالیت / هدف و اصل اندازه‌گیری",
      matrix: "ماتریکس نمونه، جامعه و دامنه مرتبط",
      controls: "مواد مرجع، کنترل مثبت و منفی و کالیبراتورها",
      criteria: "معیارهای پذیرش از پیش تعیین‌شده و منطق انتخاب آن‌ها",
      precision: "برنامه دقت: تکرارپذیری، دقت بینابینی و ساختار تکرارها",
      accuracy: "برنامه صحت / درستی و روش مقایسه",
      range: "دامنه اندازه‌گیری، رقیق‌سازی و حدود تشخیص یا کمّی‌سازی (در صورت کاربرد)",
      robustness: "استحکام، تداخل، پایداری و شرایط عملیاتی بحرانی",
      records: "SOP، تجهیزات، اپراتورها، رهگیری بچ، انحرافات و سوابق داده خام",
    } as Record<Field, string>,
    review: "ساخت چک‌لیست برنامه‌ریزی",
    reset: "پاک‌کردن فرم",
    summary: "بازبینی برنامه",
    complete: "برای همه موضوعات برنامه‌ای ثبت شده است؛ این موضوع به معنی قبولی روش در اعتبارسنجی نیست.",
    gaps: "موضوعات نیازمند تعریف",
    prompt: "یک برنامه متناسب با کاربرد ثبت کنید یا دلیل نامرتبط‌بودن این ویژگی را مستند کنید.",
    guidance: "شواهد پیشنهادی برای آماده‌سازی",
    evidence: [
      "پروتکل تأییدشده پیش از آزمون، همراه با کنترل نسخه و معیارهای پذیرش از پیش تعیین‌شده.",
      "طرح مستند شامل اجراها، روزها، اپراتورها، دستگاه‌ها، بچ مواد و ساختار تکرارها متناسب با روش.",
      "مواد مرجع، کالیبراتورها و کنترل‌های رهگیری‌پذیر همراه با اطلاعات تناسب و شماره بچ.",
      "داده خام، محاسبات، موارد حذف‌شده، انحرافات و سوابق تحلیل قابل ممیزی.",
      "گزارش نهایی که عملکرد مشاهده‌شده را با معیارهای از پیش تعیین‌شده مقایسه و محدودیت‌ها را بیان کند.",
    ],
    note: "این ابزار فقط برای برنامه‌ریزی است؛ اجرای اعتبارسنجی، محاسبه آماری، تعیین تکلیف رگولاتوری یا صدور گواهی انجام نمی‌دهد. ویژگی‌ها را بر اساس کاربرد، ریسک و استانداردهای مرتبط انتخاب کنید و بازبینی علمی و کیفی تخصصی بگیرید.",
  },
} as const;

const emptyValues = (): Values => ({
  intendedUse: "", analyte: "", matrix: "", controls: "", criteria: "",
  precision: "", accuracy: "", range: "", robustness: "", records: "",
});

export function AssayValidationPlanner({ language = "en", onSummaryChange }: { language?: Language; onSummaryChange?: (value: string | null) => void }) {
  const fa = language === "fa";
  const t = copy[language];
  const [values, setValues] = useState<Values>(emptyValues);
  const [reviewed, setReviewed] = useState(false);
  const missing = useMemo(() => fields.filter((field) => !values[field].trim()), [values]);
  useEffect(() => {
    const enteredCount = fields.length - missing.length;
    onSummaryChange?.(JSON.stringify({ status: reviewed ? "reviewed_as_planning_checklist" : "draft", enteredTopics: enteredCount, totalTopics: fields.length, missingTopics: missing.map((field) => field), allTopicsEntered: missing.length === 0, limitation: "User-entered planning completeness only; no assay validation evidence or performance result is assessed." }));
  }, [missing, onSummaryChange, reviewed]);

  return (
    <section dir={fa ? "rtl" : "ltr"} lang={fa ? "fa" : "en"} className="rounded-3xl border border-violet-200 bg-white p-5 shadow-sm md:p-8" aria-labelledby="assay-validation-planner-title">
      <div className="max-w-3xl">
        <p className="text-[10px] font-bold uppercase tracking-[.18em] text-violet-700">{t.eyebrow}</p>
        <h2 id="assay-validation-planner-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{t.title}</h2>
        <p className="mt-3 text-sm leading-8 text-slate-600">{t.intro}</p>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {fields.map((field, index) => (
          <label key={field} className={index < 2 ? "block md:col-span-2" : "block"}>
            <span className="mb-2 block text-sm font-bold text-slate-800">{t.labels[field]}</span>
            <textarea
              rows={index < 2 ? 3 : 2}
              value={values[field]}
              onChange={(event) => { setValues((current) => ({ ...current, [field]: event.target.value })); setReviewed(false); }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-7 outline-none focus:border-violet-600"
            />
          </label>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => setReviewed(true)} className="rounded-xl bg-violet-800 px-5 py-3 text-sm font-bold text-white hover:bg-violet-900">{t.review}</button>
        <button type="button" onClick={() => { setValues(emptyValues()); setReviewed(false); }} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700">{t.reset}</button>
      </div>
      {reviewed && (
        <div className="mt-7 space-y-5 border-t border-slate-200 pt-6">
          <h3 className="text-lg font-extrabold text-[#102b3b]">{t.summary}</h3>
          {missing.length ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <h4 className="font-bold text-amber-950">{t.gaps} ({missing.length})</h4>
              <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-7 text-amber-950">
                {missing.map((field) => <li key={field}>{t.labels[field]} — {t.prompt}</li>)}
              </ul>
            </div>
          ) : (
            <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-7 text-emerald-950">{t.complete}</p>
          )}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <h4 className="font-bold text-[#102b3b]">{t.guidance}</h4>
            <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-7 text-slate-700">
              {t.evidence.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
          <p className="text-xs leading-7 text-slate-500">{t.note}</p>
        </div>
      )}
    </section>
  );
}

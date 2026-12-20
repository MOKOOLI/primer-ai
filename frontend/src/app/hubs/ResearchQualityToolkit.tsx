"use client";

import { useMemo, useState } from "react";

type Language = "en" | "fa";
type CheckKey = "protocol" | "sampleIds" | "rawData" | "metadata" | "deviations" | "exclusions" | "analysis" | "environment" | "replicates" | "review";

const checklist: Record<Language, { eyebrow: string; title: string; intro: string; items: Record<CheckKey, string>; notesTitle: string; notes: { key: string; label: string; hint: string }[]; review: string; reset: string; exportReview: string; progress: string; complete: string; open: string; privacy: string; disclaimer: string }> = {
  en: {
    eyebrow: "Research quality & reproducibility",
    title: "Research Quality & Reproducibility Toolkit",
    intro: "Run a lightweight readiness review before sharing a dataset, handing over a project or preparing a manuscript. Mark only controls that are actually documented and available.",
    items: {
      protocol: "Approved protocol, SOP and version history are available",
      sampleIds: "Coded sample identifiers and a traceability key are controlled separately",
      rawData: "Original raw data are retained and linked to processed outputs",
      metadata: "Dataset metadata, units, formats and source are documented",
      deviations: "Protocol deviations and corrective actions are recorded",
      exclusions: "Exclusion rules and missing-data decisions are predefined and logged",
      analysis: "Analysis code, parameters, software versions and random seeds are recorded where relevant",
      environment: "Computational environment, reference databases and access dates are captured",
      replicates: "Biological and technical replicates, batches and operators are distinguishable",
      review: "A second-person review or independent reproduction check is documented",
    },
    notesTitle: "Project traceability notes",
    notes: [
      { key: "protocolRef", label: "Protocol / SOP ID and version", hint: "Use a document identifier and version, not confidential protocol contents." },
      { key: "datasetRef", label: "Dataset ID, source and version", hint: "Record a repository accession or internal coded dataset reference." },
      { key: "analysisRef", label: "Analysis code and environment", hint: "Repository commit, package lockfile, software and database versions." },
      { key: "deviationRef", label: "Deviation and exclusion log reference", hint: "Reference the controlled log; summarize unresolved issues without personal data." },
    ],
    review: "Review readiness",
    reset: "Clear review",
    exportReview: "Download review record (JSON)",
    progress: "Documented controls",
    complete: "All checklist controls are marked. This indicates documentation coverage only—not scientific validity or successful independent replication.",
    open: "Controls still needing evidence",
    privacy: "Privacy: use coded identifiers only. Do not enter patient names, direct identifiers, medical-record numbers, or confidential personal data. Entries remain in this browser session and are not submitted to BioAIFlow.",
    disclaimer: "This toolkit is a documentation aid. It does not audit source records, verify data integrity, assess ethics or regulatory compliance, or certify reproducibility. A qualified project reviewer must inspect the underlying evidence.",
  },
  fa: {
    eyebrow: "کیفیت پژوهش و بازتولیدپذیری",
    title: "ابزار کیفیت پژوهش و بازتولیدپذیری",
    intro: "پیش از اشتراک‌گذاری مجموعه‌داده، تحویل پروژه یا آماده‌سازی مقاله، یک بازبینی مقدماتی انجام دهید. فقط مواردی را علامت بزنید که شواهد آن‌ها واقعاً مستند و در دسترس است.",
    items: {
      protocol: "پروتکل یا SOP تأییدشده و تاریخچه نسخه‌ها در دسترس است",
      sampleIds: "شناسه‌های کدگذاری‌شده نمونه استفاده می‌شوند و کلید شناسایی جداگانه کنترل می‌شود",
      rawData: "داده خام اولیه نگهداری و به خروجی‌های پردازش‌شده متصل است",
      metadata: "فراداده مجموعه‌داده، واحدها، قالب و منبع ثبت شده‌اند",
      deviations: "انحرافات پروتکل و اقدامات اصلاحی ثبت شده‌اند",
      exclusions: "قواعد حذف و تصمیم‌های مربوط به داده گمشده از پیش تعریف و ثبت شده‌اند",
      analysis: "کد تحلیل، پارامترها، نسخه نرم‌افزار و در صورت کاربرد بذر تصادفی ثبت شده‌اند",
      environment: "محیط محاسباتی، پایگاه‌های مرجع و تاریخ دسترسی ثبت شده‌اند",
      replicates: "تکرارهای زیستی و فنی، بچ‌ها و اپراتورها از هم قابل تفکیک‌اند",
      review: "بازبینی نفر دوم یا بررسی بازتولید مستقل مستند شده است",
    },
    notesTitle: "یادداشت‌های رهگیری پروژه",
    notes: [
      { key: "protocolRef", label: "شناسه و نسخه پروتکل / SOP", hint: "شناسه سند و نسخه را بنویسید، نه محتوای محرمانه پروتکل را." },
      { key: "datasetRef", label: "شناسه، منبع و نسخه مجموعه‌داده", hint: "شناسه مخزن یا کد داخلی مجموعه‌داده را ثبت کنید." },
      { key: "analysisRef", label: "کد تحلیل و محیط اجرا", hint: "Commit مخزن، فایل قفل وابستگی‌ها، نسخه نرم‌افزار و پایگاه داده." },
      { key: "deviationRef", label: "مرجع ثبت انحرافات و موارد حذف", hint: "به سوابق کنترل‌شده ارجاع دهید؛ موارد حل‌نشده را بدون داده شخصی خلاصه کنید." },
    ],
    review: "بازبینی آمادگی",
    reset: "پاک‌کردن بازبینی",
    exportReview: "دریافت فایل گزارش بازبینی (JSON)",
    progress: "کنترل‌های مستند",
    complete: "همه کنترل‌های چک‌لیست علامت خورده‌اند. این فقط پوشش مستندسازی را نشان می‌دهد، نه اعتبار علمی یا موفقیت تکرار مستقل را.",
    open: "کنترل‌های نیازمند شواهد",
    privacy: "حریم خصوصی: فقط از شناسه‌های کدگذاری‌شده استفاده کنید. نام بیمار، شناسه مستقیم، شماره پرونده یا داده شخصی محرمانه وارد نکنید. ورودی‌ها فقط در نشست مرورگر باقی می‌مانند و به BioAIFlow ارسال نمی‌شوند.",
    disclaimer: "این ابزار کمک‌یار مستندسازی است. سوابق منبع را ممیزی نمی‌کند، یکپارچگی داده را راستی‌آزمایی نمی‌کند، انطباق اخلاقی یا رگولاتوری را ارزیابی نمی‌کند و گواهی بازتولیدپذیری صادر نمی‌کند. بازبین واجد صلاحیت باید شواهد اصلی را بررسی کند.",
  },
};

const keys: CheckKey[] = ["protocol", "sampleIds", "rawData", "metadata", "deviations", "exclusions", "analysis", "environment", "replicates", "review"];
const emptyNotes = () => ({ protocolRef: "", datasetRef: "", analysisRef: "", deviationRef: "" });

export function ResearchQualityToolkit({ language = "en" }: { language?: Language }) {
  const fa = language === "fa";
  const t = checklist[language];
  const [checked, setChecked] = useState<Record<CheckKey, boolean>>({
    protocol: false, sampleIds: false, rawData: false, metadata: false, deviations: false,
    exclusions: false, analysis: false, environment: false, replicates: false, review: false,
  });
  const [notes, setNotes] = useState<Record<string, string>>(emptyNotes);
  const [reviewed, setReviewed] = useState(false);
  const count = useMemo(() => keys.filter((key) => checked[key]).length, [checked]);
  const missing = keys.filter((key) => !checked[key]);

  const exportReview = () => {
    const record = {
      reportType: "research-quality-documentation-review",
      generatedAt: new Date().toISOString(),
      language,
      documentedControls: count,
      totalControls: keys.length,
      controls: keys.map((key) => ({ key, label: t.items[key], documented: checked[key] })),
      traceabilityNotes: notes,
      limitation: t.disclaimer,
    };
    const blob = new Blob([JSON.stringify(record, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bioaiflow-research-quality-review-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section dir={fa ? "rtl" : "ltr"} lang={fa ? "fa" : "en"} className="rounded-3xl border border-teal-200 bg-white p-5 shadow-sm md:p-8" aria-labelledby="research-quality-toolkit-title">
      <div className="max-w-3xl">
        <p className="text-[10px] font-bold uppercase tracking-[.18em] text-teal-700">{t.eyebrow}</p>
        <h2 id="research-quality-toolkit-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{t.title}</h2>
        <p className="mt-3 text-sm leading-8 text-slate-600">{t.intro}</p>
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {keys.map((key) => (
          <label key={key} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-700">
            <input type="checkbox" checked={checked[key]} onChange={(event) => { setChecked((current) => ({ ...current, [key]: event.target.checked })); setReviewed(false); }} className="mt-1 h-4 w-4 shrink-0 accent-teal-700" />
            <span>{t.items[key]}</span>
          </label>
        ))}
      </div>
      <div className="mt-6">
        <h3 className="text-lg font-extrabold text-[#102b3b]">{t.notesTitle}</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {t.notes.map((field) => (
            <label key={field.key} className="block">
              <span className="mb-2 block text-sm font-bold text-slate-800">{field.label}</span>
              <textarea rows={2} value={notes[field.key]} onChange={(event) => { setNotes((current) => ({ ...current, [field.key]: event.target.value })); setReviewed(false); }} placeholder={field.hint} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-7 outline-none focus:border-teal-600" />
            </label>
          ))}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => setReviewed(true)} className="rounded-xl bg-teal-800 px-5 py-3 text-sm font-bold text-white hover:bg-teal-900">{t.review}</button>
        <button type="button" onClick={exportReview} className="rounded-xl border border-teal-200 px-5 py-3 text-sm font-semibold text-teal-900 hover:bg-teal-50">{t.exportReview}</button>
        <button type="button" onClick={() => { setChecked({ protocol: false, sampleIds: false, rawData: false, metadata: false, deviations: false, exclusions: false, analysis: false, environment: false, replicates: false, review: false }); setNotes(emptyNotes()); setReviewed(false); }} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700">{t.reset}</button>
      </div>
      {reviewed && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5" aria-live="polite">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-extrabold text-[#102b3b]">{t.progress}</h3>
            <p className="text-sm font-bold tabular-nums text-teal-800">{count} / {keys.length}</p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-teal-700 transition-all" style={{ width: `${count / keys.length * 100}%` }} /></div>
          {missing.length ? (
            <div className="mt-5">
              <h4 className="font-bold text-amber-900">{t.open} ({missing.length})</h4>
              <ul className="mt-2 list-disc space-y-2 ps-5 text-sm leading-7 text-slate-700">{missing.map((key) => <li key={key}>{t.items[key]}</li>)}</ul>
            </div>
          ) : <p className="mt-5 text-sm leading-7 text-teal-900">{t.complete}</p>}
        </div>
      )}
      <p className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-7 text-amber-950">{t.privacy}</p>
      <p className="mt-3 text-xs leading-7 text-slate-500">{t.disclaimer}</p>
    </section>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";

type Language = "en" | "fa";
type EvidenceType = "systematic" | "trial" | "observational" | "preclinical" | "invitro" | "review" | "guideline" | "other";
type Citation = { id: number; reference: string; doi: string; year: string; evidence: EvidenceType; supports: string };
const evidenceLabels: Record<Language, Record<EvidenceType, string>> = {
  en: { systematic: "Systematic review / meta-analysis", trial: "Randomized or controlled clinical study", observational: "Observational human study", preclinical: "Animal / preclinical study", invitro: "In-vitro / laboratory study", review: "Narrative review", guideline: "Guideline / consensus", other: "Other / unclear" },
  fa: { systematic: "مرور نظام‌مند / فراتحلیل", trial: "مطالعه بالینی تصادفی یا کنترل‌شده", observational: "مطالعه مشاهده‌ای انسانی", preclinical: "مطالعه حیوانی / پیش‌بالینی", invitro: "مطالعه آزمایشگاهی / برون‌تنی", review: "مرور روایتی", guideline: "راهنما / اجماع تخصصی", other: "سایر / نامشخص" },
};
const evidenceTypes: EvidenceType[] = ["systematic", "trial", "observational", "preclinical", "invitro", "review", "guideline", "other"];
const makeCitation = (id: number): Citation => ({ id, reference: "", doi: "", year: "", evidence: "other", supports: "" });
export function ScientificEvidenceChecker({ language = "en", onSummaryChange }: { language?: Language; onSummaryChange?: (value: string | null) => void }) {
  const fa = language === "fa";
  const [citations, setCitations] = useState<Citation[]>([makeCitation(1)]);
  const [reviewed, setReviewed] = useState(false);
  const [nextId, setNextId] = useState(2);
  const summary = useMemo(() => citations.map((item) => {
    const doi = item.doi.trim();
    const doiValid = !doi || /^(https?:\/\/doi\.org\/)?10\.\d{4,9}\/[\S]+$/i.test(doi);
    const year = item.year.trim();
    const yearValid = !year || /^(18|19|20|21)\d{2}$/.test(year);
    const missing: string[] = [];
    if (!item.reference.trim()) missing.push(fa ? "مشخصات مرجع" : "Reference details");
    if (!item.supports.trim()) missing.push(fa ? "ادعای پشتیبانی‌شده" : "Claim supported");
    if (!year) missing.push(fa ? "سال انتشار" : "Publication year");
    if (!doi) missing.push("DOI");
    if (!doiValid) missing.push(fa ? "قالب DOI نامعتبر یا نیازمند بررسی" : "DOI format needs checking");
    if (!yearValid) missing.push(fa ? "قالب سال نامعتبر" : "Year format is invalid");
    return { id: item.id, missing, doiValid, yearValid };
  }), [citations, fa]);
  const ready = summary.filter((item) => item.missing.length === 0).length;
  useEffect(() => {
    onSummaryChange?.(JSON.stringify({ sourceRecords: citations.length, recordsWithCompleteBasicFields: ready, recordsNeedingAttention: citations.length - ready, reviewGenerated: reviewed, limitation: "Metadata and DOI/year format checks only; references, DOI existence, claim support and evidence quality are not verified." }));
  }, [citations.length, onSummaryChange, ready, reviewed]);
  const update = (id: number, field: keyof Citation, value: string) => {
    setCitations((current) => current.map((item) => item.id === id ? { ...item, [field]: value } : item));
    setReviewed(false);
  };
  const title = fa ? "بررسی‌گر کیفیت شواهد و استناد علمی" : "Scientific Evidence & Citation Quality Checker";
  return (
    <section dir={fa ? "rtl" : "ltr"} lang={fa ? "fa" : "en"} className="rounded-3xl border border-indigo-200 bg-white p-5 shadow-sm md:p-8" aria-labelledby="scientific-evidence-checker-title">
      <p className="text-[10px] font-bold uppercase tracking-[.18em] text-indigo-700">{fa ? "کیفیت شواهد و استناد" : "EVIDENCE & CITATION REVIEW"}</p>
      <h2 id="scientific-evidence-checker-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{title}</h2>
      <p className="mt-3 text-sm leading-8 text-slate-600">{fa ? "برای هر منبع، اطلاعات کتاب‌شناختی، نوع شواهد و ادعایی را که پشتیبانی می‌کند ثبت کنید. این ابزار کامل‌بودن اطلاعات ورودی و قالب DOI/سال را به‌صورت مقدماتی بررسی می‌کند؛ منابع را جست‌وجو یا راستی‌آزمایی نمی‌کند." : "Record bibliographic details, evidence type and the claim each source supports. This tool performs a preliminary completeness and DOI/year-format check; it does not retrieve or verify sources."}</p>
      <div className="mt-5 space-y-4">
        {citations.map((item, index) => (
          <fieldset key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <legend className="font-extrabold text-[#102b3b]">{fa ? `منبع ${index + 1}` : `Source ${index + 1}`}</legend>
              {citations.length > 1 && <button type="button" onClick={() => { setCitations((current) => current.filter((entry) => entry.id !== item.id)); setReviewed(false); }} className="text-xs font-semibold text-rose-700">{fa ? "حذف منبع" : "Remove source"}</button>}
            </div>
            <label className="mb-3 block">
              <span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "مشخصات مرجع (عنوان، نویسندگان، مجله)" : "Reference details (title, authors, journal)"}</span>
              <textarea rows={2} value={item.reference} onChange={(event) => update(item.id, "reference", event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm leading-6" />
            </label>
            <div className="grid gap-3 md:grid-cols-3">
              <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">DOI</span><input value={item.doi} onChange={(event) => update(item.id, "doi", event.target.value)} placeholder="10.xxxx/xxxxx" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" /></label>
              <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "سال انتشار" : "Publication year"}</span><input inputMode="numeric" value={item.year} onChange={(event) => update(item.id, "year", event.target.value)} placeholder="2026" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" /></label>
              <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "نوع شواهد" : "Evidence type"}</span><select value={item.evidence} onChange={(event) => update(item.id, "evidence", event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">{evidenceTypes.map((type) => <option key={type} value={type}>{evidenceLabels[language][type]}</option>)}</select></label>
            </div>
            <label className="mt-3 block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "این منبع کدام ادعا را پشتیبانی می‌کند؟" : "Which claim does this source support?"}</span><textarea rows={2} value={item.supports} onChange={(event) => update(item.id, "supports", event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm leading-6" /></label>
          </fieldset>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => { setCitations((current) => [...current, makeCitation(nextId)]); setNextId((value) => value + 1); setReviewed(false); }} className="rounded-xl border border-indigo-200 px-4 py-3 text-sm font-bold text-indigo-800">{fa ? "+ افزودن منبع" : "+ Add source"}</button>
        <button type="button" onClick={() => setReviewed(true)} className="rounded-xl bg-indigo-800 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-900">{fa ? "بررسی استنادها" : "Review citations"}</button>
        <button type="button" onClick={() => { setCitations([makeCitation(1)]); setNextId(2); setReviewed(false); }} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">{fa ? "شروع مجدد" : "Reset"}</button>
      </div>
      {reviewed && <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-extrabold text-[#102b3b]">{fa ? "خلاصه بررسی اولیه" : "Preliminary review summary"}</h3><p className="text-sm font-bold tabular-nums text-indigo-800">{ready} / {citations.length} {fa ? "منبع کامل" : "complete sources"}</p></div>
        <ul className="mt-3 space-y-3 text-sm leading-7 text-slate-700">{summary.map((entry, index) => <li key={entry.id} className="rounded-xl bg-white p-3"><strong>{fa ? `منبع ${index + 1}` : `Source ${index + 1}`}</strong>{entry.missing.length ? <span> — {fa ? "نیازمند تکمیل: " : "Needs attention: "}{entry.missing.join("، ")}</span> : <span> — {fa ? "فیلدهای پایه تکمیل شده‌اند." : "Basic fields are complete."}</span>}</li>)}</ul>
      </div>}
      <p className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-7 text-amber-950">{fa ? "محدودیت مهم: قالب DOI به‌تنهایی وجود یا صحت DOI را ثابت نمی‌کند. این ابزار نوع شواهد را رتبه‌بندی نمی‌کند و کیفیت روش‌شناسی، خطر سوگیری، ارتباط منبع با ادعا یا صحت نتایج را ارزیابی نمی‌کند. برای هر ادعا، متن منبع اصلی و راهنمای تخصصی حوزه را بررسی کنید." : "Important limitation: a DOI that matches the expected format is not proof that it exists or is correct. This tool does not rank evidence, assess methodology or risk of bias, or verify whether a source supports a claim. Check the original source and field-specific guidance for every claim."}</p>
    </section>
  );
}

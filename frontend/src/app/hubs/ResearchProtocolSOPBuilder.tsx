"use client";

import { useEffect, useMemo, useState } from "react";

type Language = "en" | "fa";
type FieldKey = "purpose" | "scope" | "materials" | "equipment" | "procedure" | "quality" | "deviations" | "records" | "safety" | "references";
type Field = { key: FieldKey; en: string; fa: string; hintEn: string; hintFa: string };
const fields: Field[] = [
  { key: "purpose", en: "Purpose and intended outcome", fa: "هدف و خروجی مورد انتظار", hintEn: "What is this protocol intended to achieve? Define the intended output.", hintFa: "این پروتکل برای دستیابی به چه هدفی تدوین می‌شود؟ خروجی مورد انتظار را مشخص کنید." },
  { key: "scope", en: "Scope, applicability and responsibilities", fa: "دامنه کاربرد و مسئولیت‌ها", hintEn: "State where it applies, exclusions, roles and required competencies.", hintFa: "محل کاربرد، موارد خارج از دامنه، نقش‌ها و صلاحیت‌های موردنیاز را بنویسید." },
  { key: "materials", en: "Materials, reagents and consumables", fa: "مواد، معرف‌ها و اقلام مصرفی", hintEn: "List specifications, grades, suppliers and lot-tracking requirements where relevant.", hintFa: "مشخصات، گرید، تأمین‌کننده و الزامات رهگیری شماره بچ را در صورت نیاز ثبت کنید." },
  { key: "equipment", en: "Equipment and setup", fa: "تجهیزات و آماده‌سازی", hintEn: "Include equipment identifiers, calibration or maintenance status and setup conditions.", hintFa: "شناسه تجهیزات، وضعیت کالیبراسیون یا نگهداری و شرایط آماده‌سازی را درج کنید." },
  { key: "procedure", en: "Step-by-step procedure", fa: "روش اجرا به‌ترتیب مراحل", hintEn: "Use numbered, observable actions. Define critical parameters and hold points.", hintFa: "مراحل را به‌شکل اقدامات روشن و قابل مشاهده بنویسید؛ پارامترهای بحرانی و نقاط توقف را مشخص کنید." },
  { key: "quality", en: "Quality controls and acceptance criteria", fa: "کنترل‌های کیفیت و معیارهای پذیرش", hintEn: "Define controls, measurable acceptance criteria, rationale and actions when criteria fail.", hintFa: "کنترل‌ها، معیارهای پذیرش قابل‌اندازه‌گیری، منطق آن‌ها و اقدام هنگام عدم پذیرش را تعریف کنید." },
  { key: "deviations", en: "Deviations, nonconformities and corrective actions", fa: "انحرافات، عدم انطباق و اقدامات اصلاحی", hintEn: "Explain how to document, assess, escalate and close deviations.", hintFa: "نحوه ثبت، ارزیابی، ارجاع و بستن انحرافات را توضیح دهید." },
  { key: "records", en: "Records, data integrity and traceability", fa: "سوابق، یکپارچگی داده و رهگیری", hintEn: "Identify forms, raw data, record retention, identifiers and review responsibilities.", hintFa: "فرم‌ها، داده خام، نگهداری سوابق، شناسه‌ها و مسئولیت بازبینی را مشخص کنید." },
  { key: "safety", en: "Safety, waste and emergency considerations", fa: "ایمنی، پسماند و ملاحظات اضطراری", hintEn: "Refer to approved institutional safety procedures; do not improvise hazardous instructions.", hintFa: "به دستورالعمل‌های ایمنی مصوب سازمان ارجاع دهید و دستورالعمل پرخطر را بدون تأیید تخصصی تدوین نکنید." },
  { key: "references", en: "References and related controlled documents", fa: "منابع و اسناد کنترل‌شده مرتبط", hintEn: "List source documents, related SOPs, forms and applicable standards with versions.", hintFa: "اسناد مرجع، SOPهای مرتبط، فرم‌ها و استانداردهای کاربردی را همراه نسخه ثبت کنید." },
];
type Draft = Record<FieldKey, string>;
const emptyDraft = (): Draft => Object.fromEntries(fields.map((field) => [field.key, ""])) as Draft;
export function ResearchProtocolSOPBuilder({ language = "en", onSummaryChange }: { language?: Language; onSummaryChange?: (value: string | null) => void }) {
  const fa = language === "fa";
  const [name, setName] = useState("");
  const [docId, setDocId] = useState("");
  const [version, setVersion] = useState("0.1");
  const [owner, setOwner] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [reviewed, setReviewed] = useState(false);
  const completed = useMemo(() => fields.filter((field) => draft[field.key].trim().length > 0), [draft]);
  useEffect(() => {
    onSummaryChange?.(JSON.stringify({ completedSections: completed.length, totalSections: fields.length, missingSections: fields.filter((field) => !draft[field.key].trim()).map((field) => field.key), reviewGenerated: reviewed, hasDocumentTitle: Boolean(name.trim()), hasDocumentId: Boolean(docId.trim()), limitation: "Draft completeness only; this document is not an approved SOP or authorized operational instruction." }));
  }, [completed.length, docId, draft, name, onSummaryChange, reviewed]);
  const title = fa ? "سازنده پروتکل پژوهشی و دستورالعمل اجرایی استاندارد (SOP)" : "Research Protocol & SOP Builder";
  const update = (key: FieldKey, value: string) => { setDraft((current) => ({ ...current, [key]: value })); setReviewed(false); };
  const preview = [
    `# ${name || (fa ? "عنوان سند" : "Document title")}`,
    `\n${fa ? "شناسه سند" : "Document ID"}: ${docId || "—"} | ${fa ? "نسخه" : "Version"}: ${version || "—"}`,
    `${fa ? "مسئول سند" : "Document owner"}: ${owner || "—"} | ${fa ? "تاریخ اجرا" : "Effective date"}: ${effectiveDate || "—"}`,
    ...fields.map((field) => `\n## ${fa ? field.fa : field.en}\n${draft[field.key].trim() || (fa ? "[تکمیل نشده]" : "[Not completed]")}`),
  ].join("\n");
  const copy = async () => {
    try { await navigator.clipboard.writeText(preview); }
    catch { /* Clipboard access may be unavailable in restricted browser contexts. */ }
  };
  return (
    <section dir={fa ? "rtl" : "ltr"} lang={fa ? "fa" : "en"} className="rounded-3xl border border-cyan-200 bg-white p-5 shadow-sm md:p-8" aria-labelledby="protocol-sop-builder-title">
      <p className="text-[10px] font-bold uppercase tracking-[.18em] text-cyan-700">{fa ? "ساختاردهی اسناد پژوهشی" : "RESEARCH DOCUMENTATION"}</p>
      <h2 id="protocol-sop-builder-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{title}</h2>
      <p className="mt-3 text-sm leading-8 text-slate-600">{fa ? "پیش‌نویس ساختاریافته پروتکل یا SOP تهیه کنید. این ابزار قالب اولیه می‌سازد؛ محتوای فنی، ایمنی، معیارهای پذیرش و نسخه نهایی باید توسط مسئولان واجد صلاحیت بررسی و تصویب شود." : "Create a structured first draft of a research protocol or SOP. This tool provides a drafting framework; technical content, safety controls, acceptance criteria and final approval must be reviewed by qualified personnel."}</p>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "عنوان سند" : "Document title"}</span><input value={name} onChange={(event) => { setName(event.target.value); setReviewed(false); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" /></label>
        <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "شناسه سند" : "Document ID"}</span><input value={docId} onChange={(event) => { setDocId(event.target.value); setReviewed(false); }} placeholder="SOP-XXX" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" /></label>
        <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "نسخه" : "Version"}</span><input value={version} onChange={(event) => { setVersion(event.target.value); setReviewed(false); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" /></label>
        <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "مسئول سند" : "Document owner"}</span><input value={owner} onChange={(event) => { setOwner(event.target.value); setReviewed(false); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" /></label>
        <label className="block md:col-span-2"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "تاریخ اجرا (در صورت تعیین)" : "Effective date (if assigned)"}</span><input type="date" value={effectiveDate} onChange={(event) => { setEffectiveDate(event.target.value); setReviewed(false); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm md:max-w-xs" /></label>
      </div>
      <div className="mt-6 space-y-4">
        {fields.map((field, index) => (
          <label key={field.key} className="block rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <span className="mb-1 block text-sm font-extrabold text-[#102b3b]">{index + 1}. {fa ? field.fa : field.en}</span>
            <span className="mb-2 block text-xs leading-6 text-slate-500">{fa ? field.hintFa : field.hintEn}</span>
            <textarea rows={3} value={draft[field.key]} onChange={(event) => update(field.key, event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm leading-7" />
          </label>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => setReviewed(true)} className="rounded-xl bg-cyan-800 px-5 py-3 text-sm font-bold text-white hover:bg-cyan-900">{fa ? "بررسی تکمیل بودن پیش‌نویس" : "Review draft completeness"}</button>
        <button type="button" onClick={copy} className="rounded-xl border border-cyan-200 px-4 py-3 text-sm font-bold text-cyan-900">{fa ? "کپی پیش‌نویس متنی" : "Copy text draft"}</button>
        <button type="button" onClick={() => { setName(""); setDocId(""); setVersion("0.1"); setOwner(""); setEffectiveDate(""); setDraft(emptyDraft()); setReviewed(false); }} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">{fa ? "پاک‌کردن فرم" : "Clear form"}</button>
      </div>
      {reviewed && <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-extrabold text-[#102b3b]">{fa ? "پوشش بخش‌های پیش‌نویس" : "Draft section coverage"}</h3><p className="text-sm font-bold tabular-nums text-cyan-900">{completed.length} / {fields.length}</p></div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-cyan-700" style={{ width: `${completed.length / fields.length * 100}%` }} /></div>
        <p className="mt-3 text-sm leading-7 text-slate-700">{fa ? "بخش‌های تکمیل‌شده: " : "Completed sections: "}{completed.length ? completed.map((field) => fa ? field.fa : field.en).join("؛ ") : (fa ? "هنوز بخشی تکمیل نشده است." : "No sections completed yet.")}</p>
      </div>}
      <p className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-7 text-amber-950">{fa ? "هشدار: از این ابزار برای تولید دستورالعمل اجرایی تأییدنشده یا جایگزینی SOP مصوب استفاده نکنید. مراحل حساس، ایمنی زیستی، مواد خطرناک، تجهیزات، حدود پذیرش و الزامات قانونی باید توسط متخصص مسئول و نظام کیفیت سازمان بازبینی و تصویب شوند. اطلاعات بیمار یا داده محرمانه وارد نکنید." : "Important: do not use this tool to issue an unapproved operational instruction or replace an approved SOP. Critical steps, biosafety, hazardous materials, equipment, acceptance limits and legal requirements must be reviewed and approved by the responsible expert and institutional quality system. Do not enter patient or confidential data."}</p>
    </section>
  );
}

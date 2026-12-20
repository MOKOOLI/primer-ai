"use client";

import { useEffect, useState } from "react";

type Lang = "en" | "fa";
type DecisionType = "design" | "protocol" | "data" | "analysis" | "quality" | "other";
type DecisionStatus = "proposed" | "approved" | "rejected" | "superseded";
type Entry = { id: number; date: string; type: DecisionType; status: DecisionStatus; title: string; rationale: string; impact: string; owner: string; followUp: string };
const copy = {
 en: { title:"Research Workflow & Decision Log", eyebrow:"RESEARCH GOVERNANCE & TRACEABILITY", intro:"Maintain a concise, dated record of important research decisions, why they were made, their impact and any follow-up actions.", add:"Add decision", empty:"No decisions recorded yet.", date:"Decision date", type:"Decision area", status:"Decision status", titleField:"Decision / change", rationale:"Rationale and evidence considered", impact:"Expected impact / affected work", owner:"Decision owner / reviewer", follow:"Follow-up action", remove:"Remove", review:"Review log", copy:"Copy decision log", exportJson:"Download JSON", reset:"Clear log", count:"Recorded decisions", proposed:"Proposed", approved:"Approved", rejected:"Rejected", superseded:"Superseded", design:"Study design", protocol:"Protocol / SOP", data:"Data management", analysis:"Analysis plan", quality:"Quality / reproducibility", other:"Other", note:"This is a temporary browser-session record, not an electronic quality-management system, controlled document repository, approval workflow or immutable audit trail. Do not enter patient identifiers or confidential information. Formal approvals and controlled records must remain in your institution's authorized systems." },
 fa: { title:"ثبت گردش‌کار و تصمیم‌های پژوهشی", eyebrow:"حاکمیت پژوهش و قابلیت رهگیری", intro:"تصمیم‌های مهم پژوهشی را همراه با تاریخ، دلیل، اثر و اقدامات پیگیری در یک سابقه منظم ثبت کنید.", add:"ثبت تصمیم", empty:"هنوز تصمیمی ثبت نشده است.", date:"تاریخ تصمیم", type:"حوزه تصمیم", status:"وضعیت تصمیم", titleField:"تصمیم / تغییر", rationale:"دلیل و شواهد مورد بررسی", impact:"اثر مورد انتظار / بخش‌های متأثر", owner:"مسئول تصمیم / بازبین", follow:"اقدام پیگیری", remove:"حذف", review:"مرور سوابق", copy:"کپی گزارش تصمیم‌ها", exportJson:"دریافت فایل JSON", reset:"پاک‌کردن سوابق", count:"تصمیم ثبت‌شده", proposed:"پیشنهادی", approved:"تأییدشده", rejected:"ردشده", superseded:"جایگزین‌شده", design:"طراحی مطالعه", protocol:"پروتکل / دستورالعمل", data:"مدیریت داده", analysis:"طرح تحلیل", quality:"کیفیت / بازتولیدپذیری", other:"سایر", note:"این ابزار یک سابقه موقت در نشست مرورگر است و سامانه مدیریت کیفیت الکترونیکی، مخزن اسناد کنترل‌شده، گردش‌کار رسمی تأیید یا ردپای ممیزی تغییرناپذیر نیست. شناسه بیمار یا اطلاعات محرمانه وارد نکنید. تأییدهای رسمی و سوابق کنترل‌شده باید در سامانه‌های مجاز سازمان نگهداری شوند." }
};
const types: DecisionType[] = ["design","protocol","data","analysis","quality","other"];
const statuses: DecisionStatus[] = ["proposed","approved","rejected","superseded"];
export function ResearchDecisionLog({ language = "en", onSummaryChange }: { language?: Lang; onSummaryChange?: (value: string | null) => void }) {
 const fa = language === "fa"; const t = copy[language];
 const [entries,setEntries] = useState<Entry[]>([]);
 const [nextId,setNextId] = useState(1);
 const [showReview,setShowReview] = useState(false);
 useEffect(() => {
  const summary = entries.length ? entries.map((entry) => [entry.date, entry.type, entry.status, entry.title, entry.rationale, entry.impact, entry.owner, entry.followUp].join(" | ")).join("\\n") : null;
  onSummaryChange?.(summary);
 }, [entries, onSummaryChange]);
 const update = (id:number, patch:Partial<Entry>) => setEntries(old=>old.map(x=>x.id===id?{...x,...patch}:x));
 const report = [`# ${t.title}`,...entries.map((x,i)=>[
  `\n## ${i+1}. ${x.title || "—"}`,
  `- ${t.date}: ${x.date || "—"}`,
  `- ${t.type}: ${t[x.type]}`,
  `- ${t.status}: ${t[x.status]}`,
  `- ${t.rationale}: ${x.rationale || "—"}`,
  `- ${t.impact}: ${x.impact || "—"}`,
  `- ${t.owner}: ${x.owner || "—"}`,
  `- ${t.follow}: ${x.followUp || "—"}`
 ].join("\n"))].join("\n");
 const doCopy = async()=>{try{await navigator.clipboard.writeText(report)}catch{/* Clipboard may be unavailable. */}};
 const exportJson = () => {
  const payload = {
   schemaVersion: 1,
   documentType: "research-decision-log",
   exportedAt: new Date().toISOString(),
   language,
   decisions: entries.map(({ id, ...entry }) => ({ ...entry })),
   limitations: [
    "Entries are user-provided and have not been independently verified.",
    "This browser-session tool is not an immutable audit trail or formal approval system.",
    "Do not include patient identifiers or confidential information."
   ]
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "research-decision-log.json";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
 };
 return <section dir={fa?"rtl":"ltr"} lang={language} aria-labelledby="research-decision-log-title" className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm md:p-8">
  <p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-700">{t.eyebrow}</p>
  <h2 id="research-decision-log-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{t.title}</h2>
  <p className="mt-3 text-sm leading-8 text-slate-600">{t.intro}</p>
  <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-bold text-slate-700">{t.count}: {entries.length}</p><button type="button" onClick={()=>{setEntries(old=>[...old,{id:nextId,date:new Date().toISOString().slice(0,10),type:"design",status:"proposed",title:"",rationale:"",impact:"",owner:"",followUp:""}]);setNextId(x=>x+1);setShowReview(false)}} className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white">{t.add}</button></div>
  {entries.length===0?<p className="mt-4 rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">{t.empty}</p>:<div className="mt-4 space-y-4">{entries.map((entry,index)=><article key={entry.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
   <div className="mb-3 flex items-center justify-between gap-3"><h3 className="font-bold text-[#102b3b]">{fa?"تصمیم":"Decision"} {index+1}</h3><button type="button" onClick={()=>setEntries(old=>old.filter(x=>x.id!==entry.id))} className="text-xs font-semibold text-rose-700">{t.remove}</button></div>
   <div className="grid gap-3 md:grid-cols-2">
    <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{t.date}</span><input type="date" value={entry.date} onChange={e=>update(entry.id,{date:e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"/></label>
    <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{t.type}</span><select value={entry.type} onChange={e=>update(entry.id,{type:e.target.value as DecisionType})} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">{types.map(v=><option key={v} value={v}>{t[v]}</option>)}</select></label>
    <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{t.status}</span><select value={entry.status} onChange={e=>update(entry.id,{status:e.target.value as DecisionStatus})} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">{statuses.map(v=><option key={v} value={v}>{t[v]}</option>)}</select></label>
    <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{t.owner}</span><input value={entry.owner} onChange={e=>update(entry.id,{owner:e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"/></label>
    <label className="block md:col-span-2"><span className="mb-1 block text-xs font-bold text-slate-700">{t.titleField}</span><input value={entry.title} onChange={e=>update(entry.id,{title:e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"/></label>
    <label className="block md:col-span-2"><span className="mb-1 block text-xs font-bold text-slate-700">{t.rationale}</span><textarea rows={2} value={entry.rationale} onChange={e=>update(entry.id,{rationale:e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm leading-7"/></label>
    <label className="block md:col-span-2"><span className="mb-1 block text-xs font-bold text-slate-700">{t.impact}</span><textarea rows={2} value={entry.impact} onChange={e=>update(entry.id,{impact:e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm leading-7"/></label>
    <label className="block md:col-span-2"><span className="mb-1 block text-xs font-bold text-slate-700">{t.follow}</span><textarea rows={2} value={entry.followUp} onChange={e=>update(entry.id,{followUp:e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm leading-7"/></label>
   </div>
  </article>)}</div>}
  <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={()=>setShowReview(true)} className="rounded-xl border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-900">{t.review}</button><button type="button" onClick={doCopy} className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white">{t.copy}</button><button type="button" onClick={exportJson} className="rounded-xl border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-900">{t.exportJson}</button><button type="button" onClick={()=>{setEntries([]);setNextId(1);setShowReview(false)}} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">{t.reset}</button></div>
  {showReview&&<div aria-live="polite" className="mt-4 rounded-xl border border-slate-200 p-4 text-sm leading-7 text-slate-700"><strong>{t.review}</strong><p>{fa?`تعداد کل: ${entries.length}؛ تأییدشده: ${entries.filter(x=>x.status==="approved").length}؛ پیشنهادی: ${entries.filter(x=>x.status==="proposed").length}.`:`Total: ${entries.length}; approved: ${entries.filter(x=>x.status==="approved").length}; proposed: ${entries.filter(x=>x.status==="proposed").length}.`}</p>{entries.some(x=>!x.title.trim()||!x.rationale.trim())&&<p className="text-amber-800">{fa?"برخی تصمیم‌ها عنوان یا دلیل کافی ندارند.":"Some entries are missing a decision title or rationale."}</p>}</div>}
  <p className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-7 text-amber-950">{t.note}</p>
 </section>;
}

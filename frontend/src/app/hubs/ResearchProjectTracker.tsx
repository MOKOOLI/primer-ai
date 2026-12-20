"use client";

import { useEffect, useMemo, useState } from "react";

type Language = "en" | "fa";
type Status = "planned" | "active" | "blocked" | "done";
type Task = { id: number; title: string; phase: string; owner: string; due: string; status: Status; note: string };
const phases = {
  en: ["Question & objectives", "Study design", "Protocol & preparation", "Execution & data capture", "Analysis & interpretation", "Reporting & dissemination"],
  fa: ["پرسش و اهداف", "طراحی مطالعه", "پروتکل و آماده‌سازی", "اجرا و ثبت داده", "تحلیل و تفسیر", "گزارش‌دهی و انتشار"],
};
const statusLabels: Record<Language, Record<Status, string>> = {
  en: { planned: "Planned", active: "In progress", blocked: "Blocked", done: "Done" },
  fa: { planned: "برنامه‌ریزی‌شده", active: "در حال انجام", blocked: "مسدود", done: "انجام‌شده" },
};
const initialTask = (id: number, language: Language): Task => ({ id, title: "", phase: phases[language][0], owner: "", due: "", status: "planned", note: "" });
export function ResearchProjectTracker({ language = "en", onSummaryChange }: { language?: Language; onSummaryChange?: (value: string | null) => void }) {
  const fa = language === "fa";
  const [project, setProject] = useState("");
  const [objective, setObjective] = useState("");
  const [lead, setLead] = useState("");
  const [start, setStart] = useState("");
  const [target, setTarget] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [nextId, setNextId] = useState(1);
  const [reviewed, setReviewed] = useState(false);
  const done = useMemo(() => tasks.filter((task) => task.status === "done").length, [tasks]);
  const blocked = tasks.filter((task) => task.status === "blocked");
  const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  useEffect(() => {
    const summary = project || objective || tasks.length ? JSON.stringify({ project: project || null, objective: objective || null, lead: lead || null, start: start || null, target: target || null, taskCounts: { total: tasks.length, done, blocked: blocked.length }, tasks: tasks.map(({ id, ...task }) => task) }) : null;
    onSummaryChange?.(summary);
  }, [project, objective, lead, start, target, tasks, done, blocked.length, onSummaryChange]);
  const title = fa ? "رهگیر پروژه و آزمایش پژوهشی" : "Research Project & Experiment Tracker";
  const update = (id: number, patch: Partial<Task>) => { setTasks((current) => current.map((task) => task.id === id ? { ...task, ...patch } : task)); setReviewed(false); };
  const report = [
    `# ${project || (fa ? "پروژه پژوهشی" : "Research project")}`,
    `\n${fa ? "هدف" : "Objective"}: ${objective || "—"}`,
    `${fa ? "مسئول" : "Lead"}: ${lead || "—"} | ${fa ? "شروع" : "Start"}: ${start || "—"} | ${fa ? "هدف پایان" : "Target"}: ${target || "—"}`,
    `\n${fa ? "پیشرفت" : "Progress"}: ${done}/${tasks.length} (${percent}%)`,
    ...tasks.map((task, index) => `\n## ${index + 1}. ${task.title || (fa ? "وظیفه بدون عنوان" : "Untitled task")}\n- ${fa ? "مرحله" : "Phase"}: ${task.phase}\n- ${fa ? "وضعیت" : "Status"}: ${statusLabels[language][task.status]}\n- ${fa ? "مسئول" : "Owner"}: ${task.owner || "—"}\n- ${fa ? "موعد" : "Due"}: ${task.due || "—"}\n- ${fa ? "یادداشت" : "Note"}: ${task.note || "—"}`),
  ].join("\n");
  const copy = async () => { try { await navigator.clipboard.writeText(report); } catch { /* Clipboard may be unavailable. */ } };
  return (
    <section dir={fa ? "rtl" : "ltr"} lang={fa ? "fa" : "en"} className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm md:p-8" aria-labelledby="research-project-tracker-title">
      <p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-700">{fa ? "مدیریت گردش‌کار پژوهش" : "RESEARCH WORKFLOW MANAGEMENT"}</p>
      <h2 id="research-project-tracker-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{title}</h2>
      <p className="mt-3 text-sm leading-8 text-slate-600">{fa ? "اطلاعات پایه پروژه و وظایف را ثبت کنید، وضعیت مراحل را پیگیری کنید و گزارش متنی بگیرید. اطلاعات فقط در وضعیت فعلی همین نشست مرورگر نگهداری می‌شوند." : "Capture project basics and tasks, track stage status and copy a text report. Information remains only in the current browser session state."}</p>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "نام پروژه" : "Project name"}</span><input value={project} onChange={(event) => setProject(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" /></label>
        <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "مسئول پروژه" : "Project lead"}</span><input value={lead} onChange={(event) => setLead(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" /></label>
        <label className="block md:col-span-2"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "هدف اصلی پروژه" : "Primary objective"}</span><textarea rows={2} value={objective} onChange={(event) => setObjective(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm leading-7" /></label>
        <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "تاریخ شروع" : "Start date"}</span><input type="date" value={start} onChange={(event) => setStart(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" /></label>
        <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "تاریخ هدف پایان" : "Target completion"}</span><input type="date" value={target} onChange={(event) => setTarget(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" /></label>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-extrabold text-[#102b3b]">{fa ? "وظایف و مراحل" : "Tasks & stages"}</h3>
        <button type="button" onClick={() => { setTasks((current) => [...current, initialTask(nextId, language)]); setNextId((value) => value + 1); setReviewed(false); }} className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900">{fa ? "+ افزودن وظیفه" : "+ Add task"}</button>
      </div>
      {tasks.length === 0 ? <p className="mt-3 rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">{fa ? "هنوز وظیفه‌ای ثبت نشده است. برای شروع یک وظیفه اضافه کنید." : "No tasks yet. Add a task to start tracking the project."}</p> :
        <div className="mt-4 space-y-3">{tasks.map((task, index) => <article key={task.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 flex items-center justify-between gap-3"><h4 className="font-bold text-[#102b3b]">{fa ? "وظیفه" : "Task"} {index + 1}</h4><button type="button" onClick={() => { setTasks((current) => current.filter((entry) => entry.id !== task.id)); setReviewed(false); }} className="text-xs font-semibold text-rose-700">{fa ? "حذف" : "Remove"}</button></div>
          <label className="mb-3 block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "عنوان وظیفه" : "Task title"}</span><input value={task.title} onChange={(event) => update(task.id, { title: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" /></label>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "مرحله" : "Phase"}</span><select value={task.phase} onChange={(event) => update(task.id, { phase: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">{phases[language].map((phase) => <option key={phase} value={phase}>{phase}</option>)}</select></label>
            <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "وضعیت" : "Status"}</span><select value={task.status} onChange={(event) => update(task.id, { status: event.target.value as Status })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">{(["planned", "active", "blocked", "done"] as Status[]).map((status) => <option key={status} value={status}>{statusLabels[language][status]}</option>)}</select></label>
            <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "مسئول" : "Owner"}</span><input value={task.owner} onChange={(event) => update(task.id, { owner: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" /></label>
            <label className="block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "موعد انجام" : "Due date"}</span><input type="date" value={task.due} onChange={(event) => update(task.id, { due: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" /></label>
          </div>
          <label className="mt-3 block"><span className="mb-1 block text-xs font-bold text-slate-700">{fa ? "یادداشت / مانع" : "Note / blocker"}</span><textarea rows={2} value={task.note} onChange={(event) => update(task.id, { note: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm leading-6" /></label>
        </article>)}</div>}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-extrabold text-[#102b3b]">{fa ? "نمای کلی پیشرفت" : "Progress overview"}</h3><p className="text-sm font-bold tabular-nums text-emerald-800">{percent}%</p></div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-700 transition-all" style={{ width: `${percent}%` }} /></div>
        <p className="mt-2 text-xs text-slate-600">{fa ? `${done} وظیفه از ${tasks.length} وظیفه انجام شده است.` : `${done} of ${tasks.length} tasks completed.`}</p>
        {blocked.length > 0 && <p className="mt-3 text-sm font-semibold text-rose-800">{fa ? `وظایف مسدود: ${blocked.length}` : `Blocked tasks: ${blocked.length}`}</p>}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => setReviewed(true)} className="rounded-xl border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-900">{fa ? "نمایش خلاصه پروژه" : "Review project summary"}</button>
        <button type="button" onClick={copy} className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-900">{fa ? "کپی گزارش متنی" : "Copy text report"}</button>
        <button type="button" onClick={() => { setProject(""); setObjective(""); setLead(""); setStart(""); setTarget(""); setTasks([]); setNextId(1); setReviewed(false); }} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">{fa ? "شروع مجدد" : "Reset project"}</button>
      </div>
      {reviewed && <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-7 text-slate-700" aria-live="polite">
        <p className="font-bold text-[#102b3b]">{fa ? "خلاصه وضعیت" : "Status summary"}</p>
        <p>{fa ? `تعداد وظایف: ${tasks.length}؛ انجام‌شده: ${done}؛ مسدود: ${blocked.length}.` : `Tasks: ${tasks.length}; completed: ${done}; blocked: ${blocked.length}.`}</p>
        {tasks.some((task) => !task.title.trim()) && <p className="mt-2 text-amber-800">{fa ? "برخی وظایف عنوان ندارند." : "Some tasks have no title."}</p>}
      </div>}
      <p className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-7 text-amber-950">{fa ? "این ابزار یک رهگیر محلی و موقت است؛ داده‌ها پس از پایان نشست یا بارگذاری مجدد ممکن است از بین بروند و با اعضای تیم همگام نمی‌شوند. برای اطلاعات محرمانه، داده بیمار یا اسناد کنترل‌شده استفاده نکنید. این ابزار جایگزین سامانه رسمی مدیریت پروژه، کنترل اسناد یا نظام کیفیت نیست." : "This is a temporary local tracker; data may be lost when the session ends or the page reloads and is not synchronized with team members. Do not use it for confidential information, patient data or controlled records. It is not a replacement for an official project-management, document-control or quality system."}</p>
    </section>
  );
}

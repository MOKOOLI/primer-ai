"use client";

import { useEffect, useMemo, useState } from "react";

type Language = "en" | "fa";
type Item = { id: string; group: string; label: string; note: string };

const items: Record<Language, Item[]> = {
  en: [
    { id: "scope", group: "Ethics review", label: "Confirm whether the project requires ethics committee review or an institutional determination.", note: "Record the committee or office consulted and its written response." },
    { id: "protocol", group: "Ethics review", label: "Prepare the current protocol, rationale, objectives, methods and recruitment or sampling plan.", note: "Use the institution's current submission templates." },
    { id: "consent", group: "Consent & participants", label: "Determine whether informed consent, assent or an approved waiver is applicable.", note: "This planner is not a consent form or waiver." },
    { id: "materials", group: "Human materials", label: "Document the source, lawful collection, coding, transfer and permitted use of human samples or data.", note: "Check secondary-use conditions and material/data transfer agreements." },
    { id: "animal", group: "Animal research", label: "If animals are involved, confirm animal-care committee review and approved procedures.", note: "Include welfare, humane endpoints, housing and trained personnel." },
    { id: "biosafety", group: "Biosafety & training", label: "Identify biological, chemical and physical hazards and required containment measures.", note: "Obtain institutional biosafety review where applicable." },
    { id: "training", group: "Biosafety & training", label: "Verify role-specific training, competency and authorization records for personnel.", note: "Include handling, transport, waste and incident-response training." },
    { id: "privacy", group: "Data governance", label: "Define data minimization, coding or de-identification, access roles, retention and secure disposal.", note: "Confirm applicable privacy rules with the institution." },
    { id: "sharing", group: "Data governance", label: "Document data sharing, publication, cross-border transfer and access restrictions.", note: "Record consent limitations, licenses and contractual obligations." },
    { id: "permits", group: "Institutional permissions", label: "List site, laboratory, facility, import/export or other institutional permissions that may apply.", note: "Verify requirements with responsible institutional offices." },
    { id: "funding", group: "Institutional permissions", label: "Check sponsor conditions, conflicts of interest, funding acknowledgements and agreements.", note: "Keep signed approvals and agreement versions together." },
    { id: "release", group: "Before project start", label: "Confirm all required approvals are written, current and cover the actual study version.", note: "Do not begin regulated activities while required approvals are pending." }
  ],
  fa: [
    { id: "scope", group: "بازبینی اخلاق", label: "مشخص کنید آیا پروژه به بررسی کمیته اخلاق یا تعیین تکلیف رسمی سازمان نیاز دارد.", note: "نام کمیته یا واحد مسئول و پاسخ مکتوب آن را ثبت کنید." },
    { id: "protocol", group: "بازبینی اخلاق", label: "پروتکل جاری، توجیه پژوهش، اهداف، روش‌ها و برنامه جذب یا نمونه‌گیری را آماده کنید.", note: "از الگوهای رسمی و به‌روز مؤسسه استفاده کنید." },
    { id: "consent", group: "رضایت و مشارکت‌کنندگان", label: "مشخص کنید رضایت آگاهانه، موافقت فرد نابالغ یا معافیت تأییدشده کدام‌یک کاربرد دارد.", note: "این ابزار فرم رضایت یا مجوز معافیت نیست." },
    { id: "materials", group: "نمونه‌های انسانی", label: "منشأ، جمع‌آوری مجاز، کدگذاری، انتقال و محدوده استفاده از نمونه‌ها یا داده‌های انسانی را مستند کنید.", note: "شرایط استفاده ثانویه و توافق‌نامه انتقال نمونه یا داده را بررسی کنید." },
    { id: "animal", group: "مطالعات حیوانی", label: "در صورت استفاده از حیوان، بررسی کمیته مراقبت و استفاده از حیوانات و روش‌های مصوب را تأیید کنید.", note: "رفاه حیوان، نقاط پایان انسانی، شرایط نگهداری و کارکنان آموزش‌دیده را لحاظ کنید." },
    { id: "biosafety", group: "ایمنی زیستی و آموزش", label: "خطرات زیستی، شیمیایی و فیزیکی و اقدامات مهار و کنترل موردنیاز را شناسایی کنید.", note: "در صورت لزوم بررسی کمیته ایمنی زیستی مؤسسه را دریافت کنید." },
    { id: "training", group: "ایمنی زیستی و آموزش", label: "سوابق آموزش متناسب با نقش، احراز صلاحیت و مجوز فعالیت کارکنان را بررسی کنید.", note: "کار با نمونه، حمل‌ونقل، پسماند و واکنش به رخداد را پوشش دهید." },
    { id: "privacy", group: "حکمرانی داده", label: "حداقل‌سازی داده، کدگذاری یا حذف شناسه، سطح دسترسی، نگهداری و امحای امن را تعریف کنید.", note: "الزامات محرمانگی و حریم خصوصی را با واحد مسئول مؤسسه تطبیق دهید." },
    { id: "sharing", group: "حکمرانی داده", label: "اشتراک داده، انتشار، انتقال برون‌مرزی و محدودیت‌های دسترسی را مستند کنید.", note: "محدودیت‌های رضایت، مجوزها و تعهدات قراردادی را ثبت کنید." },
    { id: "permits", group: "مجوزهای سازمانی", label: "مجوزهای محل اجرا، آزمایشگاه، تأسیسات، واردات و صادرات یا سایر مجوزهای سازمانی را فهرست کنید.", note: "الزامات را از واحد رسمی مسئول استعلام کنید." },
    { id: "funding", group: "مجوزهای سازمانی", label: "شرایط حامی مالی، تعارض منافع، اعلام حمایت مالی و توافق‌نامه‌ها را بررسی کنید.", note: "نسخه امضاشده مجوزها و توافق‌نامه‌ها را نگهداری کنید." },
    { id: "release", group: "پیش از شروع پروژه", label: "اطمینان یابید همه تأییدیه‌های لازم مکتوب، معتبر و منطبق با نسخه واقعی مطالعه هستند.", note: "تا زمان دریافت مجوزهای لازم، فعالیت‌های مشمول مجوز را آغاز نکنید." }
  ]
};

export function ResearchEthicsPlanner({ language = "en", onSummaryChange }: { language?: Language; onSummaryChange?: (value: string | null) => void }) {
  const fa = language === "fa";
  const data = items[language];
  const [project, setProject] = useState("");
  const [owner, setOwner] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [restored, setRestored] = useState(false);
  const storageKey = "bioaiflow:research-ethics-planner:v1:" + language;

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          const value = parsed as { project?: unknown; owner?: unknown; dueDate?: unknown; checked?: unknown; notes?: unknown };
          if (typeof value.project === "string") setProject(value.project);
          if (typeof value.owner === "string") setOwner(value.owner);
          if (typeof value.dueDate === "string") setDueDate(value.dueDate);
          if (Array.isArray(value.checked)) setChecked(value.checked.filter((id): id is string => typeof id === "string" && data.some((item) => item.id === id)));
          if (value.notes && typeof value.notes === "object" && !Array.isArray(value.notes)) {
            const validNotes: Record<string, string> = {};
            for (const [id, note] of Object.entries(value.notes)) {
              if (data.some((item) => item.id === id) && typeof note === "string") validNotes[id] = note;
            }
            setNotes(validNotes);
          }
        }
      }
    } catch {
      // Ignore unavailable or malformed browser storage and keep the planner usable.
    } finally {
      setRestored(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!restored) return;
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify({ project, owner, dueDate, checked, notes }));
    } catch {
      // Storage may be disabled or full; the in-memory planner remains available.
    }
  }, [storageKey, restored, project, owner, dueDate, checked, notes]);

  const groups = useMemo(() => [...new Set(data.map((item) => item.group))], [data]);
  const percent = Math.round((checked.length / data.length) * 100);
  useEffect(() => {
    const summary = checked.length || project || owner || dueDate ? JSON.stringify({ project: project || null, owner: owner || null, reviewTargetDate: dueDate || null, markedCompleteCount: checked.length, totalChecklistItems: data.length, checklist: data.map((item) => ({ id: item.id, group: item.group, label: item.label, markedComplete: checked.includes(item.id), note: notes[item.id] || null })) }) : null;
    onSummaryChange?.(summary);
  }, [checked, project, owner, dueDate, data, notes, onSummaryChange]);
  const toggle = (id: string) => setChecked((current) => current.includes(id) ? current.filter((x) => x !== id) : [...current, id]);

  return (
    <section dir={fa ? "rtl" : "ltr"} lang={language} aria-labelledby="ethics-planner-title" className="space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="max-w-3xl">
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-violet-700">{fa ? "ابزار برنامه‌ریزی و آمادگی" : "READINESS PLANNING TOOL"}</p>
          <h2 id="ethics-planner-title" className="mt-2 text-2xl font-black text-[#102b3b]">{fa ? "برنامه‌ریز اخلاق پژوهش و حکمرانی" : "Research Ethics & Governance Readiness Planner"}</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">{fa ? "موارد موردنیاز برای بررسی اخلاق، رضایت، ایمنی زیستی، محرمانگی داده و مجوزهای سازمانی را پیش از شروع پروژه سازمان‌دهی کنید." : "Organize checks for ethics review, consent, biosafety, data privacy and institutional permissions before a project begins."}</p>
        </div>
        <div className="min-w-36 rounded-2xl bg-violet-50 p-4 text-center">
          <strong className="block text-3xl font-black text-violet-900 tabular-nums">{percent}%</strong>
          <span className="mt-1 block text-xs font-semibold text-violet-800">{fa ? "موارد علامت‌گذاری‌شده" : "Items marked complete"}</span>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-violet-100"><div className="h-full rounded-full bg-violet-700 transition-all" style={{ width: percent + "%" }} /></div>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="block text-xs font-bold text-slate-700">{fa ? "نام پروژه" : "Project name"}<input value={project} onChange={(e) => setProject(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-violet-500" placeholder={fa ? "عنوان پروژه" : "Project title"} /></label>
        <label className="block text-xs font-bold text-slate-700">{fa ? "مسئول پیگیری" : "Readiness owner"}<input value={owner} onChange={(e) => setOwner(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-violet-500" placeholder={fa ? "نام یا نقش مسئول" : "Name or role"} /></label>
        <label className="block text-xs font-bold text-slate-700">{fa ? "موعد بازبینی" : "Review target date"}<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-violet-500" /></label>
      </div>
      <div className="space-y-5">
        {groups.map((group) => <div key={group} className="overflow-hidden rounded-2xl border border-slate-200">
          <h3 className="bg-slate-50 px-4 py-3 text-sm font-extrabold text-[#102b3b]">{group}</h3>
          <div className="divide-y divide-slate-100">
            {data.filter((item) => item.group === group).map((item) => <div key={item.id} className="p-4">
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={checked.includes(item.id)} onChange={() => toggle(item.id)} className="mt-1 h-4 w-4 shrink-0 accent-violet-700" />
                <span className="min-w-0"><span className={"block text-sm font-semibold leading-6 " + (checked.includes(item.id) ? "text-slate-400 line-through" : "text-slate-800")}>{item.label}</span><span className="mt-1 block text-xs leading-6 text-slate-500">{item.note}</span></span>
              </label>
              <input value={notes[item.id] || ""} onChange={(e) => setNotes((current) => ({ ...current, [item.id]: e.target.value }))} className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-violet-400" placeholder={fa ? "یادداشت، شماره پیگیری یا مرجع (اختیاری)" : "Note, reference or tracking ID (optional)"} />
            </div>)}
          </div>
        </div>)}
      </div>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-7 text-amber-950">
        <strong>{fa ? "محدودیت مهم: " : "Important limitation: "}</strong>
        {fa ? "این ابزار فقط چک‌لیست برنامه‌ریزی است؛ تأییدیه اخلاق، نظر حقوقی، مجوز ایمنی زیستی یا تعیین انطباق مقرراتی صادر نمی‌کند. الزامات به کشور، مؤسسه، نوع نمونه و طراحی مطالعه وابسته‌اند و باید از مراجع رسمی مسئول تأیید شوند." : "This is a planning checklist only. It does not issue ethics approval, legal advice, biosafety authorization or a regulatory compliance determination. Requirements depend on jurisdiction, institution, sample type and study design and must be confirmed with responsible authorities."}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">{fa ? (checked.length + " مورد از " + data.length + " مورد علامت‌گذاری شده است.") : (checked.length + " of " + data.length + " items marked.")}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => { setChecked([]); setNotes({}); setProject(""); setOwner(""); setDueDate(""); try { window.sessionStorage.removeItem(storageKey); } catch { /* Ignore unavailable storage. */ } }} className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">{fa ? "پاک‌سازی وضعیت" : "Reset checklist"}</button>
          <button type="button" onClick={() => window.print()} className="rounded-xl bg-violet-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-violet-900">{fa ? "چاپ / ذخیره PDF" : "Print / Save PDF"}</button>
        </div>
      </div>
      <p className="text-[11px] leading-6 text-slate-400">{fa ? "اطلاعات این ابزار در فضای موقت همین نشست مرورگر ذخیره می‌شود و به حساب کاربری یا پایگاه داده متصل نیست؛ با پایان نشست ممکن است پاک شود. پیش از بستن صفحه، خروجی چاپی تهیه کنید." : "This tool saves its working state in temporary browser session storage and is not connected to an account or database. It may be cleared when the browser session ends. Print a copy before closing the page."}</p>
    </section>
  );
}

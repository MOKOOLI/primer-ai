"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useState } from "react";
import { addToQueue, clearQueue, readQueue, removeFromQueue, type QueueItem } from "./dossierBridge";
import PharmaPartnerAdminPanel from "./PharmaPartnerAdminPanel";

type Props = { call: (path: string, init?: RequestInit) => Promise<any>; lang?: string; orgId?: string };

const card = "rounded-xl border border-slate-600 bg-[#172743] p-4";
const field = "w-full rounded-lg border border-slate-500 bg-[#0c182a] px-3 py-2 text-sm text-white placeholder:text-slate-400";
const btn = "rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed";
const btnP = `${btn} bg-emerald-300 text-slate-950 hover:bg-emerald-200`;
const btnG = `${btn} border border-slate-500 text-slate-100 hover:bg-slate-700`;
const sub = "text-xs text-slate-300";
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" } as Record<string, string>)[c]);
const save = (name: string, text: string, type = "text/plain") => {
  const url = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
};

function Bars({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data || {}); const max = Math.max(1, ...entries.map(([, v]) => v));
  if (!entries.length) return <p className={sub}>—</p>;
  return <div className="space-y-1" dir="ltr">{entries.map(([k, v]) => <div key={k} className="flex items-center gap-2 text-xs"><span className="w-36 shrink-0 truncate text-slate-300" title={k}>{k}</span>
    <div className="h-3 flex-1 rounded bg-slate-700"><div className="h-3 rounded bg-emerald-400" style={{ width: `${(100 * v) / max}%` }} /></div><span className="w-8 text-end tabular-nums">{v}</span></div>)}</div>;
}

export default function PharmaWorkspacePanel({ call, lang, orgId }: Props) {
  const fa = lang === "fa";
  const L = (en: string, f: string) => (fa ? f : en);
  const TABS = [L("Dossiers", "پرونده‌ها"), L("Trial landscape", "چشم‌انداز کارآزمایی‌ها"), L("Challenges", "چالش‌ها"), L("Privacy & ledger", "حریم خصوصی و دفتر خروج داده"), L("Action tracker", "پیگیری اقدامات"), L("Management dashboard", "داشبورد مدیریتی"), L("Portfolio intelligence", "هوشمندی سبد کاندیدها"), L("Cost & resource planner", "برنامه‌ریز هزینه و منابع"), L("Licensing & partnerships", "لایسنسینگ و مشارکت‌ها"), L("Due diligence data room", "اتاق داده ارزیابی موشکافانه"), L("Partner access", "دسترسی شرکا")];
  const [tab, setTab] = useState(0);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const fail = (e: any) => setErr(`${L("Request failed", "درخواست ناموفق بود")}: ${String(e?.message || e)}`);
  const run = async (key: string, fn: () => Promise<void>) => { setBusy(key); setErr(""); setMsg(""); try { await fn(); } catch (e) { fail(e); } finally { setBusy(""); } };
  const api = (path: string, body?: any) => call(`/pharma${path}`, body === undefined ? undefined : { method: "POST", body: JSON.stringify(body) });

  /* ---------------- queue + dossiers ---------------- */
  const [queue, setQueue] = useState<QueueItem[]>([]);
  useEffect(() => { const sync = () => setQueue(readQueue()); sync(); window.addEventListener("primer-dossier-queue", sync); window.addEventListener("storage", sync); return () => { window.removeEventListener("primer-dossier-queue", sync); window.removeEventListener("storage", sync); }; }, []);
  const [list, setList] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [noteText, setNoteText] = useState("");
  const [open, setOpen] = useState<any>(null);
  const [versionNote, setVersionNote] = useState("");
  const [methods, setMethods] = useState<any>(null);
  const [audit, setAudit] = useState<any[] | null>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [reviewer, setReviewer] = useState("");
  const [comments, setComments] = useState<Record<string, string>>({});

  const loadList = useCallback(async () => { if (orgId) setList((await api(`/organizations/${orgId}/dossiers`)).items); }, [orgId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (orgId && (tab === 0 || tab === 4)) { void loadList().catch(fail); void api(`/organizations/${orgId}/members`).then((r) => setMembers(r.items || [])).catch(() => setMembers([])); } }, [orgId, tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const sectionsFromQueue = () => [...queue.map((q) => ({ kind: q.kind, title: q.title, data: q.data, text: q.text, added_at: q.added_at })), ...(noteText.trim() ? [{ kind: "note", title: L("Note", "یادداشت"), text: noteText.trim() }] : [])];
  const fetchDossier = async (id: string) => { setMethods(null); setAudit(null); setOpen(await api(`/organizations/${orgId}/dossiers/${id}`)); };
  const openDossier = (id: string) => run("open", async () => { await fetchDossier(id); });
  const createDossier = () => run("create", async () => {
    const r = await api(`/organizations/${orgId}/dossiers`, { title, sections: sectionsFromQueue() });
    const detail = await api(`/organizations/${orgId}/dossiers/${r.id}`); clearQueue(); setTitle(""); setNoteText(""); setOpen(detail); await loadList().catch(() => undefined); setMsg(L("Dossier created (version 1).", "پرونده ساخته شد (نسخهٔ ۱)."));
  });
  const addVersion = () => run("ver", async () => {
    await api(`/organizations/${orgId}/dossiers/${open.id}/versions`, { sections: [...(open.latest?.content?.sections || []), ...sectionsFromQueue()], note: versionNote });
    const detail = await api(`/organizations/${orgId}/dossiers/${open.id}`); clearQueue(); setNoteText(""); setVersionNote(""); setOpen(detail); await loadList().catch(() => undefined); setMsg(L("New version saved.", "نسخهٔ جدید ذخیره شد."));
  });
  const loadMethods = () => run("methods", async () => setMethods(await api(`/organizations/${orgId}/dossiers/${open.id}/methods`)));
  const loadAudit = () => run("audit", async () => setAudit((await api(`/organizations/${orgId}/dossiers/${open.id}/audit`)).items));
  const requestReview = () => run("rev", async () => {
    await api(`/organizations/${orgId}/dossiers/${open.id}/reviews`, { version: open.latest_version, reviewer_user_id: parseInt(reviewer, 10) });
    await openDossier(open.id); setMsg(L("Review requested for the latest version.", "درخواست بازبینی برای آخرین نسخه ثبت شد."));
  });
  const decide = (rid: string, status: string) => run("dec", async () => { await api(`/organizations/${orgId}/reviews/${rid}/decision`, { status, comment: comments[rid] || "" }); await openDossier(open.id); });
  const markdown = () => {
    const c = open.latest; const out = [`# ${open.title}`, "", `Version ${c.version} · SHA-256 ${c.sha256}`, `Integrity check: ${c.integrity_ok ? "OK" : "MISMATCH"}`, ""];
    for (const s of c.content.sections || []) {
      out.push(`## ${s.title} (${s.kind})`, "");
      if (s.text) out.push(s.text, "");
      if (s.data && Object.keys(s.data).length) out.push("```json", JSON.stringify(s.data, null, 2).slice(0, 20000), "```", "");
    }
    return out.join("\n");
  };
  const printDossier = () => {
    const w = window.open("", "_blank"); if (!w) { setErr(L("The browser blocked the print window.", "مرورگر پنجرهٔ چاپ را مسدود کرد.")); return; }
    w.document.write(`<html><head><title>${esc(open.title)}</title><style>body{font:14px/1.5 system-ui,sans-serif;max-width:800px;margin:24px auto;padding:0 16px}pre{white-space:pre-wrap;background:#f3f4f6;padding:8px;font-size:11px}h2{margin-top:24px}</style></head><body><pre>${esc(markdown())}</pre></body></html>`);
    w.document.close(); w.focus(); w.print();
  };
  const statusColor = (s: string) => (s === "approved" ? "text-emerald-300" : s === "changes_requested" ? "text-amber-200" : "text-slate-300");

  /* ---------------- R&D action tracker ---------------- */
  const [actions, setActions] = useState<any[]>([]);
  const [actionTitle, setActionTitle] = useState("");
  const [actionDescription, setActionDescription] = useState("");
  const [actionAssignee, setActionAssignee] = useState("");
  const [actionDue, setActionDue] = useState("");
  const [actionPriority, setActionPriority] = useState("normal");
  const [actionDossier, setActionDossier] = useState("");
  const loadActions = async () => { if (orgId) setActions((await api(`/organizations/${orgId}/actions`)).items || []); };
  useEffect(() => { if (orgId && tab === 4) void loadActions().catch(fail); }, [orgId, tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const createAction = () => run("action-create", async () => {
    await api(`/organizations/${orgId}/actions`, {
      title: actionTitle, description: actionDescription, assignee_user_id: Number(actionAssignee),
      priority: actionPriority, due_date: actionDue || null, dossier_id: actionDossier || null,
    });
    setActionTitle(""); setActionDescription(""); setActionDue(""); setActionDossier("");
    await loadActions(); setMsg(L("Action assigned and recorded in the audit trail.", "اقدام تخصیص یافت و در ردپای ممیزی ثبت شد."));
  });
  const updateAction = (id: string, status: string) => run("action-" + id, async () => {
    await call(`/pharma/organizations/${orgId}/actions/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    await loadActions();
  });
  const actionStatus = (s: string) => s === "completed" ? "text-emerald-300" : s === "blocked" ? "text-rose-300" : s === "in_progress" ? "text-cyan-200" : "text-slate-200";

  /* ---------------- organization R&D dashboard ---------------- */
  const [dashboard, setDashboard] = useState<any>(null);
  const loadDashboard = async () => { if (orgId) setDashboard(await api(`/organizations/${orgId}/dashboard`)); };
  const printManagementReport = () => {
    if (!dashboard) return;
    const rows = (items: any[], cols: string[]) => items.map((item) =>
      `<tr>${cols.map((key) => `<td>${esc(String(item?.[key] ?? "—"))}</td>`).join("")}</tr>`
    ).join("");
    const statusRows = Object.entries(dashboard.actions?.by_status || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(String(v))}</td></tr>`).join("");
    const priorityRows = Object.entries(dashboard.actions?.by_priority || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(String(v))}</td></tr>`).join("");
    const w = window.open("", "_blank");
    if (!w) { setErr(L("The browser blocked the report window.", "مرورگر پنجره گزارش را مسدود کرد.")); return; }
    const title = L("Pharmaceutical R&D — Management Report", "گزارش مدیریتی تحقیق و توسعه دارویی");
    const generated = esc(String(dashboard.generated_at || "—"));
    w.document.write(`<!doctype html><html lang="${fa ? "fa" : "en"}" dir="${fa ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>${esc(title)}</title>
      <style>
      *{box-sizing:border-box}body{font:13px/1.7 system-ui,-apple-system,Segoe UI,sans-serif;color:#142033;margin:28px auto;max-width:980px;padding:0 24px}
      h1{font-size:23px;margin:0 0 4px;color:#0f766e}h2{font-size:16px;margin:24px 0 8px;border-bottom:1px solid #cbd5e1;padding-bottom:5px}
      .muted{color:#64748b;font-size:11px}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0}
      .metric{border:1px solid #cbd5e1;border-radius:8px;padding:12px}.metric b{display:block;font-size:24px;color:#0f766e}
      table{width:100%;border-collapse:collapse;margin:8px 0 16px}th,td{border:1px solid #cbd5e1;padding:7px;text-align:start;font-size:11px}th{background:#f1f5f9}
      .notice{background:#f8fafc;border-inline-start:4px solid #0d9488;padding:12px;margin:16px 0;font-size:11px}
      @media print{body{margin:0 auto;padding:10mm}.no-print{display:none}.metrics{break-inside:avoid}h2{break-after:avoid}tr{break-inside:avoid}}
      </style></head><body>
      <h1>${esc(title)}</h1><div class="muted">${L("Organization-scoped operational snapshot", "نمای لحظه‌ای عملیات در محدوده سازمان")} · ${L("Generated (UTC)", "زمان تولید (UTC)")}: ${generated}</div>
      <div class="metrics">
        <div class="metric">${L("Dossiers", "پرونده‌ها")}<b>${Number(dashboard.dossiers?.total || 0)}</b></div>
        <div class="metric">${L("Action items", "اقدامات")}<b>${Number(dashboard.actions?.total || 0)}</b></div>
        <div class="metric">${L("Overdue actions", "اقدامات معوق")}<b>${Number(dashboard.actions?.overdue || 0)}</b></div>
        <div class="metric">${L("Pending reviews", "بازبینی‌های در انتظار")}<b>${Number(dashboard.reviews?.pending || 0)}</b></div>
      </div>
      <h2>${L("Action status", "وضعیت اقدامات")}</h2><table><thead><tr><th>${L("Status", "وضعیت")}</th><th>${L("Count", "تعداد")}</th></tr></thead><tbody>${statusRows}</tbody></table>
      <h2>${L("Action priority", "اولویت اقدامات")}</h2><table><thead><tr><th>${L("Priority", "اولویت")}</th><th>${L("Count", "تعداد")}</th></tr></thead><tbody>${priorityRows}</tbody></table>
      <h2>${L("Review outcomes", "نتایج بازبینی")}</h2><table><thead><tr><th>${L("Outcome", "نتیجه")}</th><th>${L("Count", "تعداد")}</th></tr></thead><tbody>
      <tr><td>${L("Pending", "در انتظار")}</td><td>${Number(dashboard.reviews?.pending || 0)}</td></tr>
      <tr><td>${L("Approved", "تأییدشده")}</td><td>${Number(dashboard.reviews?.approved || 0)}</td></tr>
      <tr><td>${L("Changes requested", "نیازمند اصلاح")}</td><td>${Number(dashboard.reviews?.changes_requested || 0)}</td></tr></tbody></table>
      <h2>${L("Recent dossiers (up to 8 returned)", "پرونده‌های اخیر (حداکثر ۸ مورد بازگردانده‌شده)")}</h2>
      <table><thead><tr><th>${L("Title", "عنوان")}</th><th>${L("Last updated", "آخرین به‌روزرسانی")}</th></tr></thead><tbody>${rows(dashboard.dossiers?.recent || [], ["title","updated_at"]) || `<tr><td colspan="2">—</td></tr>`}</tbody></table>
      <h2>${L("Recent action items (up to 8 returned)", "اقدامات اخیر (حداکثر ۸ مورد بازگردانده‌شده)")}</h2>
      <table><thead><tr><th>${L("Action", "اقدام")}</th><th>${L("Status", "وضعیت")}</th><th>${L("Priority", "اولویت")}</th><th>${L("Due date", "مهلت")}</th></tr></thead><tbody>${rows(dashboard.actions?.recent || [], ["title","status","priority","due_date"]) || `<tr><td colspan="4">—</td></tr>`}</tbody></table>
      <div class="notice">${esc(String(dashboard.interpretation || ""))}<br>${L("This report reflects only records returned by the workspace query (up to 500 dossiers and 1,000 actions/reviews). It is not a scientific risk score, efficacy/safety assessment, regulatory-readiness determination or go/no-go recommendation.", "این گزارش فقط سوابق بازگردانده‌شده توسط فضای کار را منعکس می‌کند (حداکثر ۵۰۰ پرونده و ۱۰۰۰ اقدام/بازبینی). این گزارش امتیاز ریسک علمی، ارزیابی اثربخشی/ایمنی، تعیین آمادگی مقرراتی یا توصیه تصمیم نهایی نیست.")}</div>
      <button class="no-print" onclick="window.print()">${L("Print / Save as PDF", "چاپ / ذخیره به‌صورت PDF")}</button>
      </body></html>`);
    w.document.close(); w.focus();
  };
  useEffect(() => { if (orgId && tab === 5) void run("dashboard", loadDashboard); }, [orgId, tab]); // eslint-disable-line react-hooks/exhaustive-deps




  /* ---------------- candidate portfolio comparison ---------------- */
  const [portfolioIds, setPortfolioIds] = useState<string[]>([]);
  const [portfolioDetails, setPortfolioDetails] = useState<any[]>([]);
  const [portfolioLoading, setPortfolioLoading] = useState(false);
  const [portfolioError, setPortfolioError] = useState("");
  useEffect(() => {
    if (!orgId || tab !== 6) return;
    let active = true;
    setPortfolioLoading(true); setPortfolioError("");
    api(`/organizations/${orgId}/dossiers`).then((r) => {
      if (!active) return;
      const items = (r.items || []).filter((d: any) => d.latest_version > 0);
      setList(items);
      setPortfolioIds((current) => current.length ? current.filter((id) => items.some((d: any) => d.id === id)) : items.slice(0, 3).map((d: any) => d.id));
    }).catch((e) => { if (active) setPortfolioError(String(e?.message || e)); })
      .finally(() => { if (active) setPortfolioLoading(false); });
    return () => { active = false; };
  }, [orgId, tab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!orgId || tab !== 6 || !portfolioIds.length) { if (tab === 6 && !portfolioIds.length) setPortfolioDetails([]); return; }
    let active = true;
    setPortfolioLoading(true); setPortfolioError("");
    Promise.all(portfolioIds.slice(0, 4).map((id) => api(`/organizations/${orgId}/dossiers/${id}`)))
      .then((items) => { if (active) setPortfolioDetails(items); })
      .catch((e) => { if (active) setPortfolioError(String(e?.message || e)); })
      .finally(() => { if (active) setPortfolioLoading(false); });
    return () => { active = false; };
  }, [orgId, tab, portfolioIds]); // eslint-disable-line react-hooks/exhaustive-deps
  const portfolioBrief = (d: any) => {
    const sections = d?.latest?.content?.sections || [];
    const payload = sections.find((s: any) => s?.data?.target_product_profile || s?.data?.reference_compound)?.data || {};
    const tpp = payload.target_product_profile || {};
    const evidence = payload.evidence_gap_review?.statuses || {};
    const reviewed = payload.cross_functional_review_domains_marked || [];
    const reviews = d?.reviews || [];
    const retrieved = payload.retrieved_evidence || {};
    const trialCount = retrieved.clinical_trials?.items?.length;
    const publicationCount = retrieved.publications?.items?.length;
    return { tpp, evidence, reviewed, reviews, payload, trialCount, publicationCount };
  };
  const togglePortfolio = (id: string) => setPortfolioIds((current) => current.includes(id) ? current.filter((x) => x !== id) : current.length < 4 ? [...current, id] : current);


  /* ---------------- development cost and resource planner ---------------- */
  const resourceCategories = [
    ["preclinical", "Preclinical studies", "مطالعات پیش‌بالینی"],
    ["formulation", "Formulation & process development", "فرمولاسیون و توسعه فرایند"],
    ["analytical", "Analytical development", "توسعه روش‌های آنالیتیکال"],
    ["tox", "Toxicology & safety", "سم‌شناسی و ایمنی"],
    ["clinical", "Clinical development", "توسعه بالینی"],
    ["regulatory", "Regulatory & quality", "رگولاتوری و کیفیت"],
    ["ip", "IP & legal review", "مالکیت فکری و بررسی حقوقی"],
    ["other", "Other / contingency", "سایر / ذخیره احتیاطی"],
  ] as const;
  const [resourceDossier, setResourceDossier] = useState("");
  const [resourceCurrency, setResourceCurrency] = useState("USD");
  const [resourceMonths, setResourceMonths] = useState("12");
  const [resourceFte, setResourceFte] = useState("");
  const [resourceAssumptions, setResourceAssumptions] = useState("");
  const [resourceCosts, setResourceCosts] = useState<Record<string, { budget: string; actual: string }>>(
    Object.fromEntries(resourceCategories.map(([id]) => [id, { budget: "", actual: "" }]))
  );
  const [resourceHistory, setResourceHistory] = useState<any[]>([]);
  const [resourceLoading, setResourceLoading] = useState(false);
  const [resourceMessage, setResourceMessage] = useState("");
  const resourceTotal = (key: "budget" | "actual") => resourceCategories.reduce((sum, [id]) => sum + Math.max(0, Number(resourceCosts[id]?.[key] || 0)), 0);
  useEffect(() => {
    if (!orgId || tab !== 7) return;
    let active = true;
    setResourceLoading(true);
    api(`/organizations/${orgId}/dossiers`).then((r) => {
      if (!active) return;
      const items = r.items || [];
      setList(items);
      if (!resourceDossier && items.length) setResourceDossier(items[0].id);
    }).catch(fail).finally(() => { if (active) setResourceLoading(false); });
    return () => { active = false; };
  }, [orgId, tab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!orgId || tab !== 7 || !resourceDossier) { if (tab === 7) setResourceHistory([]); return; }
    let active = true;
    setResourceLoading(true);
    api(`/organizations/${orgId}/dossiers/${resourceDossier}`).then((d) => {
      if (!active) return;
      const entries = (d.latest?.content?.sections || []).filter((s: any) => s.kind === "resource_plan" && s.data);
      setResourceHistory(entries.slice().reverse());
      const latest = entries[entries.length - 1]?.data;
      if (latest) {
        setResourceCurrency(latest.currency || "USD");
        setResourceMonths(String(latest.duration_months ?? "12"));
        setResourceFte(String(latest.fte_months ?? ""));
        setResourceAssumptions(latest.assumptions || "");
        setResourceCosts(Object.fromEntries(resourceCategories.map(([id]) => [id, {
          budget: String(latest.cost_lines?.find((x: any) => x.category === id)?.budget ?? ""),
          actual: String(latest.cost_lines?.find((x: any) => x.category === id)?.actual ?? ""),
        }])));
      }
    }).catch(fail).finally(() => { if (active) setResourceLoading(false); });
    return () => { active = false; };
  }, [orgId, tab, resourceDossier]); // eslint-disable-line react-hooks/exhaustive-deps
  const saveResourcePlan = () => run("resource-save", async () => {
    if (!resourceDossier) throw new Error(L("Select a dossier first.", "ابتدا یک پرونده انتخاب کنید."));
    const detail = await api(`/organizations/${orgId}/dossiers/${resourceDossier}`);
    const cost_lines = resourceCategories.map(([category]) => ({
      category, budget: resourceCosts[category]?.budget === "" ? null : Number(resourceCosts[category].budget),
      actual: resourceCosts[category]?.actual === "" ? null : Number(resourceCosts[category].actual),
    }));
    if (cost_lines.some((x) => [x.budget, x.actual].some((v) => v !== null && (!Number.isFinite(v) || v < 0)))) throw new Error(L("Costs must be non-negative numbers.", "هزینه‌ها باید عددی و غیرمنفی باشند."));
    const plan = {
      currency: resourceCurrency, duration_months: resourceMonths === "" ? null : Number(resourceMonths),
      fte_months: resourceFte === "" ? null : Number(resourceFte), cost_lines,
      total_budget: resourceTotal("budget"), total_actual: resourceTotal("actual"),
      assumptions: resourceAssumptions.trim(), recorded_at: new Date().toISOString(),
      provenance: "Manually entered by the organization; not a quote, validated forecast or vendor estimate.",
    };
    if (plan.duration_months !== null && (!Number.isInteger(plan.duration_months) || plan.duration_months < 1 || plan.duration_months > 240)) throw new Error(L("Duration must be 1–240 months.", "مدت باید بین ۱ تا ۲۴۰ ماه باشد."));
    if (plan.fte_months !== null && (!Number.isFinite(plan.fte_months) || plan.fte_months < 0)) throw new Error(L("FTE-months must be non-negative.", "نفر-ماه باید غیرمنفی باشد."));
    const sections = [...(detail.latest?.content?.sections || []), {
      kind: "resource_plan", title: "Development cost and resource plan",
      text: "Manually entered budget, actual spend and resourcing assumptions. Values require organizational validation.",
      data: plan,
    }];
    const response = await api(`/organizations/${orgId}/dossiers/${resourceDossier}/versions`, {
      sections, note: "Updated development cost and resource plan",
    });
    setResourceMessage(L(`Saved as dossier version ${response.version}.`, `برنامه در نسخه ${response.version} پرونده ذخیره شد.`));
    const updated = await api(`/organizations/${orgId}/dossiers/${resourceDossier}`);
    const entries = (updated.latest?.content?.sections || []).filter((s: any) => s.kind === "resource_plan" && s.data);
    setResourceHistory(entries.slice().reverse());
    await loadList().catch(() => undefined);
  });


  /* ---------------- licensing and partnership intelligence ---------------- */
  const diligenceItems = [
    ["scientific", "Scientific package & reproducibility", "بسته علمی و قابلیت بازتولید"],
    ["ip", "IP ownership, claims & freedom-to-operate review", "مالکیت فکری، ادعاها و بررسی آزادی بهره‌برداری"],
    ["regulatory", "Regulatory pathway & data exclusivity", "مسیر رگولاتوری و انحصار داده"],
    ["clinical", "Clinical evidence & development obligations", "شواهد بالینی و تعهدات توسعه"],
    ["manufacturing", "CMC, supply chain & technology transfer", "CMC، زنجیره تأمین و انتقال فناوری"],
    ["finance", "Financial assumptions & payment conditions", "فرضیات مالی و شرایط پرداخت"],
    ["legal", "Territory, rights, warranties & termination", "قلمرو، حقوق، تضمین‌ها و خاتمه قرارداد"],
    ["compliance", "Sanctions, compliance & counterparty checks", "تحریم‌ها، انطباق و بررسی طرف معامله"],
  ] as const;
  const [dealDossier, setDealDossier] = useState("");
  const [dealPartner, setDealPartner] = useState("");
  const [dealType, setDealType] = useState("out_license");
  const [dealStatus, setDealStatus] = useState("lead");
  const [dealStage, setDealStage] = useState("");
  const [dealTerritory, setDealTerritory] = useState("");
  const [dealRights, setDealRights] = useState("");
  const [dealExclusivity, setDealExclusivity] = useState("not_specified");
  const [dealCurrency, setDealCurrency] = useState("USD");
  const [dealUpfront, setDealUpfront] = useState("");
  const [dealMilestones, setDealMilestones] = useState("");
  const [dealRoyalty, setDealRoyalty] = useState("");
  const [dealDeadline, setDealDeadline] = useState("");
  const [dealOwner, setDealOwner] = useState("");
  const [dealNotes, setDealNotes] = useState("");
  const [dealDiligence, setDealDiligence] = useState<Record<string,string>>({});
  const [dealHistory, setDealHistory] = useState<any[]>([]);
  const [dealLoading, setDealLoading] = useState(false);
  const [dealMessage, setDealMessage] = useState("");
  useEffect(() => {
    if (!orgId || tab !== 8) return;
    let active = true;
    setDealLoading(true);
    api(`/organizations/${orgId}/dossiers`).then((r) => {
      if (!active) return;
      const items = r.items || [];
      setList(items);
      if (!dealDossier && items.length) setDealDossier(items[0].id);
    }).catch(fail).finally(() => { if (active) setDealLoading(false); });
    return () => { active = false; };
  }, [orgId, tab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!orgId || tab !== 8 || !dealDossier) { if (tab === 8) setDealHistory([]); return; }
    let active = true;
    setDealLoading(true);
    api(`/organizations/${orgId}/dossiers/${dealDossier}`).then((d) => {
      if (!active) return;
      const entries = (d.latest?.content?.sections || []).filter((s: any) => s.kind === "licensing_opportunity" && s.data);
      setDealHistory(entries.slice().reverse());
    }).catch(fail).finally(() => { if (active) setDealLoading(false); });
    return () => { active = false; };
  }, [orgId, tab, dealDossier]); // eslint-disable-line react-hooks/exhaustive-deps
  const saveDeal = () => run("deal-save", async () => {
    if (!dealDossier || dealPartner.trim().length < 2) throw new Error(L("Select a dossier and enter a partner or counterparty.", "پرونده را انتخاب و نام شریک یا طرف مذاکره را وارد کنید."));
    const money = (v: string, label: string) => {
      if (!v.trim()) return null;
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) throw new Error(L(`${label} must be a non-negative number.`, `${label} باید عددی غیرمنفی باشد.`));
      return n;
    };
    const royalty = money(dealRoyalty, "Royalty");
    if (royalty !== null && royalty > 100) throw new Error(L("Royalty must be between 0 and 100 percent.", "درصد رویالتی باید بین صفر تا ۱۰۰ باشد."));
    const detail = await api(`/organizations/${orgId}/dossiers/${dealDossier}`);
    const data = {
      partner: dealPartner.trim(), deal_type: dealType, status: dealStatus, candidate_stage: dealStage.trim(),
      territory: dealTerritory.trim(), rights_scope: dealRights.trim(), exclusivity: dealExclusivity,
      currency: dealCurrency, upfront: money(dealUpfront, "Upfront"), milestone_total: money(dealMilestones, "Milestones"),
      royalty_percent: royalty, response_deadline: dealDeadline || null, internal_owner: dealOwner.trim(),
      diligence: dealDiligence, notes: dealNotes.trim(), recorded_at: new Date().toISOString(),
      provenance: "Manually entered negotiation record; not a binding offer, valuation, legal opinion or verified counterparty statement.",
    };
    const sections = [...(detail.latest?.content?.sections || []), {
      kind: "licensing_opportunity", title: `${dealPartner.trim()} — ${dealType.replaceAll("_", " ")}`,
      text: "Manually captured partnership and licensing opportunity. Validate all commercial, scientific and legal terms independently.",
      data,
    }];
    const response = await api(`/organizations/${orgId}/dossiers/${dealDossier}/versions`, {
      sections, note: "Recorded licensing / partnership opportunity",
    });
    const updated = await api(`/organizations/${orgId}/dossiers/${dealDossier}`);
    const entries = (updated.latest?.content?.sections || []).filter((s: any) => s.kind === "licensing_opportunity" && s.data);
    setDealHistory(entries.slice().reverse());
    await loadList().catch(() => undefined);
    setDealMessage(L(`Opportunity saved in dossier version ${response.version}.`, `فرصت همکاری در نسخه ${response.version} پرونده ذخیره شد.`));
  });


  /* ---------------- due diligence data room and private document vault ---------------- */
  const roomCategories = [
    ["scientific", "Scientific / nonclinical", "علمی / غیر بالینی"], ["clinical", "Clinical", "بالینی"],
    ["cmc", "CMC / manufacturing", "CMC / تولید"], ["quality", "Quality / GxP", "کیفیت / GxP"],
    ["regulatory", "Regulatory", "رگولاتوری"], ["ip", "IP / patents", "مالکیت فکری / پتنت"],
    ["financial", "Financial", "مالی"], ["market", "Market / commercial", "بازار / تجاری"],
    ["legal", "Corporate / legal", "شرکتی / حقوقی"],
  ] as const;
  const [roomDossier, setRoomDossier] = useState("");
  const [roomDocs, setRoomDocs] = useState<any[]>([]);
  const [roomQuestions, setRoomQuestions] = useState<any[]>([]);
  const [roomTitle, setRoomTitle] = useState("");
  const [roomCategory, setRoomCategory] = useState("scientific");
  const [roomOwner, setRoomOwner] = useState("");
  const [roomConfidentiality, setRoomConfidentiality] = useState("internal");
  const [roomStatus, setRoomStatus] = useState("draft");
  const [roomVersion, setRoomVersion] = useState("1");
  const [roomReviewer, setRoomReviewer] = useState("");
  const [roomExpiry, setRoomExpiry] = useState("");
  const [roomReference, setRoomReference] = useState("");
  const [roomNote, setRoomNote] = useState("");
  const [roomQuestion, setRoomQuestion] = useState("");
  const [roomAnswer, setRoomAnswer] = useState("");
  const [roomQaOwner, setRoomQaOwner] = useState("");
  const [roomQaStatus, setRoomQaStatus] = useState("open");
  const [roomMessage, setRoomMessage] = useState("");
  const [roomLoading, setRoomLoading] = useState(false);
  const [vaultFiles, setVaultFiles] = useState<any[]>([]);
  const [vaultConfigured, setVaultConfigured] = useState(false);
  const [vaultFile, setVaultFile] = useState<File | null>(null);
  const [vaultConfidentiality, setVaultConfidentiality] = useState("internal");
  useEffect(() => {
    if (!orgId || tab !== 9) return;
    let active = true;
    setRoomLoading(true);
    api(`/organizations/${orgId}/dossiers`).then((r) => {
      if (!active) return;
      const items = r.items || [];
      setList(items);
      if (!roomDossier && items.length) setRoomDossier(items[0].id);
    }).catch(fail).finally(() => { if (active) setRoomLoading(false); });
    return () => { active = false; };
  }, [orgId, tab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!orgId || tab !== 9 || !roomDossier) { if (tab === 9) { setRoomDocs([]); setRoomQuestions([]); } return; }
    let active = true;
    setRoomLoading(true);
    api(`/organizations/${orgId}/dossiers/${roomDossier}`).then((d) => {
      if (!active) return;
      const sections = d.latest?.content?.sections || [];
      setRoomDocs(sections.filter((s: any) => s.kind === "data_room_document" && s.data).slice().reverse());
      setRoomQuestions(sections.filter((s: any) => s.kind === "partner_qa" && s.data).slice().reverse());
      return api("/organizations/" + orgId + "/dossiers/" + roomDossier + "/vault/files").then((vault) => {
        if (active) { setVaultFiles(vault.items || []); setVaultConfigured(!!vault.storage_configured); }
      });
    }).catch(fail).finally(() => { if (active) setRoomLoading(false); });
    return () => { active = false; };
  }, [orgId, tab, roomDossier]); // eslint-disable-line react-hooks/exhaustive-deps
  const saveRoomEntry = (kind: string, titleText: string, data: any, note: string) => run("room-save", async () => {
    if (!roomDossier) throw new Error(L("Select a candidate dossier first.", "ابتدا پرونده کاندید را انتخاب کنید."));
    const detail = await api(`/organizations/${orgId}/dossiers/${roomDossier}`);
    const sections = [...(detail.latest?.content?.sections || []), { kind, title: titleText, text: note, data }];
    const response = await api(`/organizations/${orgId}/dossiers/${roomDossier}/versions`, { sections, note });
    const updated = await api(`/organizations/${orgId}/dossiers/${roomDossier}`);
    const all = updated.latest?.content?.sections || [];
    setRoomDocs(all.filter((s: any) => s.kind === "data_room_document" && s.data).slice().reverse());
    setRoomQuestions(all.filter((s: any) => s.kind === "partner_qa" && s.data).slice().reverse());
    await loadList().catch(() => undefined);
    setRoomMessage(L(`Saved in dossier version ${response.version}.`, `در نسخه ${response.version} پرونده ذخیره شد.`));
  });
  const addRoomDocument = () => {
    if (roomTitle.trim().length < 2) { setErr(L("Enter a document title.", "عنوان سند را وارد کنید.")); return; }
    if (roomReference && !/^https?:\//i.test(roomReference) && !/^[A-Za-z0-9._/-]{2,200}$/.test(roomReference)) { setErr(L("Reference must be an HTTP(S) URL or a short internal document ID.", "مرجع باید لینک HTTP(S) یا شناسه داخلی کوتاه باشد.")); return; }
    void saveRoomEntry("data_room_document", roomTitle.trim(), {
      category: roomCategory, owner: roomOwner.trim(), confidentiality: roomConfidentiality, status: roomStatus,
      document_version: roomVersion.trim() || "1", reviewer: roomReviewer.trim(), review_or_expiry_date: roomExpiry || null,
      reference: roomReference.trim(), note: roomNote.trim(), recorded_at: new Date().toISOString(),
      provenance: "Manually entered document metadata; no file is uploaded or stored by this register.",
    }, "Added due diligence document-register entry").then(() => { setRoomTitle(""); setRoomReference(""); setRoomNote(""); });
  };
  const refreshVault = async () => {
    const vault = await api("/organizations/" + orgId + "/dossiers/" + roomDossier + "/vault/files");
    setVaultFiles(vault.items || []); setVaultConfigured(!!vault.storage_configured);
  };
  const uploadVaultFile = () => run("vault-upload", async () => {
    if (!roomDossier || !vaultFile) throw new Error(L("Select a file and candidate dossier.", "پرونده و فایل را انتخاب کنید."));
    const form = new FormData(); form.append("file", vaultFile); form.append("confidentiality", vaultConfidentiality);
    await call("/pharma/organizations/" + orgId + "/dossiers/" + roomDossier + "/vault/files", { method: "POST", body: form });
    setVaultFile(null); await refreshVault();
    setRoomMessage(L("File uploaded to the configured private object-storage bucket.", "فایل در فضای ذخیره‌سازی خصوصی پیکربندی‌شده بارگذاری شد."));
  });
  const downloadVaultFile = (fileId: string) => run("vault-download", async () => {
    const popup = window.open("about:blank", "_blank");
    if (!popup) throw new Error(L("Allow pop-ups to open the temporary download.", "برای باز کردن دانلود موقت، پنجره‌های بازشو را مجاز کنید."));
    try {
      const result = await api("/organizations/" + orgId + "/dossiers/" + roomDossier + "/vault/files/" + fileId + "/download");
      popup.location.href = result.url;
    } catch (error) {
      popup.close();
      throw error;
    }
  });
  const deleteVaultFile = (fileId: string) => run("vault-delete", async () => {
    await call("/pharma/organizations/" + orgId + "/dossiers/" + roomDossier + "/vault/files/" + fileId, { method: "DELETE" });
    await refreshVault();
  });

  const addRoomQuestion = () => {
    if (roomQuestion.trim().length < 5) { setErr(L("Enter the partner question.", "پرسش شریک را وارد کنید.")); return; }
    void saveRoomEntry("partner_qa", "Partner Q&A", {
      question: roomQuestion.trim(), answer: roomAnswer.trim(), owner: roomQaOwner.trim(), status: roomQaStatus,
      recorded_at: new Date().toISOString(), provenance: "Internal Q&A log; no message was sent to an external partner.",
    }, "Added internal partner Q&A record").then(() => { setRoomQuestion(""); setRoomAnswer(""); });
  };
  const roomCounts = roomDocs.reduce((acc: Record<string, number>, d: any) => {
    const key = d.data?.status || "unknown"; acc[key] = (acc[key] || 0) + 1; return acc;
  }, {});

  /* ---------------- landscape ---------------- */
  const [lc, setLc] = useState(""); const [li, setLi] = useState(""); const [lt, setLt] = useState(""); const [land, setLand] = useState<any>(null);

  /* ---------------- challenges ---------------- */
  const [chs, setChs] = useState<any[]>([]); const [sel, setSel] = useState<any>(null); const [board, setBoard] = useState<any>(null); const [lab, setLab] = useState(""); const [cds, setCds] = useState("");
  const [cons, setCons] = useState(""); const [eps, setEps] = useState(""); const [res, setRes] = useState<any>(null);
  const [nk, setNk] = useState("codon"); const [nt, setNt] = useState(""); const [nd, setNd] = useState(""); const [nProt, setNProt] = useState(""); const [nSites, setNSites] = useState("NdeI, XhoI"); const [nGc, setNGc] = useState("40,60");
  const [nRefs, setNRefs] = useState(""); const [nLim, setNLim] = useState("3,12,400"); const [nClose, setNClose] = useState("");
  const loadCh = useCallback(async () => { if (orgId) setChs((await api(`/organizations/${orgId}/challenges`)).items); }, [orgId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (orgId && tab === 2) void loadCh().catch(fail); }, [orgId, tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const loadBoard = (id: string) => run("board", async () => setBoard(await api(`/organizations/${orgId}/challenges/${id}/leaderboard`)));
  const pick = (c: any) => { setSel(c); setRes(null); setBoard(null); void loadBoard(c.id); };
  const submit = () => run("submit", async () => {
    const payload = sel.kind === "codon" ? { cds } : { construct: cons, epitopes: eps.split(/\s+/).filter(Boolean) };
    setRes(await api(`/organizations/${orgId}/challenges/${sel.id}/submit`, { label: lab, payload })); await loadBoard(sel.id);
  });
  const createCh = () => run("newch", async () => {
    const [a, b2] = nGc.split(",").map(Number); const [mn, mx, ln] = nLim.split(",").map(Number);
    const config = nk === "codon" ? { protein: nProt, forbidden_sites: nSites.split(/[\s,]+/).filter(Boolean), gc_min: a, gc_max: b2 }
      : { references: nRefs.split(/\s+/).filter(Boolean), min_epitopes: mn, max_epitopes: mx, length_max: ln };
    await api(`/organizations/${orgId}/challenges`, { title: nt, description: nd, kind: nk, config, closes_at: nClose ? new Date(nClose).toISOString() : null });
    setNt(""); setNd(""); await loadCh(); setMsg(L("Challenge created.", "چالش ساخته شد."));
  });

  /* ---------------- privacy + ledger ---------------- */
  const [priv, setPriv] = useState<boolean | null>(null); const [ledger, setLedger] = useState<any>(null);
  const loadPriv = () => run("priv", async () => { setPriv((await call("/bio/privacy")).private_mode); setLedger(await call("/bio/egress-log?limit=100")); });
  useEffect(() => { if (tab === 3) void loadPriv(); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const togglePriv = () => run("privset", async () => { const r = await call("/bio/privacy", { method: "POST", body: JSON.stringify({ private_mode: !priv }) }); setPriv(r.private_mode); });

  const noOrg = !orgId;
  return <section id="pharma-workspace" dir={fa ? "rtl" : "ltr"} aria-labelledby="ws-title" className="space-y-4 rounded-2xl border border-slate-600 bg-[#111c34] p-4 text-slate-100">
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">{L("Workspace · research use only", "فضای کار · فقط پژوهشی")}</p>
      <h3 id="ws-title" className="mt-1 text-xl font-bold">{L("Dossiers, review, landscape and challenges", "پرونده، بازبینی، چشم‌انداز و چالش‌ها")}</h3>
      <p className="mt-1 text-sm text-slate-300">{L("Keep every result with its source, parameters and an integrity hash. Versions are append-only and every action is audited. This is a documentation workflow, not a regulatory system.",
        "هر نتیجه را با منبع، پارامترها و هش یکپارچگی نگه دارید. نسخه‌ها فقط اضافه می‌شوند و هر اقدام ثبت می‌شود. این یک گردش‌کار مستندسازی است، نه سامانهٔ نظارتی.")}</p>
    </div>
    <nav aria-label="workspace" className="flex flex-wrap gap-1.5">{TABS.map((n, i) => <button key={n} type="button" aria-current={tab === i ? "page" : undefined} onClick={() => { setTab(i); setErr(""); setMsg(""); }}
      className={`rounded-full border px-3 py-1 text-xs font-semibold ${tab === i ? "border-emerald-300 bg-emerald-300 text-slate-950" : "border-slate-500 text-slate-200 hover:bg-slate-700"}`}>{n}</button>)}</nav>
    {err && <p role="alert" className="text-sm text-amber-200">{err}</p>}
    {msg && <p role="status" className="text-sm text-emerald-300">{msg}</p>}
    {noOrg && tab !== 1 && tab !== 3 && <p className="text-sm text-slate-300">{L("Select or create an organization first (above).", "ابتدا یک سازمان انتخاب یا ایجاد کنید (بالای صفحه).")}</p>}

    {tab === 0 && !noOrg && <div className="space-y-3">
      <div className={card}>
        <div className="flex items-center justify-between gap-2"><h4 className="font-bold text-emerald-200">{L("Queue", "صف")} ({queue.length})</h4>{queue.length > 0 && <button type="button" className={btnG} onClick={clearQueue}>{L("Clear", "پاک کردن")}</button>}</div>
        <p className={sub}>{L("Use “Add to local queue” in research tools, or save a knowledge graph directly to a versioned dossier.", "از ابزارهای پژوهشی «افزودن به صف محلی» را انتخاب کنید یا گراف دانش را مستقیماً در یک پرونده نسخه‌بندی‌شده ذخیره کنید.")}</p>
        <ul className="mt-2 space-y-1 text-sm">{queue.map((q) => <li key={q.id} className="flex items-center justify-between gap-2"><span>{q.title} <span className={sub}>({q.kind})</span></span>
          <button type="button" aria-label={L("Remove", "حذف")} className="text-amber-200" onClick={() => removeFromQueue(q.id)}>×</button></li>)}</ul>
        <label htmlFor="ws-note" className="mt-3 block text-sm">{L("Add a note section (optional)", "افزودن بخش یادداشت (اختیاری)")}</label>
        <textarea id="ws-note" rows={2} className={field} value={noteText} onChange={(e) => setNoteText(e.target.value)} />
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="min-w-48 flex-1 text-sm">{L("New dossier title", "عنوان پروندهٔ جدید")}<input className={`${field} mt-1`} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <button type="button" className={btnP} disabled={!!busy || title.trim().length < 2 || sectionsFromQueue().length === 0} onClick={createDossier}>{L("Create dossier", "ساخت پرونده")}</button>
        </div>
      </div>
      <div className={card}>
        <h4 className="font-bold text-emerald-200">{L("Dossiers", "پرونده‌ها")}</h4>
        {list.length === 0 ? <p className={sub}>{L("No dossiers yet.", "هنوز پرونده‌ای نیست.")}</p> : <ul className="mt-2 divide-y divide-slate-700 text-sm">{list.map((d) => <li key={d.id} className="flex items-center justify-between gap-2 py-1.5">
          <span>{d.title} <span className={sub}>v{d.latest_version} · {String(d.updated_at || "").slice(0, 10)}</span></span><button type="button" className={btnG} onClick={() => void openDossier(d.id)}>{L("Open", "باز کردن")}</button></li>)}</ul>}
      </div>
      {open && <div className={`${card} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-lg font-bold">{open.title}</h4>
          {open.latest && <span className={`text-xs ${open.latest.integrity_ok ? "text-emerald-300" : "text-amber-200"}`} dir="ltr">v{open.latest.version} · {open.latest.sha256.slice(0, 16)}… · {open.latest.integrity_ok ? L("integrity OK", "یکپارچگی تأیید شد") : L("INTEGRITY MISMATCH", "ناسازگاری یکپارچگی")}</span>}</div>
        {open.latest && <div className="flex flex-wrap gap-2">
          <button type="button" className={btnG} onClick={() => save(`${open.title.replace(/\W+/g, "-")}-v${open.latest.version}.md`, markdown(), "text/markdown")}>{L("Markdown", "Markdown")}</button>
          <button type="button" className={btnG} onClick={printDossier}>{L("Print / Save as PDF", "چاپ / ذخیره PDF")}</button>
          <button type="button" className={btnG} disabled={!!busy} onClick={loadMethods}>{L("Methods text + checklist", "متن روش‌ها + چک‌لیست")}</button>
          <button type="button" className={btnG} disabled={!!busy} onClick={loadAudit}>{L("Audit trail", "ردپای ممیزی")}</button></div>}
        {open.latest && <div className="space-y-1">{(open.latest.content.sections || []).map((s: any, i: number) => <details key={i} className="rounded-lg border border-slate-600 px-3 py-2"><summary className="cursor-pointer text-sm">{s.title} <span className={sub}>({s.kind})</span></summary>
          {s.text && <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-xs text-slate-300" dir="ltr">{s.text.slice(0, 3000)}</pre>}
          {s.data && Object.keys(s.data).length > 0 && <pre className="mt-2 max-h-48 overflow-auto text-[11px] text-slate-400" dir="ltr">{JSON.stringify(s.data, null, 1).slice(0, 3000)}</pre>}</details>)}</div>}
        <div className="flex flex-wrap items-end gap-2"><label className="min-w-48 flex-1 text-sm">{L("Add queue as a new version, note", "افزودن صف به‌عنوان نسخهٔ جدید، یادداشت")}<input className={`${field} mt-1`} value={versionNote} onChange={(e) => setVersionNote(e.target.value)} /></label>
          <button type="button" className={btnP} disabled={!!busy || sectionsFromQueue().length === 0} onClick={addVersion}>{L("Save new version", "ذخیرهٔ نسخهٔ جدید")}</button></div>
        {methods && <div className="space-y-2 rounded-lg border border-slate-600 p-3 text-sm"><p className="font-semibold text-emerald-200">{L("Methods (version", "روش‌ها (نسخهٔ")} {methods.version})</p>
          <p className="whitespace-pre-wrap text-slate-200">{methods.methods.text || L("No section contained enough structured data to write methods.", "هیچ بخشی دادهٔ ساختاریافتهٔ کافی برای نوشتن روش‌ها نداشت.")}</p>
          <p className={sub}>{methods.methods.limits}</p><button type="button" className={btnG} onClick={() => save("methods.txt", methods.methods.text)}>{L("Download .txt", "دانلود .txt")}</button>
          <table className="mt-2 w-full text-start text-xs"><tbody>{methods.checklist.items.map((c: any) => <tr key={c.item} className="border-t border-slate-700"><td className="py-1 pe-3">{c.item}</td>
            <td className={c.status === "documented" ? "text-emerald-300" : "text-amber-200"}>{c.status}</td></tr>)}</tbody></table><p className={sub}>{methods.checklist.note}</p></div>}
        {audit && <ul className="space-y-1 text-xs text-slate-300" dir="ltr">{audit.map((a, i) => <li key={i}>{String(a.at).slice(0, 19)} · user {a.actor_id} · {a.action} · {a.detail}</li>)}</ul>}
        <div className="space-y-2 border-t border-slate-700 pt-3"><h5 className="font-semibold text-emerald-200">{L("Review", "بازبینی")}</h5>
          <div className="flex flex-wrap items-end gap-2"><label className="text-sm">{L("Reviewer", "بازبین")}<select className={`${field} mt-1`} value={reviewer} onChange={(e) => setReviewer(e.target.value)}><option value="">—</option>
            {members.filter((m) => m.role !== "viewer").map((m) => <option key={m.user_id} value={m.user_id}>{m.email} ({m.role})</option>)}</select></label>
            <button type="button" className={btnG} disabled={!!busy || !reviewer || !open.latest_version} onClick={requestReview}>{L("Request review of latest version", "درخواست بازبینی آخرین نسخه")}</button></div>
          <ul className="space-y-2 text-sm">{open.reviews.map((r: any) => <li key={r.id} className="rounded-lg border border-slate-600 p-2"><span dir="ltr">v{r.version} · {r.sha256.slice(0, 10)}…</span> · <span className={statusColor(r.status)}>{r.status}</span>{r.comment && <span className={sub}> · {r.comment}</span>}
            {r.mine && r.status === "requested" && <div className="mt-2 flex flex-wrap items-center gap-2"><input aria-label={L("Comment", "توضیح")} className={`${field} max-w-xs`} placeholder={L("Comment", "توضیح")} value={comments[r.id] || ""} onChange={(e) => setComments((c) => ({ ...c, [r.id]: e.target.value }))} />
              <button type="button" className={btnP} disabled={!!busy} onClick={() => void decide(r.id, "approved")}>{L("Approve", "تأیید")}</button>
              <button type="button" className={btnG} disabled={!!busy} onClick={() => void decide(r.id, "changes_requested")}>{L("Request changes", "درخواست اصلاح")}</button></div>}</li>)}</ul>
          <p className={sub}>{L("An approval is bound to the exact version and hash that was reviewed. Newer versions need a new review.", "تأیید به همان نسخه و هش بازبینی‌شده وابسته است. نسخه‌های جدید بازبینی جدید می‌خواهند.")}</p></div>
      </div>}
    </div>}

    {tab === 1 && <div className="space-y-3">
      <form className={`${card} flex flex-wrap items-end gap-2`} onSubmit={(e) => { e.preventDefault(); void run("land", async () => setLand(await api("/workspace/landscape", { condition: lc, intervention: li, term: lt }))); }}>
        <label className="min-w-40 flex-1 text-sm">{L("Condition", "بیماری / وضعیت")}<input className={`${field} mt-1`} value={lc} onChange={(e) => setLc(e.target.value)} placeholder="triple negative breast cancer" /></label>
        <label className="min-w-40 flex-1 text-sm">{L("Intervention / target", "مداخله / هدف")}<input className={`${field} mt-1`} value={li} onChange={(e) => setLi(e.target.value)} placeholder="pembrolizumab" /></label>
        <label className="min-w-40 flex-1 text-sm">{L("Free text", "متن آزاد")}<input className={`${field} mt-1`} value={lt} onChange={(e) => setLt(e.target.value)} /></label>
        <button type="submit" className={btnP} disabled={!!busy || !(lc || li || lt).trim()}>{busy === "land" ? L("Searching…", "در حال جست‌وجو…") : L("Analyze landscape", "تحلیل چشم‌انداز")}</button>
      </form>
      {land && <div className={`${card} space-y-3 text-sm`}>
        <p dir="ltr"><b>{land.total ?? "?"}</b> {L("matching studies; analysed", "مطالعهٔ مطابق؛ تحلیل‌شده")} <b>{land.n_analysed}</b> · {L("median enrollment", "میانهٔ ثبت‌نام")} {land.median_enrollment ?? "—"}</p>
        <div className="grid gap-4 md:grid-cols-2"><div><p className="mb-1 font-semibold">{L("By phase", "بر اساس فاز")}</p><Bars data={land.by_phase} /></div><div><p className="mb-1 font-semibold">{L("By status", "بر اساس وضعیت")}</p><Bars data={land.by_status} /></div>
          <div><p className="mb-1 font-semibold">{L("Sponsor class", "نوع حامی")}</p><Bars data={land.by_sponsor_class} /></div><div><p className="mb-1 font-semibold">{L("Start year", "سال شروع")}</p><Bars data={land.by_start_year} /></div>
          <div><p className="mb-1 font-semibold">{L("Top sponsors", "حامیان اصلی")}</p><Bars data={Object.fromEntries(land.top_sponsors.map((s: any) => [s.name, s.studies]))} /></div>
          <div><p className="mb-1 font-semibold">{L("Top interventions", "مداخله‌های اصلی")}</p><Bars data={Object.fromEntries(land.top_interventions.map((s: any) => [s.name, s.studies]))} /></div></div>
        <div className="overflow-x-auto"><table className="w-full text-start text-xs" dir="ltr"><thead className="text-slate-400"><tr><th className="p-1 text-start">NCT</th><th className="p-1 text-start">Title</th><th className="p-1 text-start">Phase</th><th className="p-1 text-start">Status</th><th className="p-1 text-start">Sponsor</th></tr></thead>
          <tbody>{land.studies.map((s: any) => <tr key={s.nct_id} className="border-t border-slate-700"><td className="p-1"><a href={s.url} target="_blank" rel="noreferrer" className="text-emerald-200 underline">{s.nct_id} ↗</a></td><td className="p-1">{s.title}</td><td className="p-1">{s.phase}</td><td className="p-1">{s.status}</td><td className="p-1">{s.sponsor}</td></tr>)}</tbody></table></div>
        <p className={sub}>{land.provider} · {String(land.retrieved_at).slice(0, 19)} · {land.limits}</p>
        <button type="button" className={btnG} onClick={() => setMsg(addToQueue({ kind: "landscape", title: L("Trial landscape", "چشم‌انداز کارآزمایی‌ها"), data: land }).ok ? L("Added to the dossier queue.", "به صف پرونده افزوده شد.") : L("Could not queue.", "افزودن ممکن نشد."))}>{L("Add to dossier queue", "افزودن به صف پرونده")}</button>
      </div>}
    </div>}

    {tab === 2 && !noOrg && <div className="space-y-3">
      <div className={card}><h4 className="font-bold text-emerald-200">{L("Challenges in this organization", "چالش‌های این سازمان")}</h4>
        {chs.length === 0 ? <p className={sub}>{L("No challenges yet.", "هنوز چالشی نیست.")}</p> : <ul className="mt-2 space-y-1 text-sm">{chs.map((c) => <li key={c.id} className="flex items-center justify-between gap-2"><span>{c.title} <span className={sub}>({c.kind} · {c.open ? L("open", "باز") : L("closed", "بسته")})</span></span>
          <button type="button" className={btnG} onClick={() => pick(c)}>{L("Open", "باز کردن")}</button></li>)}</ul>}
      </div>
      {sel && <div className={`${card} space-y-3 text-sm`}><h4 className="text-lg font-bold">{sel.title}</h4><p className="text-slate-300">{sel.description}</p>
        <div><p className="font-semibold text-emerald-200">{L("How you are scored", "نحوهٔ امتیازدهی")}</p><ul className="list-disc ps-5 text-xs text-slate-300">{sel.rubric.map((r: string) => <li key={r}>{r}</li>)}</ul></div>
        {sel.kind === "codon" ? <p className="text-xs" dir="ltr">Protein ({sel.task.protein.length} aa): <span className="break-all font-mono">{sel.task.protein}</span> · forbidden: {(sel.task.forbidden_sites || []).join(", ") || "—"} · GC {sel.task.gc_min}–{sel.task.gc_max}%</p>
          : <details className="text-xs"><summary className="cursor-pointer">{sel.task.n_references} {L("reference sequences", "توالی مرجع")} · {sel.task.min_epitopes}–{sel.task.max_epitopes} {L("epitopes", "اپی‌توپ")} · ≤{sel.task.length_max} aa</summary><pre className="mt-1 max-h-40 overflow-auto font-mono text-[11px]" dir="ltr">{(sel.task.references || []).join("\n")}</pre></details>}
        {sel.open && <div className="space-y-2">
          <label className="block">{L("Team or participant label", "نام تیم یا شرکت‌کننده")}<input className={`${field} mt-1`} value={lab} onChange={(e) => setLab(e.target.value)} /></label>
          {sel.kind === "codon" ? <label className="block">{L("Your coding sequence (DNA)", "توالی کدکنندهٔ شما (DNA)")}<textarea rows={4} dir="ltr" className={`${field} mt-1 font-mono text-xs`} value={cds} onChange={(e) => setCds(e.target.value)} /></label>
            : <><label className="block">{L("Construct (amino acids)", "سازه (اسیدآمینه)")}<textarea rows={3} dir="ltr" className={`${field} mt-1 font-mono text-xs`} value={cons} onChange={(e) => setCons(e.target.value)} /></label>
              <label className="block">{L("Epitopes used (one per line)", "اپی‌توپ‌های استفاده‌شده (هر خط یکی)")}<textarea rows={3} dir="ltr" className={`${field} mt-1 font-mono text-xs`} value={eps} onChange={(e) => setEps(e.target.value)} /></label></>}
          <button type="button" className={btnP} disabled={!!busy || lab.trim().length < 2} onClick={submit}>{busy === "submit" ? L("Scoring…", "در حال امتیازدهی…") : L("Submit", "ارسال")}</button></div>}
        {res && <div className="rounded-lg border border-slate-600 p-3"><p className="text-2xl font-bold text-emerald-300" dir="ltr">{res.score}</p>{!res.valid && <p className="text-amber-200">{res.reason}</p>}
          <p className="text-xs text-slate-300" dir="ltr">{Object.entries(res.parts || {}).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p></div>}
        {board && <div><p className="font-semibold text-emerald-200">{L("Leaderboard", "جدول امتیاز")} ({board.n_participants})</p><ol className="mt-1 space-y-0.5 text-sm" dir="ltr">{board.items.map((b: any) => <li key={b.rank} className={b.mine ? "font-bold text-emerald-300" : ""}>{b.rank}. {b.label} — {b.score}</li>)}</ol>
          <p className={sub}>{L("Best valid score per participant; ties go to the earlier submission.", "بهترین امتیاز معتبر هر شرکت‌کننده؛ در تساوی، ارسال زودتر برنده است.")}</p></div>}
      </div>}
      <details className={card}><summary className="cursor-pointer font-bold text-emerald-200">{L("Create a challenge (organization owners and admins)", "ساخت چالش (مالک و مدیر سازمان)")}</summary>
        <div className="mt-3 space-y-2 text-sm">
          <div className="flex flex-wrap gap-2"><label className="min-w-48 flex-1">{L("Title", "عنوان")}<input className={`${field} mt-1`} value={nt} onChange={(e) => setNt(e.target.value)} /></label>
            <label>{L("Type", "نوع")}<select className={`${field} mt-1`} value={nk} onChange={(e) => setNk(e.target.value)}><option value="codon">{L("Codon optimization", "بهینه‌سازی کدون")}</option><option value="construct">{L("Multi-epitope construct", "سازهٔ چنداپی‌توپی")}</option></select></label>
            <label>{L("Closes at (optional)", "پایان (اختیاری)")}<input type="datetime-local" className={`${field} mt-1`} value={nClose} onChange={(e) => setNClose(e.target.value)} /></label></div>
          <label className="block">{L("Description", "توضیح")}<textarea rows={2} className={`${field} mt-1`} value={nd} onChange={(e) => setNd(e.target.value)} /></label>
          {nk === "codon" ? <><label className="block">{L("Protein to encode", "پروتئین برای کدگذاری")}<textarea rows={2} dir="ltr" className={`${field} mt-1 font-mono text-xs`} value={nProt} onChange={(e) => setNProt(e.target.value)} /></label>
            <div className="flex flex-wrap gap-2"><label className="min-w-48 flex-1">{L("Forbidden enzymes", "آنزیم‌های ممنوع")}<input dir="ltr" className={`${field} mt-1`} value={nSites} onChange={(e) => setNSites(e.target.value)} /></label>
              <label>{L("GC min,max (%)", "GC کمینه،بیشینه (٪)")}<input dir="ltr" className={`${field} mt-1 w-28`} value={nGc} onChange={(e) => setNGc(e.target.value)} /></label></div></>
            : <><label className="block">{L("Reference sequences (one per line)", "توالی‌های مرجع (هر خط یکی)")}<textarea rows={3} dir="ltr" className={`${field} mt-1 font-mono text-xs`} value={nRefs} onChange={(e) => setNRefs(e.target.value)} /></label>
              <label className="block">{L("Min epitopes, max epitopes, max length", "حداقل اپی‌توپ، حداکثر اپی‌توپ، حداکثر طول")}<input dir="ltr" className={`${field} mt-1 w-40`} value={nLim} onChange={(e) => setNLim(e.target.value)} /></label></>}
          <button type="button" className={btnP} disabled={!!busy || nt.trim().length < 2} onClick={createCh}>{L("Create challenge", "ساخت چالش")}</button>
        </div></details>
    </div>}

    {tab === 5 && !noOrg && <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h4 className="font-bold text-emerald-200">{L("R&D operations overview", "نمای کلی عملیات تحقیق و توسعه")}</h4>
          <p className={sub}>{L("Live counts from organization dossiers, action items and review records.", "آمار زنده از پرونده‌ها، اقدامات و سوابق بازبینی سازمان.")}</p></div>
        <button type="button" className={btnG} disabled={!!busy} onClick={() => void run("dashboard-refresh", loadDashboard)}>{L("Refresh", "به‌روزرسانی")}</button>
        <button type="button" className={btnP} disabled={!dashboard || !!busy} onClick={printManagementReport}>{L("Export management report · PDF", "خروجی گزارش مدیریتی · PDF")}</button>
      </div>
      {!dashboard && <p className={sub}>{busy === "dashboard" ? L("Loading organization metrics…", "در حال دریافت آمار سازمان…") : L("No dashboard data loaded yet.", "هنوز داده‌ای برای داشبورد دریافت نشده است.")}</p>}
      {dashboard && <>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [L("Dossiers", "پرونده‌ها"), dashboard.dossiers?.total ?? 0, "text-cyan-200"],
            [L("Action items", "اقدامات"), dashboard.actions?.total ?? 0, "text-emerald-200"],
            [L("Overdue actions", "اقدامات معوق"), dashboard.actions?.overdue ?? 0, "text-amber-200"],
            [L("Pending reviews", "بازبینی‌های در انتظار"), dashboard.reviews?.pending ?? 0, "text-violet-200"],
          ].map(([label, value, color]: any) => <div key={label} className={card}><p className={sub}>{label}</p><p className={`mt-1 text-3xl font-bold tabular-nums ${color}`}>{value}</p></div>)}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <div className={card}><h5 className="mb-3 font-semibold">{L("Action status", "وضعیت اقدامات")}</h5><Bars data={dashboard.actions?.by_status || {}} /></div>
          <div className={card}><h5 className="mb-3 font-semibold">{L("Action priority", "اولویت اقدامات")}</h5><Bars data={dashboard.actions?.by_priority || {}} /></div>
          <div className={card}><h5 className="mb-3 font-semibold">{L("Review outcomes", "نتایج بازبینی")}</h5><Bars data={{ [L("Pending", "در انتظار")]: dashboard.reviews?.pending || 0, [L("Approved", "تأییدشده")]: dashboard.reviews?.approved || 0, [L("Changes requested", "نیازمند اصلاح")]: dashboard.reviews?.changes_requested || 0 }} /></div>
          <div className={card}><h5 className="mb-3 font-semibold">{L("Recent dossiers", "پرونده‌های اخیر")}</h5>
            {(dashboard.dossiers?.recent || []).length === 0 ? <p className={sub}>{L("No dossiers recorded.", "پرونده‌ای ثبت نشده است.")}</p> :
              <ul className="space-y-2">{dashboard.dossiers.recent.map((d: any) => <li key={d.id} className="flex items-start justify-between gap-2 border-b border-slate-700 pb-2 text-sm"><span className="min-w-0 flex-1 truncate">{d.title}</span><span className={sub}>{String(d.updated_at || "").slice(0, 10)}</span></li>)}</ul>}
          </div>
        </div>
        <div className={card}><h5 className="font-semibold">{L("Recent action items", "اقدامات اخیر")}</h5>
          {(dashboard.actions?.recent || []).length === 0 ? <p className={`${sub} mt-2`}>{L("No action items recorded.", "اقدامی ثبت نشده است.")}</p> :
            <div className="mt-2 overflow-x-auto"><table className="w-full text-start text-xs"><thead className="text-slate-400"><tr><th className="p-2">{L("Action", "اقدام")}</th><th className="p-2">{L("Status", "وضعیت")}</th><th className="p-2">{L("Priority", "اولویت")}</th><th className="p-2">{L("Due date", "مهلت")}</th></tr></thead>
              <tbody>{dashboard.actions.recent.map((a: any) => <tr key={a.id} className="border-t border-slate-700"><td className="p-2">{a.title}</td><td className="p-2">{a.status}</td><td className="p-2">{a.priority}</td><td className="p-2">{a.due_date || "—"}</td></tr>)}</tbody></table></div>}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">{dashboard.interpretation} {L("Counts are limited to the records returned by the workspace query (up to 500 dossiers and 1,000 actions/reviews).", "آمار محدود به سوابق بازگردانده‌شده توسط فضای کار است (حداکثر ۵۰۰ پرونده و ۱۰۰۰ اقدام/بازبینی).")}</p>
        <p className="text-[10px] text-slate-500">{L("Last refreshed", "آخرین به‌روزرسانی")}: {String(dashboard.generated_at || "").replace("T", " ").slice(0, 19)} UTC</p>
      </>}
    </div>}




    {tab === 8 && !noOrg && <div className="space-y-3">
      <div className={card}>
        <h4 className="font-bold text-emerald-200">{L("Licensing & strategic partnership pipeline", "خط لایسنسینگ و مشارکت‌های راهبردی")}</h4>
        <p className={sub}>{L("Capture in-licensing, out-licensing, co-development and technology-transfer opportunities against a candidate dossier. Records are versioned and organization-scoped.", "فرصت‌های دریافت یا اعطای لایسنس، توسعه مشترک و انتقال فناوری را در پرونده کاندید ثبت کنید. سوابق نسخه‌بندی شده و مختص سازمان هستند.")}</p>
        <label className="mt-3 block text-sm">{L("Linked candidate dossier", "پرونده کاندید مرتبط")}
          <select className={`${field} mt-1`} value={dealDossier} onChange={(e) => { setDealDossier(e.target.value); setDealMessage(""); }}><option value="">{L("Select dossier", "انتخاب پرونده")}</option>{list.map((d: any) => <option key={d.id} value={d.id}>{d.title} · v{d.latest_version}</option>)}</select>
        </label>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm">{L("Partner / counterparty", "شریک / طرف مذاکره")}<input className={`${field} mt-1`} value={dealPartner} onChange={(e) => setDealPartner(e.target.value)} maxLength={200} /></label>
          <label className="text-sm">{L("Opportunity type", "نوع همکاری")}<select className={`${field} mt-1`} value={dealType} onChange={(e) => setDealType(e.target.value)}><option value="out_license">{L("Out-licensing", "اعطای لایسنس")}</option><option value="in_license">{L("In-licensing", "دریافت لایسنس")}</option><option value="co_development">{L("Co-development", "توسعه مشترک")}</option><option value="technology_transfer">{L("Technology transfer", "انتقال فناوری")}</option><option value="research_collaboration">{L("Research collaboration", "همکاری پژوهشی")}</option><option value="distribution">{L("Distribution / commercialization", "توزیع / تجاری‌سازی")}</option></select></label>
          <label className="text-sm">{L("Pipeline status", "وضعیت مذاکره")}<select className={`${field} mt-1`} value={dealStatus} onChange={(e) => setDealStatus(e.target.value)}><option value="lead">{L("Lead identified", "شناسایی فرصت")}</option><option value="contacted">{L("Contacted", "تماس برقرار شده")}</option><option value="nda">{L("NDA / confidential exchange", "توافق محرمانگی")}</option><option value="due_diligence">{L("Due diligence", "ارزیابی موشکافانه")}</option><option value="term_sheet">{L("Term sheet", "ترم‌شیت")}</option><option value="negotiation">{L("Negotiation", "مذاکره")}</option><option value="signed">{L("Signed", "امضاشده")}</option><option value="on_hold">{L("On hold", "متوقف موقت")}</option><option value="closed_lost">{L("Closed / not proceeding", "مختومه / عدم ادامه")}</option></select></label>
          <label className="text-sm">{L("Candidate development stage", "مرحله توسعه کاندید")}<input className={`${field} mt-1`} value={dealStage} onChange={(e) => setDealStage(e.target.value)} maxLength={120} placeholder={L("e.g. preclinical / Phase II", "مثلاً پیش‌بالینی / فاز دو")} /></label>
          <label className="text-sm">{L("Territory", "قلمرو جغرافیایی")}<input className={`${field} mt-1`} value={dealTerritory} onChange={(e) => setDealTerritory(e.target.value)} maxLength={300} placeholder={L("Countries / regions covered", "کشورها / مناطق تحت پوشش")} /></label>
          <label className="text-sm">{L("Rights scope", "دامنه حقوق")}<input className={`${field} mt-1`} value={dealRights} onChange={(e) => setDealRights(e.target.value)} maxLength={500} placeholder={L("Indication, field, formulation, know-how…", "اندیکاسیون، حوزه کاربرد، فرمولاسیون، دانش فنی…")} /></label>
          <label className="text-sm">{L("Exclusivity", "انحصار")}<select className={`${field} mt-1`} value={dealExclusivity} onChange={(e) => setDealExclusivity(e.target.value)}><option value="not_specified">{L("Not specified", "مشخص نشده")}</option><option value="exclusive">{L("Exclusive", "انحصاری")}</option><option value="non_exclusive">{L("Non-exclusive", "غیرانحصاری")}</option><option value="sole">{L("Sole license", "لایسنس انحصاری محدود")}</option></select></label>
          <label className="text-sm">{L("Internal deal owner", "مسئول داخلی مذاکره")}<input className={`${field} mt-1`} value={dealOwner} onChange={(e) => setDealOwner(e.target.value)} maxLength={160} /></label>
          <label className="text-sm">{L("Response / offer deadline", "مهلت پاسخ / پیشنهاد")}<input type="date" className={`${field} mt-1`} value={dealDeadline} onChange={(e) => setDealDeadline(e.target.value)} /></label>
        </div>
      </div>
      <div className={card}>
        <h5 className="font-semibold">{L("Commercial terms — entered values only", "شرایط تجاری — فقط مقادیر واردشده")}</h5>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm">{L("Currency", "واحد پول")}<select className={`${field} mt-1`} value={dealCurrency} onChange={(e) => setDealCurrency(e.target.value)}>{["USD","EUR","GBP","IRR","AED","CHF"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="text-sm">{L("Upfront payment", "پرداخت اولیه")}<input type="number" min="0" step="0.01" className={`${field} mt-1`} value={dealUpfront} onChange={(e) => setDealUpfront(e.target.value)} placeholder="—" /></label>
          <label className="text-sm">{L("Milestones total (entered)", "جمع پرداخت‌های مرحله‌ای")}<input type="number" min="0" step="0.01" className={`${field} mt-1`} value={dealMilestones} onChange={(e) => setDealMilestones(e.target.value)} placeholder="—" /></label>
          <label className="text-sm">{L("Royalty (%)", "رویالتی (درصد)")}<input type="number" min="0" max="100" step="0.01" className={`${field} mt-1`} value={dealRoyalty} onChange={(e) => setDealRoyalty(e.target.value)} placeholder="—" /></label>
        </div>
        <p className={`${sub} mt-2`}>{L("No currency conversion, deal valuation, probability weighting or implied enterprise value is calculated.", "تبدیل ارز، ارزش‌گذاری معامله، وزن‌دهی احتمالات یا ارزش ضمنی شرکت محاسبه نمی‌شود.")}</p>
      </div>
      <div className={card}>
        <h5 className="font-semibold">{L("Due diligence workstreams", "حوزه‌های ارزیابی موشکافانه")}</h5>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">{diligenceItems.map(([id,en,faLabel]) => <label key={id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-600 p-2 text-sm"><span>{L(en,faLabel)}</span><select className={`${field} max-w-36`} value={dealDiligence[id] || "not_assessed"} onChange={(e) => setDealDiligence((v) => ({...v,[id]:e.target.value}))}><option value="not_assessed">{L("Not assessed", "بررسی نشده")}</option><option value="in_progress">{L("In progress", "در حال بررسی")}</option><option value="evidence_identified">{L("Evidence identified", "شواهد شناسایی شد")}</option><option value="gap">{L("Gap / issue", "شکاف / مسئله")}</option><option value="not_applicable">{L("Not applicable", "نامرتبط")}</option></select></label>)}</div>
        <label className="mt-3 block text-sm">{L("Negotiation notes, conditions and open questions", "یادداشت مذاکره، شروط و پرسش‌های باز")}<textarea rows={3} maxLength={5000} className={`${field} mt-1`} value={dealNotes} onChange={(e) => setDealNotes(e.target.value)} /></label>
        <button type="button" className={`${btnP} mt-3`} disabled={!!busy || !dealDossier || dealPartner.trim().length < 2} onClick={saveDeal}>{busy === "deal-save" ? L("Saving opportunity…", "در حال ذخیره فرصت…") : L("Save opportunity as dossier version", "ذخیره فرصت در نسخه جدید پرونده")}</button>
        {dealMessage && <p role="status" className="mt-2 text-sm text-emerald-200">{dealMessage}</p>}
      </div>
      <div className={card}>
        <h5 className="font-semibold">{L("Recorded opportunities for this candidate", "فرصت‌های ثبت‌شده برای این کاندید")}</h5>
        {dealLoading ? <p className={sub}>{L("Loading…", "در حال بارگذاری…")}</p> : dealHistory.length === 0 ? <p className={`${sub} mt-2`}>{L("No opportunity records yet.", "هنوز فرصت همکاری ثبت نشده است.")}</p> :
          <ul className="mt-2 space-y-2">{dealHistory.map((entry: any, i: number) => <li key={i} className="rounded-lg border border-slate-600 p-3"><div className="flex flex-wrap justify-between gap-2 text-sm font-semibold"><span>{entry.data?.partner}</span><span>{String(entry.data?.status || "").replaceAll("_"," ")} · {entry.data?.deal_type?.replaceAll("_"," ")}</span></div><p className="mt-1 text-xs text-slate-300">{entry.data?.territory || L("Territory not entered", "قلمرو ثبت نشده")} · {entry.data?.currency || "—"} · {String(entry.data?.recorded_at || "").slice(0,10)}</p><p className="mt-1 text-xs text-slate-300">{L("Upfront", "پرداخت اولیه")}: {entry.data?.upfront == null ? "—" : Number(entry.data.upfront).toLocaleString()} · {L("Milestones", "مرحله‌ای")}: {entry.data?.milestone_total == null ? "—" : Number(entry.data.milestone_total).toLocaleString()} · {L("Royalty", "رویالتی")}: {entry.data?.royalty_percent == null ? "—" : `${entry.data.royalty_percent}%`}</p><p className={`${sub} mt-1`}>{L("Due diligence gaps / issues", "شکاف‌ها و مسائل ارزیابی")}: {Object.values(entry.data?.diligence || {}).filter((v: any) => v === "gap").length}</p></li>)}</ul>}
      </div>
      <p className="text-[11px] leading-5 text-amber-200">{L("This is an internal opportunity register, not a binding term sheet, valuation, legal opinion, FTO analysis, counterparty verification, sanctions clearance or investment recommendation. Validate IP, regulatory, tax, competition-law and contractual terms with qualified specialists before any transaction. Do not enter confidential deal terms unless your organization has approved this workspace for that data.", "این بخش دفتر داخلی فرصت‌هاست، نه ترم‌شیت الزام‌آور، ارزش‌گذاری، نظر حقوقی، تحلیل FTO، احراز طرف معامله، تأیید تحریم‌ها یا توصیه سرمایه‌گذاری. پیش از هر معامله، مالکیت فکری، رگولاتوری، مالیات، حقوق رقابت و شروط قراردادی را با متخصصان واجد صلاحیت بررسی کنید. اطلاعات محرمانه معامله را بدون تأیید سازمان برای استفاده از این فضا وارد نکنید.")}</p>
    </div>}

    {tab === 7 && !noOrg && <div className="space-y-3">
      <div className={card}>
        <h4 className="font-bold text-emerald-200">{L("Development cost & resource planner", "برنامه‌ریز هزینه و منابع توسعه")}</h4>
        <p className={sub}>{L("Record organization-supplied budget and actual spend by workstream. Each save creates an immutable dossier version with SHA-256 integrity tracking.", "بودجه و هزینه واقعی اعلام‌شده توسط سازمان را در هر حوزه ثبت کنید. هر ذخیره یک نسخه تغییرناپذیر با رهگیری یکپارچگی SHA-256 ایجاد می‌کند.")}</p>
        <label className="mt-3 block text-sm">{L("Candidate dossier", "پرونده کاندید دارویی")}
          <select className={`${field} mt-1`} value={resourceDossier} onChange={(e) => { setResourceDossier(e.target.value); setResourceMessage(""); }}><option value="">{L("Select dossier", "انتخاب پرونده")}</option>{list.map((d: any) => <option key={d.id} value={d.id}>{d.title} · v{d.latest_version}</option>)}</select>
        </label>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <label className="text-sm">{L("Currency", "واحد پول")}<select className={`${field} mt-1`} value={resourceCurrency} onChange={(e) => setResourceCurrency(e.target.value)}>{["USD","EUR","GBP","IRR","AED","CHF"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="text-sm">{L("Planned duration (months)", "مدت برنامه‌ریزی‌شده (ماه)")}<input type="number" min="1" max="240" className={`${field} mt-1`} value={resourceMonths} onChange={(e) => setResourceMonths(e.target.value)} /></label>
          <label className="text-sm">{L("Effort (FTE-months)", "نیروی انسانی (نفر-ماه)")}<input type="number" min="0" step="0.1" className={`${field} mt-1`} value={resourceFte} onChange={(e) => setResourceFte(e.target.value)} placeholder="e.g. 18.5" /></label>
        </div>
      </div>
      <div className={card}>
        <div className="flex items-center justify-between gap-2"><h5 className="font-semibold">{L("Workstream costs", "هزینه حوزه‌های کاری")}</h5><span className={sub}>{resourceCurrency}</span></div>
        <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[560px] text-start text-xs"><thead className="text-slate-400"><tr><th className="p-2">{L("Category", "حوزه")}</th><th className="p-2">{L("Budget", "بودجه")}</th><th className="p-2">{L("Actual spend", "هزینه واقعی")}</th></tr></thead>
          <tbody>{resourceCategories.map(([id,en,faLabel]) => <tr key={id} className="border-t border-slate-700"><th className="p-2 font-medium">{L(en,faLabel)}</th>
            {(["budget","actual"] as const).map((key) => <td key={key} className="p-2"><input aria-label={`${en} ${key}`} type="number" min="0" step="0.01" className={field} value={resourceCosts[id]?.[key] || ""} onChange={(e) => setResourceCosts((v) => ({...v,[id]:{...v[id],[key]:e.target.value}}))} placeholder="0.00" /></td>)}</tr>)}</tbody>
          <tfoot className="border-t border-slate-500 font-bold"><tr><td className="p-2">{L("Recorded totals", "جمع ثبت‌شده")}</td><td className="p-2 tabular-nums">{resourceTotal("budget").toLocaleString()}</td><td className="p-2 tabular-nums">{resourceTotal("actual").toLocaleString()}</td></tr></tfoot>
        </table></div>
        <label className="mt-3 block text-sm">{L("Assumptions, exclusions and source of estimates", "فرضیات، موارد خارج از محدوده و منبع برآورد")}<textarea rows={3} maxLength={4000} className={`${field} mt-1`} value={resourceAssumptions} onChange={(e) => setResourceAssumptions(e.target.value)} placeholder={L("e.g. vendor quote date, internal labor rates, tax and contingency assumptions…", "مثلاً تاریخ استعلام تأمین‌کننده، نرخ نیروی داخلی، مالیات و فرضیات ذخیره احتیاطی…")} /></label>
        <button type="button" className={`${btnP} mt-3`} disabled={!!busy || !resourceDossier} onClick={saveResourcePlan}>{busy === "resource-save" ? L("Saving version…", "در حال ذخیره نسخه…") : L("Save plan as new dossier version", "ذخیره برنامه در نسخه جدید پرونده")}</button>
        {resourceMessage && <p role="status" className="mt-2 text-sm text-emerald-200">{resourceMessage}</p>}
      </div>
      <div className={card}>
        <h5 className="font-semibold">{L("Saved plan history", "تاریخچه برنامه‌های ذخیره‌شده")}</h5>
        {resourceLoading ? <p className={sub}>{L("Loading…", "در حال بارگذاری…")}</p> : resourceHistory.length === 0 ? <p className={`${sub} mt-2`}>{L("No resource plan saved for this dossier yet.", "هنوز برنامه منابعی برای این پرونده ذخیره نشده است.")}</p> :
          <ul className="mt-2 space-y-2">{resourceHistory.map((entry: any, i: number) => <li key={i} className="rounded-lg border border-slate-600 p-3"><div className="flex flex-wrap justify-between gap-2 text-sm font-semibold"><span>{entry.title}</span><span>{entry.data?.currency || "—"} · {String(entry.data?.recorded_at || "").slice(0,10)}</span></div><p className="mt-1 text-xs text-slate-300">{L("Budget", "بودجه")}: {Number(entry.data?.total_budget || 0).toLocaleString()} · {L("Actual", "واقعی")}: {Number(entry.data?.total_actual || 0).toLocaleString()} · {L("Duration", "مدت")}: {entry.data?.duration_months ?? "—"} {L("months", "ماه")}</p></li>)}</ul>}
      </div>
      <p className="text-[11px] leading-5 text-amber-200">{L("All values are manually entered, not market prices or validated forecasts. Budget and actual totals are only additive within the selected currency; do not compare across currencies without a dated exchange-rate source. No automatic cost-of-goods, clinical-trial costing or probability-adjusted NPV is inferred.", "تمام مقادیر دستی وارد می‌شوند و قیمت بازار یا پیش‌بینی تأییدشده نیستند. جمع بودجه و هزینه فقط در همان واحد پول قابل جمع است؛ بدون منبع نرخ ارز تاریخ‌دار، ارزهای مختلف را مقایسه نکنید. هزینه ساخت، هزینه کارآزمایی یا NPV تعدیل‌شده با احتمال به‌صورت خودکار استنباط نمی‌شود.")}</p>
    </div>}

    {tab === 6 && !noOrg && <div className="space-y-3">
      <div className={card}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h4 className="font-bold text-emerald-200">{L("Candidate portfolio comparison", "مقایسه کاندیدهای دارویی")}</h4>
            <p className={sub}>{L("Compare saved R&D briefs side by side. Only fields actually captured in dossier versions are shown.", "پرونده‌های ذخیره‌شده را کنار هم مقایسه کنید. فقط فیلدهایی نمایش داده می‌شوند که واقعاً در نسخه پرونده ثبت شده‌اند.")}</p></div>
          <span className={sub}>{portfolioIds.length}/4</span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((d: any) => <label key={d.id} className="flex items-start gap-2 rounded-lg border border-slate-600 p-2 text-sm">
            <input type="checkbox" checked={portfolioIds.includes(d.id)} onChange={() => togglePortfolio(d.id)} disabled={!portfolioIds.includes(d.id) && portfolioIds.length >= 4} />
            <span className="min-w-0"><span className="block break-words font-medium">{d.title}</span><span className={sub}>v{d.latest_version} · {String(d.updated_at || "").slice(0,10)}</span></span>
          </label>)}
          {!list.length && !portfolioLoading && <p className={sub}>{L("No saved dossiers yet. Save R&D briefs from Molecular Design Studio to populate this comparison.", "هنوز پرونده‌ای ذخیره نشده است. برای مقایسه، ابتدا خلاصه‌های R&D را از استودیوی طراحی مولکولی ذخیره کنید.")}</p>}
        </div>
      </div>
      {portfolioError && <p role="alert" className="text-sm text-amber-200">{portfolioError}</p>}
      {portfolioLoading && <p className={sub}>{L("Loading portfolio records…", "در حال دریافت پرونده‌های سبد…")}</p>}
      {portfolioDetails.length > 0 && <div className="overflow-x-auto rounded-xl border border-slate-600">
        <table className="w-full min-w-[760px] text-start text-xs">
          <thead className="bg-[#0c182a]"><tr><th className="p-3">{L("Comparison field", "شاخص مقایسه")}</th>{portfolioDetails.map((d: any) => <th key={d.id} className="p-3 text-cyan-100">{d.title}</th>)}</tr></thead>
          <tbody>
            {[
              [L("Indication", "اندیکاسیون"), (d: any) => portfolioBrief(d).tpp.indication],
              [L("Development stage", "مرحله توسعه"), (d: any) => portfolioBrief(d).tpp.stage],
              [L("Route", "راه تجویز"), (d: any) => portfolioBrief(d).tpp.route],
              [L("Dosage form", "شکل دارویی"), (d: any) => portfolioBrief(d).tpp.dosageForm],
              [L("Target population", "جمعیت هدف"), (d: any) => portfolioBrief(d).tpp.population],
              [L("Comparator / standard of care", "درمان مقایسه‌ای / استاندارد مراقبت"), (d: any) => portfolioBrief(d).tpp.comparator],
              [L("Differentiation hypothesis", "فرضیه تمایز محصول"), (d: any) => portfolioBrief(d).tpp.differentiation],
              [L("Next experiment", "آزمایش بعدی"), (d: any) => portfolioBrief(d).tpp.nextExperiment],
              [L("Reviewed workstreams", "حوزه‌های بررسی‌شده"), (d: any) => portfolioBrief(d).reviewed.length ? portfolioBrief(d).reviewed.length + "/9" : "—"],
              [L("Evidence gaps recorded", "شکاف‌های شواهد ثبت‌شده"), (d: any) => Object.values(portfolioBrief(d).evidence).filter((v: any) => v === "evidence_gap").length || "—"],
              [L("Clinical trial records in saved snapshot", "رکورد کارآزمایی در snapshot ذخیره‌شده"), (d: any) => portfolioBrief(d).trialCount ?? "—"],
              [L("Publication records in saved snapshot", "رکورد مقاله در snapshot ذخیره‌شده"), (d: any) => portfolioBrief(d).publicationCount ?? "—"],
              [L("Latest review outcome", "آخرین نتیجه بازبینی"), (d: any) => portfolioBrief(d).reviews[0]?.status || L("No review", "بدون بازبینی")],
              [L("Version integrity", "یکپارچگی نسخه"), (d: any) => d.latest?.integrity_ok ? "SHA-256 OK" : d.latest ? "CHECK REQUIRED" : "—"],
            ].map(([label, getter]: any, i) => <tr key={i} className="border-t border-slate-700 align-top"><th className="w-48 p-3 text-slate-300">{label}</th>{portfolioDetails.map((d: any) => <td key={d.id} className="max-w-64 whitespace-pre-wrap break-words p-3 text-slate-100">{String(getter(d) || "—")}</td>)}</tr>)}
          </tbody>
        </table>
      </div>}
      <p className="text-[11px] leading-5 text-amber-200">{L("Portfolio comparison is a structured review aid, not a ranking, scientific risk score, efficacy or safety assessment, FTO opinion, clinical-readiness determination or investment recommendation. Evidence counts refer only to the saved snapshot and may be stale; refresh or re-save the dossier after new research.", "این مقایسه ابزار ساختاریافته بازبینی است، نه رتبه‌بندی، امتیاز ریسک علمی، ارزیابی اثربخشی یا ایمنی، نظر حقوقی FTO، تعیین آمادگی بالینی یا توصیه سرمایه‌گذاری. تعداد شواهد فقط به snapshot ذخیره‌شده مربوط است و ممکن است قدیمی باشد؛ پس از پژوهش جدید پرونده را به‌روزرسانی و دوباره ذخیره کنید.")}</p>
    </div>}

    {tab === 4 && !noOrg && <div className="space-y-3">
      <div className={card}>
        <h4 className="font-bold text-emerald-200">{L("Assign a cross-functional R&D action", "تخصیص اقدام بین‌رشته‌ای تحقیق و توسعه")}</h4>
        <p className={sub}>{L("Assign work to an organization member, set a due date and priority, and link it to a dossier. All changes are recorded in the organization audit trail.", "کار را به یکی از اعضای سازمان تخصیص دهید، مهلت و اولویت تعیین کنید و به پرونده پیوند دهید. همه تغییرات در ردپای ممیزی سازمان ثبت می‌شوند.")}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="text-sm sm:col-span-2">{L("Action title", "عنوان اقدام")}<input className={`${field} mt-1`} value={actionTitle} onChange={(e) => setActionTitle(e.target.value)} maxLength={180} /></label>
          <label className="text-sm sm:col-span-2">{L("Description / expected deliverable", "شرح / خروجی مورد انتظار")}<textarea rows={2} className={`${field} mt-1`} value={actionDescription} onChange={(e) => setActionDescription(e.target.value)} maxLength={3000} /></label>
          <label className="text-sm">{L("Assignee", "مسئول اقدام")}<select className={`${field} mt-1`} value={actionAssignee} onChange={(e) => setActionAssignee(e.target.value)}><option value="">{L("Select a member", "انتخاب عضو")}</option>{members.map((m: any) => <option key={m.user_id} value={m.user_id}>{m.email} · {m.role}</option>)}</select></label>
          <label className="text-sm">{L("Linked dossier (optional)", "پرونده مرتبط (اختیاری)")}<select className={`${field} mt-1`} value={actionDossier} onChange={(e) => setActionDossier(e.target.value)}><option value="">{L("No dossier link", "بدون پیوند پرونده")}</option>{list.map((d: any) => <option key={d.id} value={d.id}>{d.title}</option>)}</select></label>
          <label className="text-sm">{L("Due date", "مهلت انجام")}<input type="date" className={`${field} mt-1`} value={actionDue} onChange={(e) => setActionDue(e.target.value)} /></label>
          <label className="text-sm">{L("Priority", "اولویت")}<select className={`${field} mt-1`} value={actionPriority} onChange={(e) => setActionPriority(e.target.value)}><option value="low">{L("Low", "کم")}</option><option value="normal">{L("Normal", "عادی")}</option><option value="high">{L("High", "زیاد")}</option><option value="critical">{L("Critical", "بحرانی")}</option></select></label>
        </div>
        <button type="button" className={`${btnP} mt-3`} disabled={!!busy || actionTitle.trim().length < 3 || !actionAssignee} onClick={createAction}>{busy === "action-create" ? L("Assigning…", "در حال تخصیص…") : L("Assign action", "تخصیص اقدام")}</button>
      </div>
      <div className={card}>
        <div className="flex items-center justify-between gap-2"><h4 className="font-bold text-emerald-200">{L("Organization action register", "دفتر اقدامات سازمان")}</h4><button type="button" className={btnG} disabled={!!busy} onClick={() => void run("actions-refresh", loadActions)}>{L("Refresh", "تازه‌سازی")}</button></div>
        {actions.length === 0 ? <p className={`${sub} mt-2`}>{L("No actions assigned yet.", "هنوز اقدامی تخصیص داده نشده است.")}</p> :
          <ul className="mt-3 space-y-2">{actions.map((a: any) => <li key={a.id} className="rounded-lg border border-slate-600 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0 flex-1"><p className="font-semibold">{a.title}</p><p className={sub}>{a.description || "—"}</p></div><span className={`text-xs font-semibold ${actionStatus(a.status)}`}>{a.status.replace("_", " ")}</span></div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300"><span>{L("Assignee", "مسئول")}: {members.find((m: any) => m.user_id === a.assignee_id)?.email || `#${a.assignee_id}`}</span><span>{L("Priority", "اولویت")}: {a.priority}</span><span>{L("Due", "مهلت")}: {a.due_date || "—"}</span><span>{L("Created", "ایجاد")}: {String(a.created_at || "").slice(0, 10)}</span></div>
            <div className="mt-2 flex flex-wrap items-center gap-2"><label className="text-xs">{L("Update status", "تغییر وضعیت")}<select aria-label={L("Action status", "وضعیت اقدام")} className={`${field} mt-1 min-w-40`} value={a.status} disabled={!!busy} onChange={(e) => void updateAction(a.id, e.target.value)}><option value="open">{L("Open", "باز")}</option><option value="in_progress">{L("In progress", "در حال انجام")}</option><option value="blocked">{L("Blocked", "متوقف")}</option><option value="completed">{L("Completed", "تکمیل‌شده")}</option><option value="cancelled">{L("Cancelled", "لغوشده")}</option></select></label></div>
          </li>)}</ul>}
      </div>
    </div>}

    {tab === 3 && <div className="space-y-3">
      <div className={card}><div className="flex flex-wrap items-center justify-between gap-3"><div><h4 className="font-bold text-emerald-200">{L("Private mode", "حالت خصوصی")}</h4>
        <p className={sub}>{L("When on, tools that send data to external services (IEDB, UniProt, g:Profiler, STRING, NCBI, Ensembl, ClinicalTrials.gov) are refused for your account. Local calculations keep working.",
          "وقتی روشن باشد، ابزارهایی که داده را به سرویس‌های بیرونی می‌فرستند (IEDB، UniProt، g:Profiler، STRING، NCBI، Ensembl، ClinicalTrials.gov) برای حساب شما رد می‌شوند. محاسبات محلی کار می‌کنند.")}</p></div>
        <button type="button" className={priv ? btnP : btnG} disabled={!!busy || priv === null} aria-pressed={!!priv} onClick={togglePriv}>{priv ? L("On — turn off", "روشن — خاموش کن") : L("Off — turn on", "خاموش — روشن کن")}</button></div></div>
      <div className={card}><div className="flex items-center justify-between"><h4 className="font-bold text-emerald-200">{L("Data egress ledger", "دفتر خروج داده")}</h4><button type="button" className={btnG} disabled={!!busy} onClick={loadPriv}>{L("Refresh", "تازه‌سازی")}</button></div>
        {ledger && <><p className={sub}>{ledger.note}</p>{ledger.items.length === 0 ? <p className="mt-2 text-sm text-slate-300">{L("No external calls recorded yet.", "هنوز تماس بیرونی ثبت نشده است.")}</p> :
          <div className="mt-2 overflow-x-auto"><table className="w-full text-start text-xs" dir="ltr"><thead className="text-slate-400"><tr><th className="p-1 text-start">Time</th><th className="p-1 text-start">Provider</th><th className="p-1 text-start">Operation</th><th className="p-1 text-start">Payload SHA-256</th><th className="p-1 text-start">Bytes</th><th className="p-1 text-start">Status</th></tr></thead>
            <tbody>{ledger.items.map((e: any) => <tr key={e.id} className="border-t border-slate-700"><td className="p-1">{String(e.created_at).slice(0, 19)}</td><td className="p-1">{e.provider}</td><td className="p-1">{e.operation}</td><td className="p-1 font-mono">{e.payload_sha256.slice(0, 12)}…</td><td className="p-1">{e.payload_bytes}</td><td className="p-1">{e.status}</td></tr>)}</tbody></table></div>}</>}</div>
    </div>}

    {tab === 9 && !noOrg && <div className="space-y-3">
      <div className={card}>
        <h4 className="font-bold text-emerald-200">{L("Due diligence document register", "دفتر ثبت اسناد ارزیابی موشکافانه")}</h4>
        <p className={sub}>{L("Track document metadata, review state, ownership and references for a candidate. Entries are stored as immutable dossier versions.", "فراداده اسناد، وضعیت بازبینی، مالکیت و مراجع را برای هر کاندید پیگیری کنید. سوابق در نسخه‌های تغییرناپذیر پرونده ذخیره می‌شوند.")}</p>
        <label className="mt-3 block text-sm">{L("Candidate dossier", "پرونده کاندید")}<select className={`${field} mt-1`} value={roomDossier} onChange={(e) => setRoomDossier(e.target.value)}><option value="">{L("Select dossier", "انتخاب پرونده")}</option>{list.map((d: any) => <option key={d.id} value={d.id}>{d.title} · v{d.latest_version}</option>)}</select></label>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm">{L("Document title", "عنوان سند")}<input className={`${field} mt-1`} value={roomTitle} onChange={(e) => setRoomTitle(e.target.value)} maxLength={160}/></label>
          <label className="text-sm">{L("Category", "دسته")}<select className={`${field} mt-1`} value={roomCategory} onChange={(e) => setRoomCategory(e.target.value)}>{roomCategories.map(([id,en,faLabel]) => <option key={id} value={id}>{L(en,faLabel)}</option>)}</select></label>
          <label className="text-sm">{L("Document owner", "مالک سند")}<input className={`${field} mt-1`} value={roomOwner} onChange={(e) => setRoomOwner(e.target.value)} maxLength={160}/></label>
          <label className="text-sm">{L("Confidentiality", "سطح محرمانگی")}<select className={`${field} mt-1`} value={roomConfidentiality} onChange={(e) => setRoomConfidentiality(e.target.value)}><option value="internal">{L("Internal", "داخلی")}</option><option value="confidential">{L("Confidential", "محرمانه")}</option><option value="partner_shareable">{L("Partner-shareable (authorization required)", "قابل اشتراک با شریک (با مجوز)")}</option></select></label>
          <label className="text-sm">{L("Document status", "وضعیت سند")}<select className={`${field} mt-1`} value={roomStatus} onChange={(e) => setRoomStatus(e.target.value)}><option value="not_prepared">{L("Not prepared", "تهیه نشده")}</option><option value="draft">{L("Draft", "پیش‌نویس")}</option><option value="internal_review">{L("Internal review", "بازبینی داخلی")}</option><option value="approved_for_sharing">{L("Approved for sharing", "تأیید برای اشتراک")}</option><option value="shared">{L("Shared", "به‌اشتراک‌گذاشته‌شده")}</option><option value="superseded">{L("Superseded", "منسوخ / جایگزین‌شده")}</option><option value="restricted">{L("Restricted", "محدود")}</option></select></label>
          <label className="text-sm">{L("Document version", "نسخه سند")}<input className={`${field} mt-1`} value={roomVersion} onChange={(e) => setRoomVersion(e.target.value)} maxLength={40}/></label>
          <label className="text-sm">{L("Reviewer", "بازبین")}<input className={`${field} mt-1`} value={roomReviewer} onChange={(e) => setRoomReviewer(e.target.value)} maxLength={160}/></label>
          <label className="text-sm">{L("Review / expiry date", "تاریخ بازبینی / انقضا")}<input type="date" className={`${field} mt-1`} value={roomExpiry} onChange={(e) => setRoomExpiry(e.target.value)}/></label>
          <label className="text-sm sm:col-span-2">{L("Document reference (URL or internal ID)", "مرجع سند (لینک یا شناسه داخلی)")}<input className={`${field} mt-1`} value={roomReference} onChange={(e) => setRoomReference(e.target.value)} maxLength={300}/></label>
          <label className="text-sm sm:col-span-3">{L("Reviewer note / change summary", "یادداشت بازبین / خلاصه تغییر")}<textarea rows={2} className={`${field} mt-1`} value={roomNote} onChange={(e) => setRoomNote(e.target.value)} maxLength={3000}/></label>
        </div>
        <button type="button" className={`${btnP} mt-3`} disabled={!!busy || !roomDossier || roomTitle.trim().length < 2} onClick={addRoomDocument}>{L("Add document record", "افزودن سابقه سند")}</button>
      </div>
      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h5 className="font-semibold">{L("Secure document vault", "خزانه امن اسناد")}</h5>
          <span className="rounded-full border border-slate-500 px-2 py-1 text-xs">{vaultConfigured ? L("Storage configured", "ذخیره‌سازی پیکربندی شده") : L("Storage not configured", "ذخیره‌سازی پیکربندی نشده")}</span>
        </div>
        <p className={sub}>{L("Private S3-compatible storage, organization-scoped access and 120-second signed download links. Maximum file size: 25 MB. Allowed: PDF, DOCX, XLSX, CSV and TXT.", "ذخیره‌سازی خصوصی سازگار با S3، دسترسی محدود به سازمان و لینک دانلود امضاشده ۱۲۰ ثانیه‌ای. حداکثر حجم: ۲۵ مگابایت. فرمت‌ها: PDF، DOCX، XLSX، CSV و TXT.")}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input type="file" accept=".pdf,.docx,.xlsx,.csv,.txt" className={field} onChange={(e) => setVaultFile(e.target.files?.[0] || null)} disabled={!vaultConfigured || !!busy}/>
          <select className={field} value={vaultConfidentiality} onChange={(e) => setVaultConfidentiality(e.target.value)} disabled={!vaultConfigured || !!busy}>
            <option value="internal">{L("Internal", "داخلی")}</option><option value="confidential">{L("Confidential — writers only", "محرمانه — فقط نقش‌های نویسنده")}</option>
          </select>
          <button type="button" className={btnP} onClick={uploadVaultFile} disabled={!vaultConfigured || !vaultFile || !!busy}>{L("Upload file", "بارگذاری فایل")}</button>
        </div>
        {!vaultConfigured && <p className="mt-2 text-xs text-amber-200">{L("Upload is disabled until the backend storage bucket, credentials and private-bucket acknowledgement are configured. No file is sent to public storage.", "بارگذاری تا زمان پیکربندی باکت، اعتبارنامه‌ها و تأیید خصوصی‌بودن باکت در بک‌اند غیرفعال است. هیچ فایلی به فضای عمومی ارسال نمی‌شود.")}</p>}
        {vaultFiles.length === 0 ? <p className={sub + " mt-3"}>{L("No uploaded files for this dossier.", "فایلی برای این پرونده بارگذاری نشده است.")}</p> :
          <div className="mt-3 space-y-2">{vaultFiles.map((file: any) => <div key={file.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-600 p-3 text-xs">
            <div className="min-w-0"><p className="break-all font-semibold">{file.filename}</p><p className={sub}>{(file.size_bytes / 1024 / 1024).toFixed(2)} MB · {file.confidentiality} · SHA-256 {file.sha256.slice(0,12)}…</p></div>
            <div className="flex gap-2"><button type="button" className={btnG} disabled={!!busy} onClick={() => downloadVaultFile(file.id)}>{L("Temporary download", "دانلود موقت")}</button><button type="button" className={btnG} disabled={!!busy} onClick={() => deleteVaultFile(file.id)}>{L("Delete", "حذف")}</button></div>
          </div>)}</div>}
        <p className="mt-3 text-[11px] text-amber-200">{L("The bucket must be configured as private in the storage provider. Confidential files require a writer role; other files require organization membership. External partner access is managed in the Partner access tab; only individually granted files are available to invited partners.", "باکت باید در ارائه‌دهنده ذخیره‌سازی خصوصی تنظیم شود. فایل محرمانه به نقش نویسنده و سایر فایل‌ها به عضویت سازمان نیاز دارند. دسترسی شریک خارجی از زبانه «دسترسی شرکا» مدیریت می‌شود؛ شریک فقط فایل‌هایی را می‌بیند که جداگانه برای او مجاز شده‌اند.")}</p>
      </div>

      {roomMessage && <p role="status" className="text-sm text-emerald-300">{roomMessage}</p>}
      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h5 className="font-semibold">{L("Document register & readiness snapshot", "دفتر اسناد و نمای وضعیت مستندات")}</h5><span className={sub}>{roomDocs.length} {L("records", "سابقه")}</span></div>
        <div className="mt-2 flex flex-wrap gap-2">{Object.entries(roomCounts).map(([k,v]) => <span key={k} className="rounded-full border border-slate-600 px-2 py-1 text-xs">{k.replaceAll("_"," ")} · {v}</span>)}</div>
        {roomLoading ? <p className={sub}>{L("Loading…", "در حال بارگذاری…")}</p> : roomDocs.length === 0 ? <p className={`${sub} mt-2`}>{L("No document metadata recorded for this dossier.", "فراداده سندی برای این پرونده ثبت نشده است.")}</p> :
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[780px] text-start text-xs"><thead className="text-slate-400"><tr><th className="p-2">{L("Document", "سند")}</th><th className="p-2">{L("Category", "دسته")}</th><th className="p-2">{L("Owner / reviewer", "مالک / بازبین")}</th><th className="p-2">{L("Status", "وضعیت")}</th><th className="p-2">{L("Confidentiality", "محرمانگی")}</th><th className="p-2">{L("Version / date", "نسخه / تاریخ")}</th><th className="p-2">{L("Reference", "مرجع")}</th></tr></thead>
            <tbody>{roomDocs.map((d: any,i: number) => <tr key={i} className="border-t border-slate-700 align-top"><td className="p-2 font-medium">{d.title}</td><td className="p-2">{d.data.category}</td><td className="p-2">{d.data.owner || "—"} / {d.data.reviewer || "—"}</td><td className="p-2">{d.data.status}</td><td className="p-2">{d.data.confidentiality}</td><td className="p-2">{d.data.document_version} · {d.data.review_or_expiry_date || "—"}</td><td className="p-2 break-all">{/^https?:\/\//i.test(d.data.reference || "") ? <a href={d.data.reference} target="_blank" rel="noreferrer" className="text-emerald-200 underline">{L("Open reference", "بازکردن مرجع")}</a> : d.data.reference || "—"}</td></tr>)}</tbody></table></div>}
        <p className="mt-3 text-[11px] text-amber-200">{L("Readiness snapshot is a count of manually registered statuses only. It is not a completeness score, quality approval, GxP validation or authorization to disclose documents.", "نمای آمادگی فقط شمارش وضعیت‌های دستی ثبت‌شده است؛ امتیاز کامل‌بودن، تأیید کیفیت، اعتبارسنجی GxP یا مجوز افشای اسناد نیست.")}</p>
      </div>
      <div className={card}>
        <h5 className="font-semibold">{L("Partner Q&A log (internal)", "دفتر پرسش و پاسخ شریک (داخلی)")}</h5>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <label className="text-sm sm:col-span-2">{L("Question", "پرسش")}<textarea rows={2} className={`${field} mt-1`} value={roomQuestion} onChange={(e) => setRoomQuestion(e.target.value)} maxLength={4000}/></label>
          <label className="text-sm sm:col-span-2">{L("Proposed / approved answer", "پاسخ پیشنهادی / تأییدشده")}<textarea rows={2} className={`${field} mt-1`} value={roomAnswer} onChange={(e) => setRoomAnswer(e.target.value)} maxLength={4000}/></label>
          <label className="text-sm">{L("Internal owner", "مسئول داخلی")}<input className={`${field} mt-1`} value={roomQaOwner} onChange={(e) => setRoomQaOwner(e.target.value)} maxLength={160}/></label>
          <label className="text-sm">{L("Status", "وضعیت")}<select className={`${field} mt-1`} value={roomQaStatus} onChange={(e) => setRoomQaStatus(e.target.value)}><option value="open">{L("Open", "باز")}</option><option value="draft_answer">{L("Draft answer", "پاسخ پیش‌نویس")}</option><option value="internal_approval">{L("Internal approval", "تأیید داخلی")}</option><option value="approved">{L("Approved", "تأییدشده")}</option><option value="sent_externally">{L("Sent externally (manual record)", "ارسال بیرونی (ثبت دستی)")}</option><option value="closed">{L("Closed", "بسته")}</option></select></label>
        </div>
        <button type="button" className={`${btnP} mt-3`} disabled={!!busy || !roomDossier || roomQuestion.trim().length < 5} onClick={addRoomQuestion}>{L("Save Q&A record", "ذخیره سابقه پرسش و پاسخ")}</button>
        {roomQuestions.length === 0 ? <p className={`${sub} mt-3`}>{L("No Q&A entries recorded.", "هنوز پرسش و پاسخی ثبت نشده است.")}</p> :
          <ul className="mt-3 space-y-2">{roomQuestions.map((q: any,i: number) => <li key={i} className="rounded-lg border border-slate-600 p-3 text-sm"><p className="font-semibold">{q.data.question}</p><p className="mt-1 whitespace-pre-wrap text-slate-300">{q.data.answer || L("No answer recorded.", "پاسخی ثبت نشده است.")}</p><p className={sub}>{q.data.owner || "—"} · {q.data.status} · {String(q.data.recorded_at || "").slice(0,10)}</p></li>)}</ul>}
        <p className="mt-2 text-[11px] text-amber-200">{L("This is an internal log only. It does not send questions or answers to partners and does not provide external portal access.", "این فقط دفتر ثبت داخلی است؛ پرسش یا پاسخی برای شرکا ارسال نمی‌کند و دسترسی پورتال خارجی فراهم نمی‌کند.")}</p>
      </div>
    </div>}

    {tab === 10 && !noOrg && <div className="space-y-3">
      <div className={card}>
        <h4 className="font-bold text-emerald-200">{L("External partner access control", "کنترل دسترسی شرکای بیرونی")}</h4>
        <p className={sub}>{L("Invite a collaborator to one dossier, then grant only approved individual vault files. External partners never become organization members and do not receive access to internal dashboards or other dossiers.", "همکار بیرونی را به یک پرونده دعوت کنید و سپس فقط فایل‌های تأییدشده را جداگانه مجاز کنید. شریک بیرونی عضو سازمان نمی‌شود و به داشبوردهای داخلی یا پرونده‌های دیگر دسترسی نمی‌گیرد.")}</p>
      </div>
      <PharmaPartnerAdminPanel call={call} orgId={orgId || ""} lang={lang} />
      <p className="text-[11px] leading-5 text-amber-200">{L("Operational prerequisites: configure verified transactional email and a private S3-compatible bucket in the backend environment. Previously issued signed download links remain usable until their 120-second expiry, even after revocation.", "پیش‌نیاز عملیاتی: ایمیل تراکنشی تأییدشده و باکت خصوصی سازگار با S3 را در محیط بک‌اند پیکربندی کنید. لینک‌های دانلود صادرشده قبلی حتی پس از لغو مجوز تا پایان اعتبار ۱۲۰ ثانیه‌ای قابل استفاده می‌مانند.")}</p>
    </div>}

  </section>;
}

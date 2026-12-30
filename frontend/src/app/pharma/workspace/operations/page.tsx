"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type Org = { id: string; name: string; role: string };
type Member = { user_id: number; role: string; email: string };
type Action = { id: string; title: string; description?: string; assignee_id: number; priority: string; status: string; due_date?: string | null };
type Dossier = { id: string; title: string; latest_version: number; updated_at?: string };
type Notification = { id: string; kind: string; title: string; body: string; is_read: boolean; created_at: string; entity_type?: string; entity_id?: string };
type Dashboard = { dossiers?: { total: number }; actions?: { total: number; overdue: number; by_status: Record<string, number> }; reviews?: { total: number; pending: number; approved: number; changes_requested: number } };

export default function PharmaOperationsPage() {
  const [lang, setLang] = useState<"fa" | "en">("fa");
  const [token, setToken] = useState("");
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [orgId, setOrgId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [actions, setActions] = useState<Action[]>([]);
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard>({});
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignee, setAssignee] = useState("");
  const [priority, setPriority] = useState("normal");
  const [dueDate, setDueDate] = useState("");
  const [dossierTitle, setDossierTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fa = lang === "fa";
  const headers = useCallback(() => ({ "Content-Type": "application/json", Authorization: `Bearer ${token}` }), [token]);
  const selectedOrg = useMemo(() => orgs.find(o => o.id === orgId), [orgs, orgId]);

  const load = useCallback(async (id: string, auth: string) => {
    const h = { Authorization: `Bearer ${auth}` };
    const [ar, dr, mr, br, nr] = await Promise.all([
      fetch(`${API}/pharma/organizations/${id}/actions`, { headers: h, cache: "no-store" }),
      fetch(`${API}/pharma/organizations/${id}/dossiers`, { headers: h, cache: "no-store" }),
      fetch(`${API}/pharma/organizations/${id}/members`, { headers: h, cache: "no-store" }),
      fetch(`${API}/pharma/organizations/${id}/dashboard`, { headers: h, cache: "no-store" }),
      fetch(`${API}/pharma/organizations/${id}/notifications?limit=30`, { headers: h, cache: "no-store" }),
    ]);
    const [a, d, m, b, n] = await Promise.all([ar.json(), dr.json(), mr.json(), br.json(), nr.json()]);
    for (const [res, data] of [[ar,a],[dr,d],[mr,m],[br,b],[nr,n]] as const) {
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : (fa ? "دریافت اطلاعات ناموفق بود." : "Could not load operations."));
    }
    setActions(Array.isArray(a.items) ? a.items : []);
    setDossiers(Array.isArray(d.items) ? d.items : []);
    setMembers(Array.isArray(m.items) ? m.items : []);
    setDashboard(b || {});
    setNotifications(Array.isArray(n.items) ? n.items : []);
    setUnreadCount(Number(n.unread_count || 0));
    setAssignee(current => current || String((m.items || []).find((x: Member) => ["owner","admin","researcher"].includes(x.role))?.user_id || ""));
  }, [fa]);

  useEffect(() => {
    const sync = () => { try { setLang(window.location.pathname === "/fa" || window.location.pathname.startsWith("/fa/") ? "fa" : "en"); } catch { setLang("fa"); } };
    sync(); window.addEventListener("bioaiflow:language-change", sync);
    const auth = window.sessionStorage.getItem("token") || "";
    setToken(auth);
    const params = new URLSearchParams(window.location.search);
    const requestedOrg = params.get("organization") || "";
    if (!auth) { setLoading(false); return () => window.removeEventListener("bioaiflow:language-change", sync); }
    fetch(`${API}/pharma/organizations`, { headers: { Authorization: `Bearer ${auth}` }, cache: "no-store" })
      .then(async res => { const data = await res.json(); if (!res.ok) throw new Error(data.detail || "Could not load organizations."); const items = Array.isArray(data.items) ? data.items : []; setOrgs(items); const chosen = items.find((o: Org) => o.id === requestedOrg) || items[0]; if (chosen) setOrgId(chosen.id); else setLoading(false); })
      .catch(e => { setError(e instanceof Error ? e.message : "Error"); setLoading(false); });
    return () => window.removeEventListener("bioaiflow:language-change", sync);
  }, []);

  useEffect(() => {
    if (!token || !orgId) return;
    let active = true;
    setLoading(true); setError("");
    load(orgId, token).catch(e => { if (active) setError(e instanceof Error ? e.message : "Error"); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, orgId, load]);

  async function markNotificationRead(item: Notification) {
    try {
      const res = await fetch(`${API}/pharma/organizations/${orgId}/notifications/${item.id}/read`, { method: "POST", headers: headers() });
      if (!res.ok) throw new Error(fa ? "ثبت وضعیت اعلان ناموفق بود." : "Could not update notification.");
      setNotifications(current => current.map(n => n.id === item.id ? { ...n, is_read: true } : n));
      setUnreadCount(current => Math.max(0, current - (item.is_read ? 0 : 1)));
    } catch (e) { setError(e instanceof Error ? e.message : "Error"); }
  }

  async function markAllNotificationsRead() {
    try {
      const res = await fetch(`${API}/pharma/organizations/${orgId}/notifications/read-all`, { method: "POST", headers: headers() });
      if (!res.ok) throw new Error(fa ? "ثبت وضعیت اعلان‌ها ناموفق بود." : "Could not update notifications.");
      setNotifications(current => current.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) { setError(e instanceof Error ? e.message : "Error"); }
  }

  async function createAction(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!orgId || !assignee) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const res = await fetch(`${API}/pharma/organizations/${orgId}/actions`, { method: "POST", headers: headers(), body: JSON.stringify({ title, description, assignee_user_id: Number(assignee), priority, due_date: dueDate || null }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.detail || "Could not create task.");
      setTitle(""); setDescription(""); setDueDate(""); setNotice(fa ? "وظیفه به فضای سازمانی اضافه شد." : "Task added to the organization workspace.");
      await load(orgId, token);
    } catch (e) { setError(e instanceof Error ? e.message : "Error"); } finally { setBusy(false); }
  }

  async function updateStatus(item: Action, status: string) {
    setError(""); setNotice("");
    try {
      const res = await fetch(`${API}/pharma/organizations/${orgId}/actions/${item.id}`, { method: "PATCH", headers: headers(), body: JSON.stringify({ status }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.detail || "Could not update task.");
      setNotice(fa ? "وضعیت وظیفه به‌روزرسانی شد." : "Task status updated.");
      await load(orgId, token);
    } catch (e) { setError(e instanceof Error ? e.message : "Error"); }
  }

  async function createDossier(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!orgId || dossierTitle.trim().length < 2) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const res = await fetch(`${API}/pharma/organizations/${orgId}/dossiers`, { method: "POST", headers: headers(), body: JSON.stringify({ title: dossierTitle.trim(), sections: [{ kind: "note", title: fa ? "هدف و دامنه" : "Purpose and scope", text: "", data: {} }], note: fa ? "نسخه اولیه" : "Initial version" }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.detail || "Could not create dossier.");
      setDossierTitle(""); setNotice(fa ? "پرونده پژوهشی ایجاد شد." : "Research dossier created.");
      await load(orgId, token);
    } catch (e) { setError(e instanceof Error ? e.message : "Error"); } finally { setBusy(false); }
  }

  const statusLabel = (s: string) => ({ open: fa ? "باز" : "Open", in_progress: fa ? "در حال انجام" : "In progress", blocked: fa ? "متوقف" : "Blocked", completed: fa ? "تکمیل‌شده" : "Completed", cancelled: fa ? "لغوشده" : "Cancelled" } as Record<string,string>)[s] || s;
  const priorityLabel = (s: string) => ({ low: fa ? "کم" : "Low", normal: fa ? "عادی" : "Normal", high: fa ? "زیاد" : "High", critical: fa ? "بحرانی" : "Critical" } as Record<string,string>)[s] || s;

  if (!token && !loading) return <main className="min-h-screen bg-[#f5f8f7] p-8" dir={fa ? "rtl" : "ltr"}><div className="mx-auto max-w-3xl rounded-3xl bg-white p-8"><h1 className="text-2xl font-black">{fa ? "ابتدا وارد BioAIFlow شوید" : "Sign in to BioAIFlow first"}</h1><Link className="mt-5 inline-block rounded-xl bg-[#102b3b] px-5 py-3 text-white" href="/login">{fa ? "ورود / ثبت‌نام" : "Sign in / Register"}</Link></div></main>;

  return <main dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#f5f8f7] px-4 py-8 text-slate-800 md:px-8">
    <div className="mx-auto max-w-6xl space-y-6">
      <nav className="flex flex-wrap items-center gap-3 text-xs text-slate-500"><Link href="/pharma/workspace">فضای سازمانی</Link> / {fa ? "عملیات و پیگیری" : "Operations"} <Link className="font-bold text-teal-800" href="/pharma/workspace/reviews">{fa ? "بازبینی علمی و تاریخچه" : "Scientific review & history"}</Link></nav>
      <header className="rounded-3xl bg-[#102b3b] p-7 text-white md:p-9">
        <p className="text-xs font-bold tracking-[.2em] text-teal-300">PHARMA R&D OPERATIONS</p>
        <h1 className="mt-3 text-3xl font-black">{fa ? "مدیریت عملیات پژوهشی" : "Research operations management"}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-200">{fa ? "وظایف تیم، پرونده‌های پژوهشی، بازبینی علمی و پیشرفت کار را در یک فضای سازمانی دنبال کنید." : "Track team tasks, research dossiers, scientific reviews and delivery progress in one organization workspace."}</p>
      </header>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <label className="text-sm font-bold">{fa ? "سازمان فعال" : "Active organization"}<select value={orgId} onChange={e => setOrgId(e.target.value)} className="ms-3 min-w-48 rounded-xl border border-slate-200 px-3 py-2">{orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
        <span className="text-xs text-slate-500">{selectedOrg?.role || ""}</span>
        <Link href="/pharma/workspace" className="text-sm font-bold text-teal-800">{fa ? "بازگشت به فضای سازمانی" : "Back to organization workspace"}</Link>
      </section>
      {loading ? <p className="rounded-2xl bg-white p-6 text-slate-500">{fa ? "در حال بارگذاری…" : "Loading…"}</p> : <>
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black">{fa ? "صندوق اعلان‌های سازمانی" : "Organization notifications"} <span className="ms-2 rounded-full bg-teal-50 px-2 py-1 text-xs text-teal-800">{unreadCount} {fa ? "خوانده‌نشده" : "unread"}</span></h2>
            <button type="button" onClick={markAllNotificationsRead} disabled={unreadCount === 0} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold disabled:opacity-40">{fa ? "خواندن همه" : "Mark all read"}</button>
          </div>
          {notifications.length ? <div className="mt-4 divide-y divide-slate-100">{notifications.map(n=><article key={n.id} className={`flex flex-wrap items-start justify-between gap-3 py-3 ${n.is_read ? "opacity-60" : ""}`}><div className="min-w-0"><p className="font-semibold">{n.title}</p><p className="mt-1 text-sm text-slate-600">{n.body}</p><p className="mt-1 text-xs text-slate-400">{n.kind} · {n.created_at ? new Date(n.created_at).toLocaleString(fa ? "fa-IR" : "en-US") : ""}</p></div>{!n.is_read && <button type="button" onClick={()=>markNotificationRead(n)} className="shrink-0 rounded-lg bg-teal-50 px-3 py-2 text-xs font-bold text-teal-900">{fa ? "خواندم" : "Mark read"}</button>}</article>)}</div> : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{fa ? "هنوز اعلانی برای این حساب ثبت نشده است." : "No notifications for this account yet."}</p>}
        </section>
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[{label:fa?"پرونده‌های پژوهشی":"Research dossiers",value:dashboard.dossiers?.total ?? dossiers.length},{label:fa?"کل وظایف":"Total tasks",value:dashboard.actions?.total ?? actions.length},{label:fa?"وظایف عقب‌افتاده":"Overdue tasks",value:dashboard.actions?.overdue ?? 0},{label:fa?"بازبینی‌های در انتظار":"Pending reviews",value:dashboard.reviews?.pending ?? 0}].map(x=><article key={x.label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">{x.label}</p><p className="mt-2 text-3xl font-black text-[#102b3b]">{x.value}</p></article>)}
        </section>
        <section className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
          <div className="space-y-6">
            <form onSubmit={createAction} className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-black">{fa ? "تعریف وظیفه جدید" : "Create a task"}</h2>
              <label className="mt-4 block text-sm font-semibold">{fa ? "عنوان وظیفه" : "Task title"}<input required minLength={3} maxLength={180} value={title} onChange={e=>setTitle(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3"/></label>
              <label className="mt-3 block text-sm font-semibold">{fa ? "توضیحات" : "Description"}<textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={3000} rows={3} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3"/></label>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-semibold">{fa ? "مسئول" : "Assignee"}<select required value={assignee} onChange={e=>setAssignee(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3">{members.filter(m=>["owner","admin","researcher"].includes(m.role)).map(m=><option key={m.user_id} value={m.user_id}>{m.email}</option>)}</select></label>
                <label className="text-sm font-semibold">{fa ? "اولویت" : "Priority"}<select value={priority} onChange={e=>setPriority(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3"><option value="low">{fa?"کم":"Low"}</option><option value="normal">{fa?"عادی":"Normal"}</option><option value="high">{fa?"زیاد":"High"}</option><option value="critical">{fa?"بحرانی":"Critical"}</option></select></label>
              </div>
              <label className="mt-3 block text-sm font-semibold">{fa ? "مهلت انجام" : "Due date"}<input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3"/></label>
              <button disabled={busy || !assignee} className="mt-4 w-full rounded-xl bg-teal-700 px-4 py-3 font-bold text-white disabled:opacity-50">{busy ? (fa?"در حال ثبت…":"Saving…") : (fa?"ثبت وظیفه":"Add task")}</button>
            </form>
            <form onSubmit={createDossier} className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-black">{fa ? "ایجاد پرونده پژوهشی" : "Create a research dossier"}</h2>
              <p className="mt-2 text-xs leading-6 text-slate-500">{fa ? "پرونده با نسخه‌بندی و هش یکپارچگی محتوا ساخته می‌شود؛ می‌توانید بعداً نسخه‌های جدید و درخواست بازبینی ثبت کنید." : "Dossiers are versioned and content-hashed; you can add versions and request peer review later."}</p>
              <input required minLength={2} maxLength={200} value={dossierTitle} onChange={e=>setDossierTitle(e.target.value)} placeholder={fa ? "عنوان پرونده" : "Dossier title"} className="mt-4 w-full rounded-xl border border-slate-200 px-3 py-3"/>
              <button disabled={busy} className="mt-3 w-full rounded-xl border border-teal-800/20 bg-teal-50 px-4 py-3 font-bold text-teal-900 disabled:opacity-50">{fa ? "ایجاد پرونده" : "Create dossier"}</button>
            </form>
          </div>
          <div className="space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-black">{fa ? "وظایف تیم" : "Team tasks"} <span className="ms-2 text-sm text-slate-400">{actions.length}</span></h2>
              {actions.length ? <div className="mt-4 space-y-3">{actions.map(a=><article key={a.id} className="rounded-2xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold">{a.title}</h3><p className="mt-1 text-xs text-slate-500">{a.description || (fa?"بدون توضیحات":"No description")} · {priorityLabel(a.priority)}{a.due_date ? ` · ${a.due_date}` : ""}</p></div><select aria-label={fa?"وضعیت وظیفه":"Task status"} value={a.status} onChange={e=>updateStatus(a,e.target.value)} className="rounded-lg border border-slate-200 px-2 py-2 text-xs"><option value="open">{fa?"باز":"Open"}</option><option value="in_progress">{fa?"در حال انجام":"In progress"}</option><option value="blocked">{fa?"متوقف":"Blocked"}</option><option value="completed">{fa?"تکمیل‌شده":"Completed"}</option><option value="cancelled">{fa?"لغوشده":"Cancelled"}</option></select></div><p className="mt-2 text-xs text-slate-500">{fa?"وضعیت: ":"Status: "}{statusLabel(a.status)} · {fa?"مسئول شناسه ":"Assignee ID "}{a.assignee_id}</p></article>)}</div> : <p className="mt-4 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">{fa ? "هنوز وظیفه‌ای ثبت نشده است." : "No tasks yet."}</p>}
            </section>
            <section className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-black">{fa ? "پرونده‌های پژوهشی" : "Research dossiers"} <span className="ms-2 text-sm text-slate-400">{dossiers.length}</span></h2>
              {dossiers.length ? <div className="mt-4 divide-y divide-slate-100">{dossiers.map(d=><div key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><p className="font-semibold">{d.title}</p><p className="mt-1 text-xs text-slate-500">{fa?"نسخه ":"Version "}{d.latest_version}</p></div><span className="text-xs text-slate-400">{d.updated_at ? new Date(d.updated_at).toLocaleDateString(fa?"fa-IR":"en-US") : ""}</span></div>)}</div> : <p className="mt-4 text-sm text-slate-500">{fa ? "پرونده‌ای وجود ندارد." : "No dossiers yet."}</p>}
            </section>
          </div>
        </section>
      </>}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
      <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900">{fa ? "این بخش برای گردش‌کار مستندسازی و هماهنگی تیمی است و جایگزین QMS، سامانه اعتبارسنجی‌شده یا تصمیم‌گیری علمی/رگولاتوری نیست." : "This is a documentation and team-coordination workflow, not a validated QMS or a substitute for scientific or regulatory decisions."}</p>
    </div>
  </main>;
}

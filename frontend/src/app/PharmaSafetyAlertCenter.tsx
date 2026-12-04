/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useCallback, useEffect, useState } from "react";

type Props = { call: (path: string, init?: RequestInit) => Promise<any>; lang?: string };
type SchedulerHealth = {
  status: "healthy" | "degraded" | "critical" | "unknown";
  reason: string;
  last_attempt_at: string | null;
  last_success_at: string | null;
  minutes_since_last_attempt: number | null;
  consecutive_failures: number;
  scheduler_configured: boolean;
  recent_runs: { run_id: number; status: string; users_due: number; users_checked: number; started_at: string; duration_ms: number }[];
};
type SchedulerIncident = {
  id: number; status: "open" | "resolved"; severity: "warning" | "critical"; reason: string;
  consecutive_failures: number; first_seen_at: string; last_seen_at: string;
  resolved_at: string | null; notification_sent_at: string | null;
};
type WatchItem = { id: number; drug_name: string; created_at: string };
type SchedulePreference = { enabled: boolean; interval_hours: number; next_run_at: string | null; last_run_at: string | null; scheduler_available: boolean };
type RefreshRun = {
  id: number; status: "running" | "completed" | "partial" | "failed";
  checked_drugs: number; new_alerts: number; source_errors: { source?: string; drug?: string }[];
  source_counts: { EMA?: number; FDA?: number; updated_events?: number }; started_at: string; finished_at: string; duration_ms: number;
};
type AlertVersion = {
  id: number; change_type: "new" | "updated" | "baseline"; source_timestamp: string;
  observed_at: string; snapshot: { title?: string; summary?: string; category?: string; event_date?: string };
};
type AlertItem = {
  id: number; watchlist_id: number; drug_name: string; source: "FDA" | "EMA"; category: string;
  title: string; summary: string; event_date: string; source_url: string;
  retrieved_at: string; is_read: boolean;
};

const field = "min-w-0 w-full rounded-xl border border-slate-600 bg-[#172743] px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:border-cyan-300 focus:outline-none";
const action = "rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "rounded-xl border border-slate-600 bg-[#172743] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-300 disabled:opacity-50";

const schedulerReasonLabel = (reason: string, fa: boolean) => {
  const labels: Record<string, [string, string]> = {
    no_runs: ["No scheduler runs have been recorded yet.", "هنوز اجرایی برای زمان‌بند ثبت نشده است."],
    repeated_failures: ["Three or more consecutive scheduler cycles failed or were partial.", "سه اجرای متوالی یا بیشتر با شکست یا نتیجه ناقص روبه‌رو شده‌اند."],
    execution_stale: ["No scheduler attempt has been recorded within the last 45 minutes.", "در ۴۵ دقیقه اخیر اجرای جدیدی برای زمان‌بند ثبت نشده است."],
    latest_run_not_clean: ["The latest scheduler cycle did not complete successfully.", "آخرین اجرای زمان‌بند با موفقیت کامل نشده است."],
    latest_run_incomplete: ["The latest scheduler cycle is still incomplete.", "آخرین اجرای زمان‌بند هنوز کامل نشده است."],
    recent_success: ["The latest scheduler cycle completed successfully.", "آخرین اجرای زمان‌بند با موفقیت کامل شده است."],
  };
  const [en, faLabel] = labels[reason] ?? [reason, reason];
  return fa ? faLabel : en;
};

export default function PharmaSafetyAlertCenter({ call, lang }: Props) {
  const fa = lang === "fa";
  const [name, setName] = useState("");
  const [watchlist, setWatchlist] = useState<WatchItem[]>([]);
  const [items, setItems] = useState<AlertItem[]>([]);
  const [history, setHistory] = useState<RefreshRun[]>([]);
  const [unread, setUnread] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [expandedVersions, setExpandedVersions] = useState<number | null>(null);
  const [versionItems, setVersionItems] = useState<Record<number, AlertVersion[]>>({});
  const [versionsBusy, setVersionsBusy] = useState(false);
  const [schedule, setSchedule] = useState<SchedulePreference>({ enabled: false, interval_hours: 24, next_run_at: null, last_run_at: null, scheduler_available: false });
  const [schedulerHealth, setSchedulerHealth] = useState<SchedulerHealth | null>(null);
  const [schedulerIncidents, setSchedulerIncidents] = useState<SchedulerIncident[]>([]);
  const [healthBusy, setHealthBusy] = useState(false);

  const loadSchedulerHealth = useCallback(async () => {
    setHealthBusy(true);
    try {
      const [result, incidentResult] = await Promise.all([
        call("/pharma/alerts/admin/scheduler-health"),
        call("/pharma/alerts/admin/scheduler-incidents?limit=20"),
      ]);
      setSchedulerHealth(result as SchedulerHealth);
      setSchedulerIncidents(incidentResult.incidents || []);
    } catch {
      // Non-admin users intentionally receive 404 and never see this panel.
      setSchedulerHealth(null);
      setSchedulerIncidents([]);
    } finally {
      setHealthBusy(false);
    }
  }, [call]);

  const load = useCallback(async () => {
    const [w, a, h, s] = await Promise.all([
      call("/pharma/alerts/watchlist"),
      call("/pharma/alerts/inbox?limit=100"),
      call("/pharma/alerts/history?limit=10"),
      call("/pharma/alerts/schedule"),
    ]);
    setWatchlist(w.items || []);
    setItems(a.items || []);
    setUnread(a.unread_count || 0);
    setHistory(h.items || []);
    setSchedule({ enabled: Boolean(s.enabled), interval_hours: s.interval_hours || 24, next_run_at: s.next_run_at || null, last_run_at: s.last_run_at || null, scheduler_available: Boolean(s.scheduler_available) });
  }, [call]);

  useEffect(() => { void Promise.resolve().then(loadSchedulerHealth); }, [loadSchedulerHealth]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [w, a, h, s] = await Promise.all([
          call("/pharma/alerts/watchlist"),
          call("/pharma/alerts/inbox?limit=100"),
          call("/pharma/alerts/history?limit=10"),
          call("/pharma/alerts/schedule"),
        ]);
        if (!active) return;
        setWatchlist(w.items || []);
        setItems(a.items || []);
        setUnread(a.unread_count || 0);
        setHistory(h.items || []);
        setSchedule({ enabled: Boolean(s.enabled), interval_hours: s.interval_hours || 24, next_run_at: s.next_run_at || null, last_run_at: s.last_run_at || null, scheduler_available: Boolean(s.scheduler_available) });
      } catch (e: any) {
        if (active) setError(String(e?.message || (fa ? "بارگذاری مرکز هشدار ناموفق بود." : "Could not load alert center.")));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [call, fa]);

  const add = async () => {
    const term = name.trim();
    if (term.length < 2) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await call("/pharma/alerts/watchlist", {
        method: "POST", body: JSON.stringify({ drug_name: term }),
      });
      setName("");
      await load();
      setMessage(result.already_exists
        ? (fa ? "این دارو از قبل در فهرست است." : "This medicine is already tracked.")
        : (fa ? "دارو به فهرست پایش اضافه شد." : "Medicine added to your watchlist."));
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };

  const remove = async (id: number) => {
    setBusy(true); setError("");
    try { await call(`/pharma/alerts/watchlist/${id}`, { method: "DELETE" }); await load(); }
    catch (e: any) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };

  const refresh = async () => {
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await call("/pharma/alerts/refresh", { method: "POST" });
      await load();
      setMessage(fa
        ? `بررسی ${result.checked_drugs} دارو تمام شد؛ ${result.new_alerts} هشدار جدید و ${result.updated_events || 0} به‌روزرسانی ثبت شد.`
        : `Checked ${result.checked_drugs} medicines; saved ${result.new_alerts} new alerts and ${result.updated_events || 0} event updates.`);
      if (result.source_errors?.length) setError(fa
        ? `برخی منابع پاسخ ندادند (${result.source_errors.length} خطا). نتایج موجود حفظ شده‌اند.`
        : `Some sources were unavailable (${result.source_errors.length} errors). Available results were retained.`);
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };

  const saveSchedule = async (enabled: boolean, intervalHours = schedule.interval_hours) => {
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await call("/pharma/alerts/schedule", {
        method: "PUT", body: JSON.stringify({ enabled, interval_hours: intervalHours }),
      });
      setSchedule({ enabled: Boolean(result.enabled), interval_hours: result.interval_hours || intervalHours,
        next_run_at: result.next_run_at || null, last_run_at: result.last_run_at || null, scheduler_available: Boolean(result.scheduler_available) });
      setMessage(fa ? (enabled ? "پایش خودکار فعال شد." : "پایش خودکار غیرفعال شد.")
        : (enabled ? "Automatic monitoring enabled." : "Automatic monitoring disabled."));
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };

  const markRead = async (id: number) => {
    try {
      await call(`/pharma/alerts/inbox/${id}/read`, { method: "POST" });
      setItems(current => current.map(item => item.id === id ? { ...item, is_read: true } : item));
      setUnread(current => Math.max(0, current - 1));
    } catch (e: any) { setError(String(e?.message || e)); }
  };

  const toggleVersions = async (id: number) => {
    if (expandedVersions === id) { setExpandedVersions(null); return; }
    setExpandedVersions(id);
    if (versionItems[id]) return;
    setVersionsBusy(true);
    try {
      const result = await call(`/pharma/alerts/inbox/${id}/versions?limit=50`);
      setVersionItems(current => ({ ...current, [id]: result.items || [] }));
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally { setVersionsBusy(false); }
  };

  const markAllRead = async () => {
    try {
      await call("/pharma/alerts/inbox/read-all", { method: "POST" });
      setItems(current => current.map(item => ({ ...item, is_read: true })));
      setUnread(0);
    } catch (e: any) { setError(String(e?.message || e)); }
  };

  return <section className="space-y-4 rounded-2xl border border-cyan-900/60 bg-[#0e1b30] p-4 text-slate-100" aria-labelledby="pharma-alert-center-title">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">FDA FAERS · EMA public datasets</p>
        <h3 id="pharma-alert-center-title" className="text-xl font-bold">{fa ? "مرکز هشدار ایمنی دارو" : "Drug Safety Alert Center"}</h3>
        <p className="max-w-3xl text-sm leading-6 text-slate-300">{fa
          ? "داروها را دنبال کنید و رویدادهای رگولاتوری و گزارش‌های پس از عرضه را در صندوق هشدار شخصی خود دریافت کنید. بررسی منابع با درخواست شما انجام می‌شود."
          : "Follow medicines and collect regulatory events and post-marketing reports in your private alert inbox. Source checks run when you request them."}</p>
      </div>
      <div className="rounded-xl border border-cyan-700/50 bg-cyan-300/10 px-3 py-2 text-center">
        <p className="text-[11px] text-cyan-200">{fa ? "خوانده‌نشده" : "Unread"}</p>
        <p className="text-2xl font-bold tabular-nums">{unread}</p>
      </div>
    </header>

    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
      <input className={field} dir="auto" value={name} onChange={e => setName(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") void add(); }}
        placeholder={fa ? "نام ژنریک یا نام دارو (حداقل ۲ نویسه)" : "Generic or brand medicine name (at least 2 characters)"} />
      <button className={action} type="button" disabled={busy || name.trim().length < 2} onClick={() => void add()}>
        {fa ? "افزودن به فهرست پایش" : "Add to watchlist"}
      </button>
    </div>

    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm font-semibold">{fa ? `داروهای تحت پایش (${watchlist.length})` : `Tracked medicines (${watchlist.length})`}</p>
      <button type="button" className={action} disabled={busy || watchlist.length === 0} onClick={() => void refresh()}>
        {busy ? (fa ? "در حال بررسی…" : "Checking sources…") : (fa ? "بررسی منابع و دریافت هشدارها" : "Check sources & collect alerts")}
      </button>
    </div>
    {watchlist.length === 0 && !loading && <p className="rounded-xl border border-slate-700 p-3 text-sm text-slate-400">{fa ? "هنوز دارویی اضافه نشده است." : "Your watchlist is empty."}</p>}
    <div className="flex flex-wrap gap-2">
      {watchlist.map(item => <span key={item.id} className="inline-flex items-center gap-2 rounded-full border border-slate-600 bg-[#172743] px-3 py-1.5 text-sm">
        <span>{item.drug_name}</span>
        <button type="button" disabled={busy} onClick={() => void remove(item.id)} aria-label={fa ? `حذف ${item.drug_name}` : `Remove ${item.drug_name}`} className="text-slate-400 hover:text-rose-300">×</button>
      </span>)}
    </div>

    <div className="rounded-xl border border-cyan-800/50 bg-[#12233a] p-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">{fa ? "پایش خودکار زمان‌بندی‌شده" : "Scheduled automatic monitoring"}</p>
          <p className="mt-1 text-xs text-slate-400">{fa ? "بررسی دوره‌ای FDA و EMA؛ نه پایش پیوسته یا هشدار فوری." : "Periodic FDA and EMA checks, not continuous monitoring or real-time alerts."}</p>
        </div>
        <label className="inline-flex items-center gap-2 text-sm">
          <input type="checkbox" checked={schedule.enabled} disabled={busy || watchlist.length === 0 || !schedule.scheduler_available}
            onChange={e => void saveSchedule(e.target.checked)} className="h-4 w-4 accent-cyan-300" />
          {schedule.enabled ? (fa ? "فعال" : "Enabled") : (fa ? "غیرفعال" : "Disabled")}
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="pharma-schedule-interval" className="text-xs text-slate-300">{fa ? "فاصله بررسی:" : "Check interval:"}</label>
        <select id="pharma-schedule-interval" className={field + " max-w-[150px]"} value={schedule.interval_hours}
          disabled={busy || schedule.enabled}
          onChange={e => setSchedule(current => ({ ...current, interval_hours: Number(e.target.value) }))}>
          <option value={6}>{fa ? "هر ۶ ساعت" : "Every 6 hours"}</option>
          <option value={12}>{fa ? "هر ۱۲ ساعت" : "Every 12 hours"}</option>
          <option value={24}>{fa ? "هر ۲۴ ساعت" : "Every 24 hours"}</option>
        </select>
        {!schedule.enabled && <button type="button" className={secondary} disabled={busy || watchlist.length === 0}
          onClick={() => void saveSchedule(false, schedule.interval_hours)}>{fa ? "ذخیره فاصله" : "Save interval"}</button>}
      </div>
      <p className="text-xs text-slate-400">
        {schedule.last_run_at ? (fa ? "آخرین اجرا: " : "Last run: ") + new Date(schedule.last_run_at).toLocaleString(fa ? "fa-IR" : "en-US") : (fa ? "هنوز اجرای زمان‌بندی‌شده‌ای ثبت نشده است." : "No scheduled run recorded yet.")}
        {schedule.next_run_at ? " · " + (fa ? "اجرای بعدی: " : "Next run: ") + new Date(schedule.next_run_at).toLocaleString(fa ? "fa-IR" : "en-US") : ""}
      </p>
      {!schedule.scheduler_available && <p className="text-xs text-amber-300">{fa ? "زمان‌بند سرور هنوز پیکربندی نشده است؛ فعال‌سازی پس از راه‌اندازی سرویس زمان‌بندی در دسترس خواهد بود." : "The server scheduler is not provisioned yet. Activation will be available after the scheduler service is configured."}</p>}
      {watchlist.length === 0 && <p className="text-xs text-amber-300">{fa ? "ابتدا حداقل یک دارو اضافه کنید." : "Add at least one medicine first."}</p>}
    </div>

    <div className="space-y-2 border-t border-slate-700 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">{fa ? "تاریخچه ممیزی بررسی منابع" : "Source-check audit history"}</p>
        <span className="text-xs text-slate-400">{fa ? "۱۰ بررسی اخیر" : "Last 10 checks"}</span>
      </div>
      {history.length === 0
        ? <p className="text-xs text-slate-400">{fa ? "هنوز بررسی ثبت‌شده‌ای وجود ندارد." : "No recorded source checks yet."}</p>
        : <div className="space-y-2">
          {history.map(run => <article key={run.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-700 bg-[#14233a] px-3 py-2 text-xs">
            <div>
              <p className="font-semibold text-slate-100">{new Date(run.started_at).toLocaleString(fa ? "fa-IR" : "en-US")}</p>
              <p className="mt-1 text-slate-400">{fa ? `دارو: ${run.checked_drugs} · هشدار جدید: ${run.new_alerts}` : `Medicines: ${run.checked_drugs} · New alerts: ${run.new_alerts}`}</p>
              <p className="mt-1 text-slate-500">{fa ? `FDA: ${run.source_counts?.FDA ?? 0} · EMA: ${run.source_counts?.EMA ?? 0} · به‌روزرسانی: ${run.source_counts?.updated_events ?? 0} · زمان: ${run.duration_ms}ms` : `FDA: ${run.source_counts?.FDA ?? 0} · EMA: ${run.source_counts?.EMA ?? 0} · Updates: ${run.source_counts?.updated_events ?? 0} · Duration: ${run.duration_ms}ms`}</p>
              {run.source_errors?.length > 0 && <p className="mt-1 text-amber-300">{fa ? `منابع ناموفق: ${run.source_errors.length}` : `Source errors: ${run.source_errors.length}`}</p>}
            </div>
            <span className={run.status === "completed" ? "text-emerald-300" : "text-amber-300"}>{run.status === "completed" ? (fa ? "کامل" : "Complete") : run.status === "partial" ? (fa ? "ناقص" : "Partial") : run.status === "failed" ? (fa ? "ناموفق" : "Failed") : (fa ? "در حال اجرا" : "Running")}</span>
          </article>)}
        </div>}
    </div>

    {schedulerHealth && <section className="space-y-3 rounded-xl border border-amber-800/50 bg-[#172338] p-3" aria-label={fa ? "سلامت زمان‌بند مدیریتی" : "Admin scheduler health"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">{fa ? "سلامت زمان‌بند — پنل مدیر" : "Scheduler health — Admin"}</p>
          <p className="mt-1 text-xs text-slate-400">{fa ? "تشخیص توقف اجرا و شکست‌های متوالی؛ بدون نمایش جزئیات حساس خطا." : "Execution-lag and consecutive-failure detection; sensitive error details are hidden."}</p>
        </div>
        <button type="button" className={secondary} disabled={healthBusy} onClick={() => void loadSchedulerHealth()}>
          {healthBusy ? (fa ? "در حال بررسی…" : "Checking…") : (fa ? "به‌روزرسانی سلامت" : "Refresh health")}
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-700 bg-[#0e1b30] p-2">
          <p className="text-[11px] text-slate-400">{fa ? "وضعیت" : "Status"}</p>
          <p className={`mt-1 text-sm font-bold ${schedulerHealth.status === "healthy" ? "text-emerald-300" : schedulerHealth.status === "critical" ? "text-rose-300" : "text-amber-300"}`}>
            {schedulerHealth.status === "healthy" ? (fa ? "سالم" : "Healthy") : schedulerHealth.status === "critical" ? (fa ? "بحرانی" : "Critical") : schedulerHealth.status === "degraded" ? (fa ? "نیازمند بررسی" : "Degraded") : (fa ? "نامشخص" : "Unknown")}
          </p>
        </div>
        <div className="rounded-lg border border-slate-700 bg-[#0e1b30] p-2">
          <p className="text-[11px] text-slate-400">{fa ? "شکست متوالی" : "Consecutive failures"}</p>
          <p className="mt-1 text-sm font-bold tabular-nums">{schedulerHealth.consecutive_failures}</p>
        </div>
        <div className="rounded-lg border border-slate-700 bg-[#0e1b30] p-2">
          <p className="text-[11px] text-slate-400">{fa ? "تأخیر از آخرین تلاش (دقیقه)" : "Minutes since last attempt"}</p>
          <p className="mt-1 text-sm font-bold tabular-nums">{schedulerHealth.minutes_since_last_attempt ?? "—"}</p>
        </div>
      </div>
      <p className="text-xs text-slate-400">
        {fa ? "آخرین اجرای موفق: " : "Last successful run: "}
        {schedulerHealth.last_success_at ? new Date(schedulerHealth.last_success_at).toLocaleString(fa ? "fa-IR" : "en-US") : (fa ? "ثبت نشده" : "Not recorded")}
        {" · "}
        {schedulerHealth.scheduler_configured ? (fa ? "کلید زمان‌بند پیکربندی شده" : "Scheduler secret configured") : (fa ? "زمان‌بند پیکربندی نشده" : "Scheduler secret not configured")}
      </p>
      <p className="text-xs text-slate-400">{fa ? "علت وضعیت: " : "Health reason: "}{schedulerReasonLabel(schedulerHealth.reason, fa)}</p>
      <div className="space-y-2 border-t border-slate-700 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-200">{fa ? "تاریخچه رخدادهای زمان‌بند" : "Scheduler incident history"}</p>
          <span className="text-[11px] text-slate-500">{fa ? "۲۰ رخداد اخیر" : "Last 20 incidents"}</span>
        </div>
        {schedulerIncidents.length === 0
          ? <p className="text-xs text-slate-400">{fa ? "رخداد بحرانی یا اختلال ثبت‌شده‌ای وجود ندارد." : "No scheduler incidents have been recorded."}</p>
          : schedulerIncidents.map(incident => <article key={incident.id} className="rounded-lg border border-slate-700 bg-[#0e1b30] p-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={incident.status === "resolved" ? "font-semibold text-emerald-300" : incident.severity === "critical" ? "font-semibold text-rose-300" : "font-semibold text-amber-300"}>
                {incident.status === "resolved" ? (fa ? "بازیابی‌شده" : "Resolved") : incident.severity === "critical" ? (fa ? "بحرانی · باز" : "Critical · Open") : (fa ? "هشدار · باز" : "Warning · Open")}
              </span>
              <span className="text-slate-500">#{incident.id} · {incident.consecutive_failures} {fa ? "شکست متوالی" : "consecutive failures"}</span>
            </div>
            <p className="mt-1 text-slate-300">{schedulerReasonLabel(incident.reason, fa)}</p>
            <p className="mt-1 text-slate-500">
              {fa ? "شروع: " : "First seen: "}{new Date(incident.first_seen_at).toLocaleString(fa ? "fa-IR" : "en-US")}
              {" · "}{fa ? "آخرین مشاهده: " : "Last seen: "}{new Date(incident.last_seen_at).toLocaleString(fa ? "fa-IR" : "en-US")}
            </p>
            {incident.resolved_at && <p className="mt-1 text-emerald-300">{fa ? "بازیابی: " : "Recovered: "}{new Date(incident.resolved_at).toLocaleString(fa ? "fa-IR" : "en-US")}</p>}
            {incident.notification_sent_at && <p className="mt-1 text-cyan-300">{fa ? "ایمیل هشدار ارسال شد: " : "Alert email sent: "}{new Date(incident.notification_sent_at).toLocaleString(fa ? "fa-IR" : "en-US")}</p>}
          </article>)}
      </div>
      {schedulerHealth.recent_runs.length > 0 && <div className="space-y-1">
        <p className="text-xs font-semibold text-slate-300">{fa ? "اجراهای اخیر" : "Recent cycles"}</p>
        {schedulerHealth.recent_runs.slice(0, 5).map(run => <div key={run.run_id} className="flex flex-wrap justify-between gap-2 rounded-md bg-[#0e1b30] px-2 py-1.5 text-xs">
          <span className="text-slate-300">#{run.run_id} · {new Date(run.started_at).toLocaleString(fa ? "fa-IR" : "en-US")}</span>
          <span className={run.status === "completed" ? "text-emerald-300" : run.status === "failed" ? "text-rose-300" : "text-amber-300"}>{run.status} · {run.users_checked}/{run.users_due}</span>
        </div>)}
      </div>}
    </section>}

    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 pt-4">
      <p className="text-sm font-semibold">{fa ? "صندوق هشدار" : "Alert inbox"} <span className="text-slate-400">({items.length})</span></p>
      {unread > 0 && <button type="button" className={secondary} onClick={() => void markAllRead()}>{fa ? "علامت‌گذاری همه به‌عنوان خوانده‌شده" : "Mark all as read"}</button>}
    </div>
    {loading && <p className="text-sm text-slate-400">{fa ? "در حال بارگذاری…" : "Loading…"}</p>}
    {!loading && items.length === 0 && <p className="rounded-xl border border-slate-700 p-3 text-sm text-slate-400">{fa ? "هشداری ثبت نشده است. ابتدا دارو اضافه و منابع را بررسی کنید." : "No alerts yet. Add a medicine and check the sources."}</p>}
    <div className="space-y-2">
      {items.map(item => <article key={item.id} className={`space-y-2 rounded-xl border p-3 ${item.is_read ? "border-slate-700 bg-[#14233a]" : "border-cyan-700/60 bg-cyan-950/20"}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold">{item.title}</p>
            <p className="mt-1 text-xs text-cyan-200">{item.drug_name}</p>
            <p className="mt-1 text-xs text-slate-400">{item.source} · {item.category}{item.event_date ? ` · ${item.event_date}` : ""}</p>
          </div>
          {!item.is_read && <span className="rounded-full bg-cyan-300/15 px-2 py-1 text-[11px] font-semibold text-cyan-200">{fa ? "جدید" : "New"}</span>}
        </div>
        {item.summary && <p className="text-sm leading-6 text-slate-300">{item.summary}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <a className="text-xs font-semibold text-cyan-200 underline" href={item.source_url} target="_blank" rel="noreferrer">{fa ? "مشاهده منبع اصلی ↗" : "Open primary source ↗"}</a>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondary} disabled={versionsBusy} onClick={() => void toggleVersions(item.id)}>
              {expandedVersions === item.id ? (fa ? "بستن تاریخچه تغییرات" : "Hide revision history") : (fa ? "تاریخچه نسخه‌ها" : "Revision history")}
            </button>
            {!item.is_read && <button type="button" className={secondary} onClick={() => void markRead(item.id)}>{fa ? "خوانده شد" : "Mark read"}</button>}
          </div>
        </div>
        {expandedVersions === item.id && <div className="space-y-2 rounded-lg border border-slate-700 bg-[#101d31] p-3">
          <p className="text-xs font-semibold text-cyan-200">{fa ? "ردیابی نسخه‌های ثبت‌شده" : "Recorded source revisions"}</p>
          {versionsBusy && !versionItems[item.id] && <p className="text-xs text-slate-400">{fa ? "در حال دریافت…" : "Loading revisions…"}</p>}
          {(versionItems[item.id] || []).length === 0 && !versionsBusy
            ? <p className="text-xs text-slate-400">{fa ? "هنوز نسخه‌ای ثبت نشده است." : "No version snapshots recorded yet."}</p>
            : (versionItems[item.id] || []).map(version => <div key={version.id} className="border-l-2 border-cyan-700 pl-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={version.change_type === "updated" ? "font-semibold text-amber-300" : "font-semibold text-emerald-300"}>
                  {version.change_type === "updated" ? (fa ? "به‌روزرسانی منبع" : "Source updated") : version.change_type === "baseline" ? (fa ? "خط مبنای اولیه" : "Initial baseline") : (fa ? "رویداد جدید" : "New event")}
                </span>
                <span className="text-slate-500">{new Date(version.observed_at).toLocaleString(fa ? "fa-IR" : "en-US")}</span>
              </div>
              {version.snapshot?.summary && <p className="mt-1 leading-5 text-slate-300">{version.snapshot.summary}</p>}
              {version.source_timestamp && <p className="mt-1 text-slate-500">{fa ? "زمان ثبت‌شده در منبع:" : "Source record timestamp:"} {version.source_timestamp}</p>}
            </div>)}
        </div>}
      </article>)}
    </div>
    {message && <p role="status" className="rounded-xl border border-emerald-600/40 bg-emerald-950/30 p-3 text-sm text-emerald-200">{message}</p>}
    {error && <p role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">{error}</p>}
    <p className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5 text-amber-100">
      {fa
        ? "گزارش‌های FAERS خوداظهاری و مستعد کم‌گزارشی، گزارش تکراری و سوگیری هستند و رابطه علت‌ومعلولی، میزان بروز یا خطر مقایسه‌ای را اثبات نمی‌کنند. نبود هشدار به معنی ایمن‌بودن دارو نیست. داده‌های EMA نیز فقط مجموعه‌داده‌های عمومی منتخب را پوشش می‌دهند. این مرکز ابزار پژوهشی است، نه سامانه تصمیم‌گیری درمانی."
        : "FAERS reports are spontaneous and subject to under-reporting, duplicates and reporting bias; they do not establish causality, incidence or comparative risk. No alert does not mean a medicine is safe. EMA coverage is limited to selected public datasets. This is a research tool, not a clinical decision system."}
    </p>
  </section>;
}

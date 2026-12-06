"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from "react";

type Props = { call: (path: string, init?: RequestInit) => Promise<any>; lang?: string };
type LatestRun = {
  run_id: number;
  status: "running" | "completed" | "partial" | "failed" | string;
  users_due: number;
  users_checked: number;
  error_count: number;
  started_at: string | null;
  finished_at: string | null;
  duration_ms: number | null;
};
type Snapshot = {
  scheduler_configured: boolean;
  enabled_schedules: number;
  latest_run: LatestRun | null;
};
type HistoryItem = LatestRun;
type WorkflowRun = {
  run_id: string;
  run_attempt: number;
  status: "running" | "completed" | string;
  conclusion: string | null;
  started_at: string | null;
  completed_at: string | null;
};

const metric = "rounded-xl border border-slate-700 bg-[#172743] p-3";
const muted = "text-xs text-slate-400";

export default function PharmaSchedulerAdminPanel({ call, lang }: Props) {
  const fa = lang === "fa";
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [workflowRun, setWorkflowRun] = useState<WorkflowRun | null>(null);
  const [workflowHistory, setWorkflowHistory] = useState<WorkflowRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    try {
      const result = await call("/pharma/alerts/internal/scheduler/status");
      setSnapshot(result as Snapshot);
      // History is an additive feature: keep the core status panel usable while
      // the backend rollout is in progress or if the history endpoint is unavailable.
      try {
        const historyResult = await call("/pharma/alerts/internal/scheduler/history?limit=12");
        setHistory(Array.isArray(historyResult?.items) ? historyResult.items as HistoryItem[] : []);
      } catch {
        setHistory([]);
      }
      // Separate GitHub Actions telemetry is additive; older API deployments
      // can continue serving the scheduler database status without it.
      try {
        const workflowResult = await call("/pharma/alerts/internal/scheduler/workflow-status");
        setWorkflowRun((workflowResult?.latest_workflow || null) as WorkflowRun | null);
      } catch {
        setWorkflowRun(null);
      }
      try {
        const workflowHistoryResult = await call("/pharma/alerts/internal/scheduler/workflow-history?limit=8");
        setWorkflowHistory(Array.isArray(workflowHistoryResult?.items) ? workflowHistoryResult.items as WorkflowRun[] : []);
      } catch {
        setWorkflowHistory([]);
      }
      setError("");
      setHidden(false);
      setUpdatedAt(new Date().toISOString());
    } catch (err: any) {
      const message = String(err?.message || err || "");
      if (/401|403|unauthori[sz]ed|forbidden|admin required/i.test(message)) {
        setHidden(true);
      } else {
        setError(message || (fa ? "وضعیت زمان‌بند دریافت نشد." : "Scheduler status could not be loaded."));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [call, fa]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { void load(true); }, 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  if (hidden) return null;

  const status = snapshot?.latest_run?.status || "no_runs";
  // The canonical worker is scheduled every 15 minutes. A 35-minute
  // threshold allows normal GitHub Actions scheduling jitter while surfacing
  // a missed/paused workflow without treating an empty queue as an error.
  const latestStartedAt = snapshot?.latest_run?.started_at;
  const latestAgeMs = latestStartedAt ? Math.max(0, Date.now() - new Date(latestStartedAt).getTime()) : null;
  const freshness = latestAgeMs === null ? "waiting" : latestAgeMs > 35 * 60 * 1000 ? "delayed" : "fresh";
  const freshnessClass = freshness === "fresh"
    ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
    : freshness === "delayed"
      ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
      : "border-slate-500 bg-slate-500/10 text-slate-200";
  const freshnessLabel = freshness === "fresh"
    ? (fa ? "به‌موقع" : "On schedule")
    : freshness === "delayed"
      ? (fa ? "با تأخیر" : "Delayed")
      : (fa ? "در انتظار اولین اجرا" : "Awaiting first run");
  const statusClass = status === "completed"
    ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
    : status === "partial"
      ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
      : status === "failed"
        ? "border-rose-400/40 bg-rose-400/10 text-rose-200"
        : "border-slate-500 bg-slate-500/10 text-slate-200";
  const date = (value?: string | null) => value
    ? new Date(value).toLocaleString(fa ? "fa-IR" : "en-US", { dateStyle: "medium", timeStyle: "short" })
    : "—";
  // GitHub Actions has its own 15-minute cadence. Keep this independent from
  // the database worker heartbeat so a successful old run cannot look healthy.
  const workflowAgeMs = workflowRun?.started_at
    ? Math.max(0, Date.now() - new Date(workflowRun.started_at).getTime())
    : null;
  const workflowIsRunning = workflowRun?.status === "running";
  const workflowFailed = Boolean(workflowRun && workflowRun.status === "completed" && workflowRun.conclusion !== "success");
  const workflowFresh = workflowAgeMs !== null && workflowAgeMs <= 35 * 60 * 1000;
  const workflowStuck = Boolean(workflowIsRunning && workflowAgeMs !== null && workflowAgeMs > 25 * 60 * 1000);
  const workflowHealth = !workflowRun ? "waiting" : workflowFailed ? "failed" : workflowStuck ? "delayed" : workflowIsRunning ? "running" : workflowFresh ? "fresh" : "delayed";
  const workflowHealthClass = workflowHealth === "fresh"
    ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
    : workflowHealth === "running"
      ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200"
      : workflowHealth === "failed"
        ? "border-rose-400/40 bg-rose-400/10 text-rose-200"
        : workflowHealth === "delayed"
          ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
          : "border-slate-500 bg-slate-500/10 text-slate-200";
  const workflowHealthLabel = workflowHealth === "fresh"
    ? (fa ? "به‌روز" : "Fresh")
    : workflowHealth === "running"
      ? (fa ? "در حال اجرا" : "Running")
      : workflowHealth === "failed"
        ? (fa ? "ناموفق" : "Failed")
        : workflowHealth === "delayed"
          ? (fa ? "با تأخیر" : "Delayed")
          : (fa ? "در انتظار اولین گزارش" : "Awaiting first heartbeat");
  // Summarize completed executions only; an in-flight run must not distort reliability.
  const completedWorkflowRuns = workflowHistory.filter((run) => run.status === "completed");
  const successfulWorkflowRuns = completedWorkflowRuns.filter((run) => run.conclusion === "success");
  const failedWorkflowRuns = completedWorkflowRuns.filter((run) => run.conclusion !== "success");
  const workflowSuccessRate = completedWorkflowRuns.length
    ? Math.round((successfulWorkflowRuns.length / completedWorkflowRuns.length) * 100)
    : null;
  const latestSuccessfulWorkflow = workflowHistory.find(
    (run) => run.status === "completed" && run.conclusion === "success",
  );

  return (
    <section className="space-y-4 rounded-2xl border border-cyan-500/30 bg-[#0d192d] p-4 text-slate-100" aria-labelledby="scheduler-admin-title">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">Primer AI · Operations</p>
          <h3 id="scheduler-admin-title" className="mt-1 text-lg font-bold">
            {fa ? "نظارت مدیریتی زمان‌بند پایش دارویی" : "Pharma scheduler operations"}
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            {fa ? "نمای تجمیعی و فقط‌خواندنی؛ بدون نمایش اطلاعات کاربران یا جزئیات محرمانه خطاها." : "Read-only aggregate view. User identities and sensitive error details are never shown."}
          </p>
        </div>
        <button type="button" onClick={() => void load(true)} disabled={loading || refreshing}
          className="rounded-lg border border-cyan-400/40 px-3 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-400/10 disabled:opacity-50">
          {refreshing ? (fa ? "در حال بروزرسانی…" : "Refreshing…") : (fa ? "بروزرسانی" : "Refresh")}
        </button>
      </header>

      {loading && !snapshot && <p className="text-sm text-slate-400">{fa ? "در حال دریافت وضعیت…" : "Loading scheduler status…"}</p>}
      {error && <p role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100">{error}</p>}

      {snapshot && <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <div className={metric}>
            <p className={muted}>{fa ? "پیکربندی امنیتی" : "Scheduler secret"}</p>
            <p className="mt-2 text-lg font-bold">{snapshot.scheduler_configured ? (fa ? "تنظیم شده" : "Configured") : (fa ? "تنظیم نشده" : "Not configured")}</p>
          </div>
          <div className={metric}>
            <p className={muted}>{fa ? "برنامه‌های فعال" : "Enabled schedules"}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums">{snapshot.enabled_schedules}</p>
          </div>
          <div className={metric}>
            <p className={muted}>{fa ? "وضعیت آخرین اجرا" : "Latest run status"}</p>
            <p className="mt-2">
              <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass}`}>
                {status === "no_runs" ? (fa ? "بدون اجرا" : "No runs yet") : status}
              </span>
            </p>
          </div>
          <div className={metric}>
            <p className={muted}>{fa ? "ضربان زمان‌بند" : "Scheduler heartbeat"}</p>
            <p className="mt-2">
              <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${freshnessClass}`}>
                {freshnessLabel}
              </span>
            </p>
            <p className="mt-2 text-[11px] text-slate-400">
              {latestAgeMs === null
                ? (fa ? "هنوز اجرای موفق/ناموفق ثبت نشده" : "No recorded execution yet")
                : (fa ? `آخرین اجرا ${Math.floor(latestAgeMs / 60000)} دقیقه قبل` : `Last run ${Math.floor(latestAgeMs / 60000)} min ago`)}
            </p>
          </div>
          <div className={metric}>
            <p className={muted}>{fa ? "سلامت GitHub Actions" : "GitHub Actions health"}</p>
            <p className="mt-2">
              <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${workflowHealthClass}`}>
                {workflowHealthLabel}
              </span>
            </p>
            <p className="mt-2 text-[11px] text-slate-400">
              {workflowRun
                ? `#${workflowRun.run_id} · ${fa ? "تلاش" : "attempt"} ${workflowRun.run_attempt} · ${date(workflowRun.started_at)}`
                : (fa ? "هنوز ضربان Workflow دریافت نشده" : "No workflow heartbeat received yet")}
            </p>
            {workflowAgeMs !== null && <p className="mt-1 text-[11px] text-slate-400">
              {fa ? `از شروع ${Math.floor(workflowAgeMs / 60000)} دقیقه گذشته` : `${Math.floor(workflowAgeMs / 60000)} min since start`}
            </p>}
          </div>
        </div>

        <div className="rounded-xl border border-slate-700 bg-[#111f36] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold">{fa ? "تاریخچه اجرای GitHub Actions" : "GitHub Actions run history"}</h4>
            <span className={muted}>{fa ? "۸ اجرای اخیر" : "Last 8 runs"}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className={metric}>
              <p className={muted}>{fa ? "نرخ موفقیت" : "Success rate"}</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{workflowSuccessRate === null ? "—" : `${workflowSuccessRate}%`}</p>
              <p className="mt-1 text-[10px] text-slate-400">{fa ? "از اجراهای تکمیل‌شده" : "Completed runs only"}</p>
            </div>
            <div className={metric}>
              <p className={muted}>{fa ? "موفق" : "Successful"}</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-emerald-300">{successfulWorkflowRuns.length}</p>
            </div>
            <div className={metric}>
              <p className={muted}>{fa ? "ناموفق" : "Unsuccessful"}</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-rose-300">{failedWorkflowRuns.length}</p>
            </div>
            <div className={metric}>
              <p className={muted}>{fa ? "آخرین اجرای موفق" : "Last success"}</p>
              <p className="mt-2 text-xs font-semibold text-slate-200">{latestSuccessfulWorkflow ? date(latestSuccessfulWorkflow.completed_at || latestSuccessfulWorkflow.started_at) : "—"}</p>
            </div>
          </div>
          {workflowHistory.length ? <div className="mt-3 space-y-2">
            {workflowHistory.map((run) => {
              const succeeded = run.status === "completed" && run.conclusion === "success";
              const running = run.status === "running";
              const runClass = running
                ? "border-cyan-400/30 bg-cyan-400/10 text-cyan-200"
                : succeeded
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                  : "border-rose-400/30 bg-rose-400/10 text-rose-200";
              const runLabel = running
                ? (fa ? "در حال اجرا" : "Running")
                : succeeded
                  ? (fa ? "موفق" : "Success")
                  : (run.conclusion || run.status);
              return <div key={`${run.run_id}-${run.run_attempt}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/70 px-3 py-2 text-xs">
                <span className="font-mono text-slate-300">#{run.run_id} · {fa ? "تلاش" : "attempt"} {run.run_attempt}</span>
                <span className="text-slate-400">{date(run.started_at)}</span>
                <a href={`https://github.com/MOKOOLI/primer-ai/actions/runs/${encodeURIComponent(run.run_id)}`} target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline-offset-2 hover:underline">{fa ? "مشاهده اجرا ↗" : "View run ↗"}</a>
                <span className={`rounded-full border px-2 py-1 font-semibold ${runClass}`}>{runLabel}</span>
              </div>;
            })}
          </div> : <p className="mt-3 text-sm text-slate-400">{fa ? "هنوز سابقه‌ای از اجرای GitHub Actions دریافت نشده است." : "No GitHub Actions run history received yet."}</p>}
        </div>

        {snapshot.latest_run ? <div className="rounded-xl border border-slate-700 bg-[#111f36] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold">{fa ? "جزئیات آخرین اجرا" : "Latest run details"}</h4>
            <span className="font-mono text-xs text-slate-400">RUN #{snapshot.latest_run.run_id}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [fa ? "کاربران در صف" : "Users due", snapshot.latest_run.users_due],
              [fa ? "بررسی‌شده" : "Users checked", snapshot.latest_run.users_checked],
              [fa ? "تعداد خطاها" : "Error count", snapshot.latest_run.error_count],
              [fa ? "مدت اجرا" : "Duration", snapshot.latest_run.duration_ms == null ? "—" : `${snapshot.latest_run.duration_ms.toLocaleString()} ms`],
            ].map(([label, value]) => <div key={String(label)}>
              <p className={muted}>{label}</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
            </div>)}
          </div>
          <div className="mt-4 grid gap-2 border-t border-slate-700 pt-3 text-xs text-slate-400 sm:grid-cols-2">
            <p>{fa ? "شروع: " : "Started: "}{date(snapshot.latest_run.started_at)}</p>
            <p>{fa ? "پایان: " : "Finished: "}{date(snapshot.latest_run.finished_at)}</p>
          </div>
        </div> : <p className="rounded-xl border border-dashed border-slate-600 p-4 text-sm text-slate-400">
          {fa ? "هنوز اجرای زمان‌بندی‌شده‌ای ثبت نشده است." : "No scheduler run has been recorded yet."}
        </p>}
        <div className="rounded-xl border border-slate-700 bg-[#111f36] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold">{fa ? "روند اجراهای اخیر" : "Recent execution trend"}</h4>
            <span className={muted}>{fa ? "۱۲ اجرای اخیر" : "Last 12 runs"}</span>
          </div>
          {history.length ? <>
            <div className="mt-4 flex h-28 items-end gap-2" role="img"
              aria-label={fa ? "نمودار تعداد کاربران بررسی‌شده در اجراهای اخیر" : "Users checked across recent scheduler runs"}>
              {history.slice().reverse().map((run) => {
                const max = Math.max(1, ...history.map((entry) => entry.users_checked));
                const height = Math.max(5, Math.round((run.users_checked / max) * 100));
                const barClass = run.status === "completed" ? "bg-emerald-400" : run.status === "partial" ? "bg-amber-400" : "bg-rose-400";
                return <div key={run.run_id} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-[10px] tabular-nums text-slate-400">{run.users_checked}</span>
                  <div className={`w-full max-w-8 rounded-t-md ${barClass}`} style={{ height: `${height}%` }} title={`Run #${run.run_id}: ${run.users_checked} checked, ${run.error_count} errors`} />
                </div>;
              })}
            </div>
            <div className="mt-3 space-y-2 border-t border-slate-700 pt-3">
              {history.slice(0, 5).map((run) => <div key={run.run_id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono text-slate-400">#{run.run_id} · {date(run.started_at)}</span>
                <span className="text-slate-300">{run.users_checked}/{run.users_due} {fa ? "بررسی‌شده" : "checked"} · <span className={run.error_count ? "text-amber-300" : "text-emerald-300"}>{run.error_count} {fa ? "خطا" : "errors"}</span></span>
              </div>)}
            </div>
          </> : <p className="mt-3 text-sm text-slate-400">{fa ? "هنوز سابقه‌ای برای نمایش وجود ندارد." : "No execution history is available yet."}</p>}
        </div>
        <p className="text-end text-[11px] text-slate-500">
          {fa ? "آخرین بروزرسانی: " : "Last updated: "}{date(updatedAt)}
          {" · "}{fa ? "بروزرسانی خودکار هر ۶۰ ثانیه" : "Auto-refresh every 60 seconds"}
        </p>
      </>}
    </section>
  );
}

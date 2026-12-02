"use client";

import PharmaResearchNote from "./PharmaResearchNote";

type Project = {
  id: string;
  name: string;
  drug_name?: string;
  drug_chembl_id?: string;
  created_at?: string;
};

type LibraryItem = {
  id: string;
  kind: string;
  provider?: string;
  title?: string;
};

type Props = {
  lang?: string;
  organizationName: string;
  state: "no-org" | "loading" | "ready" | "error";
  projects: Project[];
  records: LibraryItem[];
  onTrials: () => void;
};

function MetricCard({
  label,
  value,
  detail,
  accent = "emerald",
}: {
  label: string;
  value: string;
  detail: string;
  accent?: "emerald" | "cyan" | "violet";
}) {
  const accents = {
    emerald: "from-emerald-300/20 to-emerald-300/0 text-emerald-200 ring-emerald-300/20",
    cyan: "from-cyan-300/20 to-cyan-300/0 text-cyan-200 ring-cyan-300/20",
    violet: "from-violet-300/20 to-violet-300/0 text-violet-200 ring-violet-300/20",
  };

  return (
    <article className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${accents[accent]} p-px ring-1`}>
      <div className="h-full rounded-2xl bg-[#0b1428]/95 p-4">
        <p className="text-xs font-medium tracking-wide text-slate-400">{label}</p>
        <p className="mt-3 text-3xl font-semibold tracking-tight text-white tabular-nums">{value}</p>
        <p className="mt-1 text-xs leading-5 text-slate-400">{detail}</p>
      </div>
    </article>
  );
}

function MolecularBackdrop() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 520 360"
      className="pointer-events-none absolute -end-16 -top-16 h-[330px] w-[470px] max-w-[78%] opacity-60"
      fill="none"
    >
      <defs>
        <radialGradient id="pharma-node-glow">
          <stop stopColor="#6ee7b7" stopOpacity=".9" />
          <stop offset="1" stopColor="#6ee7b7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pharma-edge-glow" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#34d399" stopOpacity=".8" />
          <stop offset="1" stopColor="#22d3ee" stopOpacity=".15" />
        </linearGradient>
      </defs>
      <g stroke="url(#pharma-edge-glow)" strokeWidth="1.2">
        <path d="M92 168 166 96 258 122 334 65 420 116 385 215 292 257 205 226 92 168Z" />
        <path d="m166 96 39 130 53-104 126 93-50-150M258 122l34 135 128-141M92 168l113 58 87 31" />
        <path d="m205 226 19 75 68-44 93-42 72 58" opacity=".45" />
      </g>
      <g fill="#6ee7b7">
        <circle cx="92" cy="168" r="5" /><circle cx="166" cy="96" r="6" />
        <circle cx="258" cy="122" r="8" /><circle cx="334" cy="65" r="5" />
        <circle cx="420" cy="116" r="7" /><circle cx="385" cy="215" r="5" />
        <circle cx="292" cy="257" r="7" /><circle cx="205" cy="226" r="5" />
        <circle cx="224" cy="301" r="3" /><circle cx="456" cy="273" r="4" />
      </g>
      <g fill="url(#pharma-node-glow)">
        <circle cx="258" cy="122" r="32" /><circle cx="166" cy="96" r="23" />
        <circle cx="420" cy="116" r="26" /><circle cx="292" cy="257" r="25" />
      </g>
    </svg>
  );
}

export default function PharmaDashboard({
  lang,
  organizationName,
  state,
  projects,
  records,
  onTrials,
}: Props) {
  const fa = lang === "fa";
  const ready = state === "ready";
  const display = (count: number) => (ready ? String(count) : "—");
  const providers = ready
    ? new Set(records.map((record) => record.provider).filter(Boolean)).size
    : null;
  const recentProjects = projects.slice(0, 5);
  const numberLocale = fa ? "fa-IR" : "en-US";

  const stateMessage =
    state === "no-org"
      ? fa
        ? "برای مشاهده داده‌های سازمان، یک سازمان بسازید یا انتخاب کنید."
        : "Create or select an organization to view its research data."
      : state === "loading"
        ? fa
          ? "در حال دریافت داده‌های سازمان…"
          : "Loading organization research data…"
        : state === "error"
          ? fa
            ? "داده‌های سازمان دریافت نشدند؛ شاخص‌ها نمایش داده نمی‌شوند."
            : "Organization data could not be loaded; metrics are unavailable."
          : fa
            ? "شاخص‌ها فقط از رکوردهای بارگذاری‌شده محاسبه شده‌اند؛ این اعداد نماینده کل داده‌های منابع بیرونی نیستند."
            : "Metrics are calculated only from loaded records; they do not represent the full upstream databases.";

  return (
    <section
      aria-labelledby="pharma-command-title"
      dir={fa ? "rtl" : "ltr"}
      className="relative isolate overflow-hidden rounded-[28px] border border-[#29415b] bg-[#071225] p-4 text-slate-100 shadow-[0_24px_80px_-32px_rgba(16,185,129,0.35)] sm:p-6"
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_0%,rgba(16,185,129,0.16),transparent_38%),radial-gradient(ellipse_at_90%_20%,rgba(34,211,238,0.12),transparent_35%),linear-gradient(145deg,#0a1830_0%,#071225_55%,#0b1830_100%)]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-[0.12] [background-image:linear-gradient(rgba(148,163,184,0.22)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.22)_1px,transparent_1px)] [background-size:34px_34px]" />
      <MolecularBackdrop />

      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-300/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_12px_#6ee7b7]" />
              Primer AI <span className="text-slate-500">/</span> Pharma Intelligence
            </div>
            <h2 id="pharma-command-title" className="mt-4 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {fa ? "مرکز فرماندهی هوشمندی دارویی" : "Pharma Intelligence Command Center"}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
              {fa
                ? "نمای یکپارچه پژوهش دارویی، شواهد مولکولی و داده‌های سازمانی؛ با قابلیت ردیابی تا منبع اصلی."
                : "A unified view of drug research, molecular evidence and organization data — traceable to original sources."}
            </p>
            <p className="mt-3 text-xs text-slate-400">
              {fa ? "فضای پژوهشی سازمان" : "Organization workspace"} ·{" "}
              <span className="font-medium text-slate-200">
                {organizationName || (fa ? "سازمانی انتخاب نشده" : "No organization selected")}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onTrials}
            className="group inline-flex items-center gap-2 rounded-xl border border-emerald-200/30 bg-emerald-300 px-4 py-3 text-sm font-semibold text-[#062018] shadow-[0_8px_28px_-12px_rgba(52,211,153,0.75)] transition hover:-translate-y-0.5 hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#071225]"
          >
            <span>{fa ? "کاوش کارآزمایی‌های بالینی" : "Explore clinical trials"}</span>
            <span aria-hidden="true" className="transition group-hover:translate-x-0.5">↗</span>
          </button>
        </div>

        <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label={fa ? "پروژه‌های پژوهشی سازمان" : "Organization research projects"}
            value={display(projects.length)}
            detail={fa ? "پروژه‌های ذخیره‌شده در فضای سازمان" : "Projects saved in this organization"}
            accent="emerald"
          />
          <MetricCard
            label={fa ? "رکوردهای بانک پژوهشی" : "Research bank records"}
            value={display(records.length)}
            detail={fa ? "رکوردهای بارگذاری‌شده در این نما" : "Records loaded in this workspace view"}
            accent="cyan"
          />
          <MetricCard
            label={fa ? "منابع متمایز" : "Distinct providers"}
            value={providers == null ? "—" : String(providers)}
            detail={fa ? "بر اساس نام ارائه‌دهنده در رکوردهای بارگذاری‌شده" : "Based on provider names in loaded records"}
            accent="violet"
          />
          <MetricCard
            label={fa ? "کارآزمایی‌های ذخیره‌شده" : "Saved clinical-trial records"}
            value={display(records.filter((record) => record.kind === "trial").length)}
            detail={fa ? "فقط رکوردهای نوع کارآزمایی در بانک سازمان" : "Only records classified as trials in the organization bank"}
            accent="emerald"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-[#0b1b30]/80 px-3 py-3">
          <p className="text-xs leading-5 text-slate-300">{stateMessage}</p>
          <span className="shrink-0 rounded-full border border-slate-600 bg-slate-900/70 px-2.5 py-1 text-[10px] font-medium tracking-wide text-slate-400">
            {ready ? (fa ? "داده بارگذاری شد" : "DATA LOADED") : state.toUpperCase()}
          </span>
        </div>

        {ready && recentProjects.length > 0 && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0b172a]/85">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-white">{fa ? "پروژه‌های اخیر" : "Recent research projects"}</p>
                <p className="mt-0.5 text-xs text-slate-400">{fa ? "آخرین پروژه‌های ثبت‌شده در سازمان" : "Latest projects saved by this organization"}</p>
              </div>
              <span className="rounded-lg border border-slate-700 px-2 py-1 text-xs text-slate-300">{recentProjects.length}</span>
            </div>
            <div className="divide-y divide-slate-800">
              {recentProjects.map((project) => (
                <article key={project.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition hover:bg-white/[0.025]">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-100">{project.name}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {project.drug_name || (fa ? "دارو ثبت نشده" : "No drug recorded")}
                      {project.drug_chembl_id ? <span className="font-mono text-cyan-200"> · {project.drug_chembl_id}</span> : null}
                    </p>
                  </div>
                  <time className="text-xs text-slate-500">
                    {project.created_at ? new Date(project.created_at).toLocaleDateString(numberLocale) : "—"}
                  </time>
                </article>
              ))}
            </div>
          </div>
        )}

        {ready && projects.length === 0 && (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-600 bg-[#0b172a]/70 px-4 py-5">
            <p className="text-sm font-semibold text-slate-100">{fa ? "هنوز پروژه‌ای در این سازمان ثبت نشده است." : "No research projects have been saved yet."}</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              {fa
                ? "یک دارو را بررسی کنید، اهداف مولکولی و مسیرهای مرتبط را انتخاب کنید و پرونده پژوهشی را ذخیره کنید."
                : "Explore a drug, review its molecular targets and pathways, then save a research dossier."}
            </p>
          </div>
        )}

        <div className="mt-5 border-t border-slate-700/70 pt-4">
          <PharmaResearchNote lang={lang} />
        </div>
      </div>
    </section>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Language = "en" | "fa";
type TaskStatus = "todo" | "in_progress" | "blocked" | "completed" | "cancelled";
type Priority = "low" | "normal" | "high";
type MilestoneStatus = "planned" | "in_progress" | "completed" | "at_risk";
type Task = {
  id: string; title: string; description: string; status: TaskStatus;
  priority: Priority; due_date: string; milestone_id: string | null;
};
type Milestone = { id: string; title: string; description: string; due_date: string; status: MilestoneStatus };
type Artifact = { id: string; title: string; artifact_type: string; external_ref?: string };
type ClaimStatus = "draft" | "under_review" | "revised" | "withdrawn";
type ClaimEvidence = { id: string; artifact_id: string; relationship: "supports" | "challenges" | "contextualizes"; notes: string; validation?: string };
type Claim = { id: string; claim_text: string; claim_type: string; section_ref: string; status: ClaimStatus; evidence: ClaimEvidence[] };
type Deviation = { id: string; title: string; category: string; severity: string; description: string; impact: string; root_cause: string; corrective_action: string; status: string; owner_label: string; due_date: string; artifact_id: string | null; claim_id: string | null };
type Cockpit = {
  progress?: { percentage: number | null; completed: number | null; total: number | null; blocked: number; state: string };
  milestones?: { total: number; completed: number };
  artifacts?: { total: number };
  reviews?: { total: number; needs_attention: number; awaiting_decision: number };
  audit?: { total: number; recent?: Array<{ id: string; action: string; target_type: string; created_at: string | null }> };
  lifecycle?: { status: string };
  health?: { execution: string; quality: string; publication: string };
  quality?: { total_deviations: number; active_deviations: number; high_or_critical_active: number; critical_active: number; overdue_active: number };
  next_actions?: Array<{ key: string; priority: string; count: number; reason: string }>;
};

const taskStatuses: TaskStatus[] = ["todo", "in_progress", "blocked", "completed", "cancelled"];
const priorities: Priority[] = ["low", "normal", "high"];
const milestoneStatuses: MilestoneStatus[] = ["planned", "in_progress", "completed", "at_risk"];

export function ResearchProjectCockpit({ projectId, token, apiUrl }: {
  projectId: number; token: string; apiUrl: string;
}) {
  const [language, setLanguage] = useState<Language>("en");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [deviations, setDeviations] = useState<Deviation[]>([]);
  const [deviationRootCauseDrafts, setDeviationRootCauseDrafts] = useState<Record<string, string>>({});
  const [deviationActionDrafts, setDeviationActionDrafts] = useState<Record<string, string>>({});
  const deviationPersistedRef = useRef<Record<string, { root_cause: string; corrective_action: string }>>({});
  const [deviationTitle, setDeviationTitle] = useState("");
  const [deviationDescription, setDeviationDescription] = useState("");
  const [deviationCategory, setDeviationCategory] = useState("protocol");
  const [deviationSeverity, setDeviationSeverity] = useState("medium");
  const [deviationImpact, setDeviationImpact] = useState("");
  const [deviationOwner, setDeviationOwner] = useState("");
  const [deviationDueDate, setDeviationDueDate] = useState("");
  const [claimText, setClaimText] = useState("");
  const [claimType, setClaimType] = useState("general");
  const [claimSection, setClaimSection] = useState("");
  const [evidenceSelection, setEvidenceSelection] = useState<Record<string, string>>({});
  const [evidenceRelation, setEvidenceRelation] = useState<Record<string, "supports" | "challenges" | "contextualizes">>({});
  const [snapshot, setSnapshot] = useState<Cockpit | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Priority>("normal");
  const [milestoneId, setMilestoneId] = useState("");
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [milestoneDue, setMilestoneDue] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fa = language === "fa";
  const t = useCallback((en: string, faText: string) => fa ? faText : en, [fa]);
  const headers = useCallback((json = false): HeadersInit => ({
    Authorization: `Bearer ${token}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  }), [token]);
  const base = `${apiUrl}/bio/projects/${projectId}/research-core`;

  // The API caps each page at 200 records. Fetch every page so the cockpit
  // does not silently present a partial task/artifact/claim/deviation list.
  const fetchAllPages = useCallback(async <T,>(path: string): Promise<T[]> => {
    const pageSize = 200;
    const fetchPage = async (offset: number) => {
      const response = await fetch(`${base}${path}?limit=${pageSize}&offset=${offset}`, { headers: headers() });
      if (response.status === 401) {
        throw new Error(t("Your session has expired. Please sign in again.", "نشست شما منقضی شده است؛ دوباره وارد شوید."));
      }
      if (!response.ok) {
        throw new Error(t("Could not load all project records. Please retry.", "بارگذاری کامل سوابق پروژه ناموفق بود؛ دوباره تلاش کنید."));
      }
      return response.json() as Promise<{ items?: T[]; total?: number }>;
    };
    const firstPage = await fetchPage(0);
    const items = Array.isArray(firstPage.items) ? [...firstPage.items] : [];
    const total = Number.isFinite(firstPage.total) ? Math.max(0, Number(firstPage.total)) : items.length;
    for (let offset = pageSize; offset < total; offset += pageSize) {
      const page = await fetchPage(offset);
      if (Array.isArray(page.items)) items.push(...page.items);
    }
    return items;
  }, [base, headers, t]);

  useEffect(() => {
    const lang = document.documentElement.lang.toLowerCase();
    setLanguage(lang.startsWith("fa") ? "fa" : "en");
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [taskItems, milestoneRes, cockpitRes, artifactItems, claimItems, deviationItems] = await Promise.all([
        fetchAllPages<Task>("/tasks"),
        fetch(`${base}/milestones`, { headers: headers() }),
        fetch(`${base}/cockpit`, { headers: headers() }),
        fetchAllPages<Artifact>("/artifacts"),
        fetchAllPages<Claim>("/claims"),
        fetchAllPages<Deviation>("/deviations"),
      ]);
      if (milestoneRes.status === 401 || cockpitRes.status === 401) {
        throw new Error(t("Your session has expired. Please sign in again.", "نشست شما منقضی شده است؛ دوباره وارد شوید."));
      }
      if (!milestoneRes.ok || !cockpitRes.ok) {
        throw new Error(t("Could not load the project cockpit. Please retry.", "بارگذاری میز کار پروژه ناموفق بود؛ دوباره تلاش کنید."));
      }
      const [milestoneData, cockpitData] = await Promise.all([
        milestoneRes.json() as Promise<{ items?: Milestone[] }>,
        cockpitRes.json() as Promise<Cockpit>,
      ]);
      setTasks(taskItems);
      setMilestones(Array.isArray(milestoneData.items) ? milestoneData.items : []);
      setSnapshot(cockpitData);
      setArtifacts(artifactItems);
      setClaims(claimItems);
      setDeviations(deviationItems);
      // Keep unsaved investigation edits across refreshes and unrelated saves.
      // Drafts are considered clean only when they still match the last persisted value.
      const previousPersisted = deviationPersistedRef.current;
      const nextPersisted = Object.fromEntries(deviationItems.map(d => [d.id, {
        root_cause: d.root_cause || "",
        corrective_action: d.corrective_action || "",
      }]));
      setDeviationRootCauseDrafts(previous => Object.fromEntries(deviationItems.map(d => {
        const draft = previous[d.id];
        const wasDirty = draft !== undefined && draft !== (previousPersisted[d.id]?.root_cause || "");
        return [d.id, wasDirty ? draft : d.root_cause || ""];
      })));
      setDeviationActionDrafts(previous => Object.fromEntries(deviationItems.map(d => {
        const draft = previous[d.id];
        const wasDirty = draft !== undefined && draft !== (previousPersisted[d.id]?.corrective_action || "");
        return [d.id, wasDirty ? draft : d.corrective_action || ""];
      })));
      deviationPersistedRef.current = nextPersisted;
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Unexpected server error.", "خطای پیش‌بینی‌نشده سرور."));
    } finally {
      setLoading(false);
    }
  }, [base, fetchAllPages, headers, t]);

  useEffect(() => { void load(); }, [load]);

  const request = async (path: string, method: "POST" | "PATCH", body: Record<string, unknown>) => {
    const response = await fetch(`${base}${path}`, {
      method, headers: headers(true), body: JSON.stringify(body),
    });
    if (response.status === 401) throw new Error(t("Your session has expired. Please sign in again.", "نشست شما منقضی شده است؛ دوباره وارد شوید."));
    if (!response.ok) {
      const data = await response.json().catch(() => ({})) as { detail?: string };
      throw new Error(data.detail || t("The change could not be saved.", "ذخیره تغییرات ناموفق بود."));
    }
  };

  const addTask = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await request("/tasks", "POST", {
        title: title.trim(), description: description.trim(), due_date: dueDate,
        priority, milestone_id: milestoneId || null,
      });
      setTitle(""); setDescription(""); setDueDate(""); setPriority("normal"); setMilestoneId("");
      setNotice(t("Task saved to this project.", "وظیفه در این پروژه ذخیره شد."));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : t("Could not save task.", "ذخیره وظیفه ناموفق بود.")); }
    finally { setBusy(false); }
  };

  const addMilestone = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!milestoneTitle.trim()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await request("/milestones", "POST", { title: milestoneTitle.trim(), due_date: milestoneDue });
      setMilestoneTitle(""); setMilestoneDue("");
      setNotice(t("Milestone saved to this project.", "مرحله کلیدی در پروژه ذخیره شد."));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : t("Could not save milestone.", "ذخیره مرحله ناموفق بود.")); }
    finally { setBusy(false); }
  };

  const addClaim = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!claimText.trim()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await request("/claims", "POST", {
        claim_text: claimText.trim(), claim_type: claimType.trim() || "general",
        section_ref: claimSection.trim(), status: "draft",
      });
      setClaimText(""); setClaimSection(""); setClaimType("general");
      setNotice(t("Research claim saved.", "ادعای پژوهشی ذخیره شد."));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : t("Could not save claim.", "ذخیره ادعا ناموفق بود.")); }
    finally { setBusy(false); }
  };

  const linkEvidence = async (claim: Claim) => {
    const artifactId = evidenceSelection[claim.id];
    if (!artifactId) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await request(`/claims/${claim.id}/evidence`, "POST", {
        artifact_id: artifactId,
        relationship: evidenceRelation[claim.id] || "supports",
      });
      setNotice(t("Evidence link saved; scientific validity remains unassessed.", "پیوند شاهد ذخیره شد؛ اعتبار علمی هنوز ارزیابی نشده است."));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : t("Could not link evidence.", "اتصال شاهد ناموفق بود.")); }
    finally { setBusy(false); }
  };

  const updateClaimStatus = async (claim: Claim, status: ClaimStatus) => {
    setBusy(true); setError(""); setNotice("");
    try {
      await request(`/claims/${claim.id}`, "PATCH", { status });
      setNotice(t("Claim status updated.", "وضعیت ادعا به‌روزرسانی شد."));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : t("Could not update claim.", "به‌روزرسانی ادعا ناموفق بود.")); }
    finally { setBusy(false); }
  };

  const addDeviation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!deviationTitle.trim() || !deviationDescription.trim()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await request("/deviations", "POST", { title: deviationTitle.trim(),
        description: deviationDescription.trim(), category: deviationCategory,
        severity: deviationSeverity, impact: deviationImpact.trim(),
        owner_label: deviationOwner.trim(), due_date: deviationDueDate || null });
      setDeviationTitle(""); setDeviationDescription(""); setDeviationImpact(""); setDeviationOwner(""); setDeviationDueDate("");
      setNotice(t("Quality deviation recorded.", "انحراف کیفی ثبت شد."));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : t("Could not save deviation.", "ثبت انحراف ناموفق بود.")); }
    finally { setBusy(false); }
  };
  const updateDeviation = async (d: Deviation, patch: Record<string, unknown>) => {
    setBusy(true); setError(""); setNotice("");
    try {
      await request(`/deviations/${d.id}`, "PATCH", patch);
      setNotice(t("Quality investigation saved.", "بررسی کیفی ذخیره شد."));
      await load();
    }
    catch (e) { setError(e instanceof Error ? e.message : t("Could not update quality record.", "به‌روزرسانی رکورد کیفی ناموفق بود.")); }
    finally { setBusy(false); }
  };
  const saveDeviationInvestigation = async (d: Deviation) => {
    await updateDeviation(d, {
      root_cause: deviationRootCauseDrafts[d.id] ?? d.root_cause,
      corrective_action: deviationActionDrafts[d.id] ?? d.corrective_action,
    });
  };

  const updateTask = async (task: Task, patch: Partial<Task>) => {
    setBusy(true); setError(""); setNotice("");
    try {
      await request(`/tasks/${task.id}`, "PATCH", patch as Record<string, unknown>);
      setNotice(t("Task updated.", "وظیفه به‌روزرسانی شد."));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : t("Could not update task.", "به‌روزرسانی وظیفه ناموفق بود.")); }
    finally { setBusy(false); }
  };

  const updateMilestone = async (milestone: Milestone, status: MilestoneStatus) => {
    setBusy(true); setError(""); setNotice("");
    try {
      await request(`/milestones/${milestone.id}`, "PATCH", { status });
      setNotice(t("Milestone updated.", "وضعیت مرحله به‌روزرسانی شد."));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : t("Could not update milestone.", "به‌روزرسانی مرحله ناموفق بود.")); }
    finally { setBusy(false); }
  };

  const progress = snapshot?.progress;
  const pct = progress?.percentage;

  const exportReport = () => {
    const safe = (value: unknown) => String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");
    const lines = [
      "# Research Project Report",
      "",
      `Generated: ${new Date().toISOString()}`,
      `Project ID: ${projectId}`,
      "",
      "## Executive snapshot",
      `- Lifecycle: ${safe(snapshot?.lifecycle?.status || "unknown")}`,
      `- Progress: ${pct == null ? "Not measured" : `${pct}% (${progress?.completed}/${progress?.total} tasks)`}`,
      `- Blocked tasks: ${safe(progress?.blocked ?? 0)}`,
      `- Milestones: ${safe(snapshot?.milestones?.completed ?? 0)}/${safe(snapshot?.milestones?.total ?? 0)} completed`,
      `- Registered artifacts: ${safe(snapshot?.artifacts?.total ?? 0)}`,
      `- Review cycles: ${safe(snapshot?.reviews?.total ?? 0)}; attention required: ${safe(snapshot?.reviews?.needs_attention ?? 0)}; awaiting decision: ${safe(snapshot?.reviews?.awaiting_decision ?? 0)}`,
      "",
      "## Project milestones",
      "| Milestone | Status | Due date |",
      "|---|---|---|",
      ...(milestones.length ? milestones.map(m => `| ${safe(m.title)} | ${safe(m.status)} | ${safe(m.due_date || "—")} |`) : ["| No milestones recorded | — | — |"]),
      "",
      "## Project tasks",
      "| Task | Status | Priority | Due date |",
      "|---|---|---|---|",
      ...(tasks.length ? tasks.map(task => `| ${safe(task.title)} | ${safe(task.status)} | ${safe(task.priority)} | ${safe(task.due_date || "—")} |`) : ["| No tasks recorded | — | — |"]),
      "",
      "## Quality deviations",
      "| Deviation | Severity | Status | Owner | Due date |",
      "|---|---|---|---|---|",
      ...(deviations.length ? deviations.map(d => `| ${safe(d.title)} | ${safe(d.severity)} | ${safe(d.status)} | ${safe(d.owner_label || "—")} | ${safe(d.due_date || "—")} |`) : ["| No deviations recorded | — | — | — | — |"]),
      "",
      "### Investigation records",
      ...(deviations.length ? deviations.flatMap(d => [
        `#### ${safe(d.title)}`,
        `- Root cause: ${safe(d.root_cause || "Not documented")}`,
        `- Corrective action: ${safe(d.corrective_action || "Not documented")}`,
      ]) : ["No investigation records."]),
      "",
      "## Research claims and evidence links",
      ...(claims.length ? claims.flatMap(claim => [
        `### ${safe(claim.claim_text)}`,
        `- Type: ${safe(claim.claim_type)}; section: ${safe(claim.section_ref || "—")}; status: ${safe(claim.status)}`,
        ...(claim.evidence?.length ? claim.evidence.map(e => {
          const artifact = artifacts.find(a => a.id === e.artifact_id);
          return `- ${safe(e.relationship)}: ${safe(artifact?.title || e.artifact_id)}${e.validation ? `; validation: ${safe(e.validation)}` : ""}${e.notes ? `; notes: ${safe(e.notes)}` : ""}`;
        }) : ["- No evidence linked."]),
      ]) : ["No research claims recorded."]),
      "",
      "## Artifact register",
      ...(artifacts.length ? artifacts.map(a => `- ${safe(a.title)} (${safe(a.artifact_type)})${a.external_ref ? ` — ${safe(a.external_ref)}` : ""}`) : ["No artifacts recorded."]),
      "",
      "## Recent audit events",
      ...(snapshot?.audit?.recent?.length ? snapshot.audit.recent.map(event => `- ${safe(event.created_at || "Date unavailable")}: ${safe(event.action)} — ${safe(event.target_type)} (${safe(event.id)})`) : ["No recent audit events available in the cockpit snapshot."]),
      "",
      "## Recommended next actions",
      ...(snapshot?.next_actions?.length ? snapshot.next_actions.map(action => `- ${safe(action.priority)}: ${safe(action.reason)} (${safe(action.count)}; ${safe(action.key)})`) : ["No next actions reported."]),
      "",
      "## Data quality and readiness",
      "- Execution health: unknown until dedicated evidence is recorded.",
      `- Quality signal: ${safe(snapshot?.health?.quality || "unknown")}; active deviations: ${safe(snapshot?.quality?.active_deviations ?? 0)}; high/critical active: ${safe(snapshot?.quality?.high_or_critical_active ?? 0)}; overdue active: ${safe(snapshot?.quality?.overdue_active ?? 0)}.`,
      `- Traceability coverage: ${claims.length} claims, ${claims.reduce((n, claim) => n + (claim.evidence?.length || 0), 0)} claim-evidence links, ${artifacts.length} artifacts.`,
      "- Publication readiness: unknown until publication evidence is recorded.",
      "- This report reflects persisted project records available at export time; it is not a scientific, regulatory or ethics approval.",
      "",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `research-project-${projectId}-report.md`;
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
  };
  const field = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800";
  const label = "mb-1 block text-xs font-bold text-slate-700";

  return (
    <section dir={fa ? "rtl" : "ltr"} lang={language} className="space-y-5 rounded-3xl border border-cyan-200/20 bg-slate-950/[.96] p-5 text-white shadow-xl md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[.2em] text-cyan-300">{t("PERSISTENT RESEARCH OPERATIONS", "مدیریت پایدار عملیات پژوهش")}</p>
          <h3 className="mt-2 text-2xl font-black">{t("Research Project Cockpit", "میز فرمان پروژه پژوهشی")}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">{t("Tasks, milestones and progress are saved to your authenticated project record.", "وظایف، مراحل کلیدی و پیشرفت در پرونده احراز هویت‌شده پروژه ذخیره می‌شوند.")}</p>
        </div>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={exportReport} disabled={loading || !snapshot} className="rounded-xl border border-emerald-200/25 px-4 py-2 text-xs font-bold text-emerald-100 disabled:opacity-40">{t("Export report", "خروجی گزارش")}</button><button type="button" onClick={() => void load()} disabled={loading || busy} className="rounded-xl border border-white/15 px-4 py-2 text-xs font-bold text-cyan-100 disabled:opacity-40">{t("Refresh", "به‌روزرسانی")}</button></div>
      </div>

      {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-100">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 p-3 text-sm text-emerald-100">{notice}</p>}

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-white/[.04] p-4"><p className="text-xs text-slate-400">{t("Measured progress", "پیشرفت اندازه‌گیری‌شده")}</p><p className="mt-2 text-2xl font-black text-cyan-200">{pct == null ? "—" : `${pct}%`}</p><p className="mt-1 text-[11px] text-slate-500">{pct == null ? t("Not measured yet", "هنوز قابل اندازه‌گیری نیست") : `${progress?.completed}/${progress?.total} ${t("completed", "انجام‌شده")}`}</p></div>
        <div className="rounded-2xl border border-white/10 bg-white/[.04] p-4"><p className="text-xs text-slate-400">{t("Blocked tasks", "وظایف مسدود")}</p><p className="mt-2 text-2xl font-black text-rose-200">{progress?.blocked ?? "—"}</p></div>
        <div className="rounded-2xl border border-white/10 bg-white/[.04] p-4"><p className="text-xs text-slate-400">{t("Milestones", "مراحل کلیدی")}</p><p className="mt-2 text-2xl font-black text-emerald-200">{snapshot?.milestones?.completed ?? 0}/{snapshot?.milestones?.total ?? 0}</p></div>
        <div className="rounded-2xl border border-white/10 bg-white/[.04] p-4"><p className="text-xs text-slate-400">{t("Registered artifacts", "مستندات ثبت‌شده")}</p><p className="mt-2 text-2xl font-black text-white">{snapshot?.artifacts?.total ?? 0}</p></div>
      </div>
      {pct != null && <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-emerald-300" style={{ width: `${pct}%` }} /></div>}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[.035] p-4">
          <div className="flex items-center justify-between gap-2"><h4 className="font-extrabold">{t("Decision queue", "صف تصمیم‌ها و اقدامات")}</h4><span className="text-[10px] text-slate-500">{t("Derived from saved records", "مبتنی بر سوابق ذخیره‌شده")}</span></div>
          {!snapshot?.next_actions?.length ? <p className="text-sm text-slate-400">{t("No pending system-generated actions from the records currently available.", "بر اساس سوابق فعلی، اقدام معوقی از سوی سامانه شناسایی نشده است.")}</p> : snapshot.next_actions.map(action => <article key={action.key} className="rounded-xl border border-amber-200/15 bg-amber-200/[.04] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-bold text-amber-100">{action.key === "review_attention" ? t("Review attention required", "نیازمند رسیدگی به بازبینی") : action.key === "review_follow_up" ? t("Review decision pending", "در انتظار تصمیم بازبینی") : t("Register first research artifact", "ثبت نخستین مستند پژوهشی")}</p><span className="text-xs text-slate-400">{action.count > 0 ? action.count : t("Action", "اقدام")}</span></div><p className="mt-1 text-xs leading-5 text-slate-400">{action.reason}</p></article>)}
        </div>
        <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[.035] p-4">
          <h4 className="font-extrabold">{t("Project health signals", "شاخص‌های سلامت پروژه")}</h4>
          {(["execution", "quality", "publication"] as const).map(key => {
            const status = snapshot?.health?.[key] ?? "unknown";
            const label = status === "needs_attention" ? t("Needs attention", "نیازمند رسیدگی") : status === "recorded" ? t("Recorded; no active critical/overdue items", "ثبت‌شده؛ بدون مورد بحرانی/معوق فعال") : status === "not_assessed" ? t("Not assessed", "ارزیابی‌نشده") : t("Unknown — evidence not available", "نامشخص — شواهد در دسترس نیست");
            return <div key={key} className="flex items-center justify-between gap-3 border-b border-white/5 pb-2 last:border-0"><span className="text-sm text-slate-300">{t(key === "execution" ? "Execution" : key === "quality" ? "Quality" : "Publication", key === "execution" ? "اجرا" : key === "quality" ? "کیفیت" : "انتشار")}</span><span className="rounded-full border border-slate-400/20 px-2.5 py-1 text-[10px] font-bold text-slate-300">{label}</span></div>;
          })}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl bg-white/[.04] p-3"><p className="text-[10px] text-slate-400">{t("Active", "فعال")}</p><p className="mt-1 text-lg font-black">{snapshot?.quality?.active_deviations ?? 0}</p></div>
            <div className="rounded-xl bg-white/[.04] p-3"><p className="text-[10px] text-slate-400">{t("High / critical", "زیاد / بحرانی")}</p><p className="mt-1 text-lg font-black text-amber-200">{snapshot?.quality?.high_or_critical_active ?? 0}</p></div>
            <div className="rounded-xl bg-white/[.04] p-3"><p className="text-[10px] text-slate-400">{t("Overdue", "معوق")}</p><p className="mt-1 text-lg font-black text-amber-200">{snapshot?.quality?.overdue_active ?? 0}</p></div>
          </div>
          <p className="text-[11px] leading-5 text-slate-500">{t("Quality status reflects recorded deviations only; it is not a compliance certification or a general quality rating.", "وضعیت کیفیت فقط بر پایه انحرافات ثبت‌شده است و گواهی انطباق یا ارزیابی جامع کیفیت محسوب نمی‌شود.")}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={addMilestone} className="space-y-3 rounded-2xl border border-white/10 bg-white/[.035] p-4">
          <h4 className="font-extrabold">{t("Add a milestone", "افزودن مرحله کلیدی")}</h4>
          <label className="block"><span className={label}>{t("Milestone title", "عنوان مرحله")}</span><input required maxLength={200} value={milestoneTitle} onChange={e => setMilestoneTitle(e.target.value)} className={field} /></label>
          <label className="block"><span className={label}>{t("Target date", "تاریخ هدف")}</span><input type="date" value={milestoneDue} onChange={e => setMilestoneDue(e.target.value)} className={field} /></label>
          <button disabled={busy || !milestoneTitle.trim()} className="rounded-xl bg-emerald-300 px-4 py-2.5 text-sm font-black text-slate-950 disabled:opacity-40">{t("Save milestone", "ذخیره مرحله")}</button>
        </form>

        <form onSubmit={addTask} className="space-y-3 rounded-2xl border border-white/10 bg-white/[.035] p-4">
          <h4 className="font-extrabold">{t("Add a project task", "افزودن وظیفه پروژه")}</h4>
          <label className="block"><span className={label}>{t("Task title", "عنوان وظیفه")}</span><input required maxLength={200} value={title} onChange={e => setTitle(e.target.value)} className={field} /></label>
          <label className="block"><span className={label}>{t("Description", "شرح")}</span><textarea maxLength={4000} rows={2} value={description} onChange={e => setDescription(e.target.value)} className={field} /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block"><span className={label}>{t("Due date", "موعد")}</span><input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className={field} /></label>
            <label className="block"><span className={label}>{t("Priority", "اولویت")}</span><select value={priority} onChange={e => setPriority(e.target.value as Priority)} className={field}>{priorities.map(p => <option key={p} value={p}>{t(p[0].toUpperCase()+p.slice(1), p==="low"?"کم":p==="high"?"زیاد":"معمولی")}</option>)}</select></label>
          </div>
          <label className="block"><span className={label}>{t("Milestone", "مرحله کلیدی")}</span><select value={milestoneId} onChange={e => setMilestoneId(e.target.value)} className={field}><option value="">{t("No milestone", "بدون مرحله")}</option>{milestones.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label>
          <button disabled={busy || !title.trim()} className="rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-black text-slate-950 disabled:opacity-40">{t("Save task", "ذخیره وظیفه")}</button>
        </form>
      </div>

      <div className="space-y-3">
        <h4 className="font-extrabold">{t("Milestone timeline", "خط زمانی مراحل کلیدی")}</h4>
        {loading ? <p className="text-sm text-slate-400">{t("Loading saved records…", "در حال بارگذاری اطلاعات ذخیره‌شده…")}</p> : milestones.length === 0 ? <p className="rounded-xl border border-dashed border-white/15 p-4 text-sm text-slate-400">{t("No milestones recorded yet.", "هنوز مرحله کلیدی ثبت نشده است.")}</p> : milestones.map(m => (
          <article key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.035] p-3">
            <div><p className="font-bold">{m.title}</p><p className="mt-1 text-xs text-slate-400">{m.due_date || t("No target date", "بدون تاریخ هدف")}</p></div>
            <select aria-label={t("Milestone status", "وضعیت مرحله")} disabled={busy} value={m.status} onChange={e => void updateMilestone(m, e.target.value as MilestoneStatus)} className="rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white">{milestoneStatuses.map(s => <option key={s} value={s}>{t(s==="planned"?"Planned":s==="in_progress"?"In progress":s==="completed"?"Completed":"At risk", s==="planned"?"برنامه‌ریزی‌شده":s==="in_progress"?"در حال انجام":s==="completed"?"تکمیل‌شده":"در معرض خطر")}</option>)}</select>
          </article>
        ))}
      </div>

      <div className="space-y-3">
        <h4 className="font-extrabold">{t("Task register", "فهرست وظایف")}</h4>
        {!loading && tasks.length === 0 && <p className="rounded-xl border border-dashed border-white/15 p-4 text-sm text-slate-400">{t("No tasks yet. Add the first task above; progress will be measured from saved non-cancelled tasks.", "هنوز وظیفه‌ای ثبت نشده است. اولین وظیفه را اضافه کنید؛ پیشرفت بر اساس وظایف ذخیره‌شده و لغونشده محاسبه می‌شود.")}</p>}
        {tasks.map(task => (
          <article key={task.id} className="grid gap-3 rounded-xl border border-white/10 bg-white/[.035] p-3 md:grid-cols-[1fr_auto_auto] md:items-center">
            <div><p className="font-bold">{task.title}</p><p className="mt-1 text-xs text-slate-400">{task.description || t("No description", "بدون شرح")} · {task.due_date || t("No due date", "بدون موعد")} · {milestones.find(m => m.id === task.milestone_id)?.title || t("Unassigned milestone", "بدون مرحله")}</p></div>
            <select aria-label={t("Task status", "وضعیت وظیفه")} disabled={busy} value={task.status} onChange={e => void updateTask(task, { status: e.target.value as TaskStatus })} className="rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white">{taskStatuses.map(s => <option key={s} value={s}>{t(s==="todo"?"To do":s==="in_progress"?"In progress":s==="blocked"?"Blocked":s==="completed"?"Completed":"Cancelled", s==="todo"?"برای انجام":s==="in_progress"?"در حال انجام":s==="blocked"?"مسدود":s==="completed"?"انجام‌شده":"لغوشده")}</option>)}</select>
            <select aria-label={t("Task priority", "اولویت وظیفه")} disabled={busy} value={task.priority} onChange={e => void updateTask(task, { priority: e.target.value as Priority })} className="rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white">{priorities.map(p => <option key={p} value={p}>{t(p[0].toUpperCase()+p.slice(1), p==="low"?"کم":p==="high"?"زیاد":"معمولی")}</option>)}</select>
          </article>
        ))}
      </div>
      <section className="space-y-3 rounded-2xl border border-cyan-300/15 bg-cyan-300/[.035] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-extrabold">{t("Claim & evidence traceability", "ردیابی ادعا و شواهد")}</h4>
          <span className="text-[10px] text-slate-400">{claims.length} {t("registered claims", "ادعای ثبت‌شده")}</span>
        </div>
        <p className="text-xs leading-5 text-slate-400">{t("Connect a research statement to a registered project artifact. A link records provenance; it does not validate the claim.", "هر ادعای پژوهشی را به یک سند ثبت‌شده در پروژه وصل کنید. این پیوند منشأ شواهد را ثبت می‌کند و به‌معنای تأیید ادعا نیست.")}</p>
        <form onSubmit={addClaim} className="grid gap-2 md:grid-cols-[1fr_150px_180px_auto]">
          <input value={claimText} onChange={e => setClaimText(e.target.value)} required maxLength={8000} placeholder={t("Write a research claim…", "ادعای پژوهشی را بنویسید…")} className={field} />
          <input value={claimType} onChange={e => setClaimType(e.target.value)} maxLength={40} placeholder={t("Claim type", "نوع ادعا")} className={field} />
          <input value={claimSection} onChange={e => setClaimSection(e.target.value)} maxLength={200} placeholder={t("Section reference", "ارجاع به بخش")} className={field} />
          <button disabled={busy || !claimText.trim()} className="rounded-xl bg-cyan-300 px-4 py-2 text-xs font-black text-slate-950 disabled:opacity-40">{t("Add claim", "ثبت ادعا")}</button>
        </form>
        {claims.length === 0 ? <p className="rounded-xl border border-dashed border-white/10 p-3 text-xs text-slate-400">{t("No claims recorded yet.", "هنوز ادعایی ثبت نشده است.")}</p> : claims.map(claim => (
          <article key={claim.id} className="space-y-3 rounded-xl border border-white/10 bg-slate-900/70 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{claim.claim_text}</p><p className="mt-1 text-[10px] text-slate-500">{claim.claim_type} · {claim.section_ref || t("No section reference", "بدون ارجاع بخش")}</p></div>
              <select aria-label={t("Claim status", "وضعیت ادعا")} disabled={busy} value={claim.status} onChange={e => void updateClaimStatus(claim, e.target.value as ClaimStatus)} className="rounded-lg border border-white/15 bg-slate-950 px-2 py-2 text-[10px] text-white">
                <option value="draft">{t("Draft", "پیش‌نویس")}</option><option value="under_review">{t("Under review", "در حال بررسی")}</option><option value="revised">{t("Revised", "بازنگری‌شده")}</option><option value="withdrawn">{t("Withdrawn", "کنارگذاشته‌شده")}</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] text-slate-400">{claim.evidence.length} {t("linked artifacts", "سند پیوندخورده")}</span>
              <span className="text-[10px] text-amber-200">{t("Scientific assessment: not assessed", "ارزیابی علمی: انجام‌نشده")}</span>
            </div>
            {claim.evidence.map(e => <p key={e.id} className="text-[11px] text-slate-300">{artifacts.find(a => a.id === e.artifact_id)?.title || e.artifact_id} · {e.relationship} · {t("not independently validated", "بدون اعتبارسنجی مستقل")}</p>)}
            {artifacts.length > 0 && <div className="flex flex-wrap gap-2">
              <select aria-label={t("Select evidence artifact", "انتخاب سند شاهد")} value={evidenceSelection[claim.id] || ""} onChange={e => setEvidenceSelection(v => ({ ...v, [claim.id]: e.target.value }))} className={field + " min-w-[180px] flex-1"}>
                <option value="">{t("Choose registered artifact…", "یک سند ثبت‌شده انتخاب کنید…")}</option>
                {artifacts.filter(a => !claim.evidence.some(e => e.artifact_id === a.id)).map(a => <option key={a.id} value={a.id}>{a.title} ({a.artifact_type})</option>)}
              </select>
              <select aria-label={t("Evidence relationship", "نوع رابطه شاهد")} value={evidenceRelation[claim.id] || "supports"} onChange={e => setEvidenceRelation(v => ({ ...v, [claim.id]: e.target.value as "supports" | "challenges" | "contextualizes" }))} className={field}>
                <option value="supports">{t("Supports", "پشتیبان")}</option><option value="challenges">{t("Challenges", "متناقض")}</option><option value="contextualizes">{t("Contextualizes", "زمینه‌ای")}</option>
              </select>
              <button type="button" disabled={busy || !evidenceSelection[claim.id]} onClick={() => void linkEvidence(claim)} className="rounded-xl border border-cyan-200/20 px-3 py-2 text-xs font-bold text-cyan-100 disabled:opacity-40">{t("Link evidence", "اتصال شاهد")}</button>
            </div>}
          </article>
        ))}
      </section>

      <section className="space-y-3 rounded-2xl border border-amber-300/15 bg-amber-300/[.025] p-4">
        <div className="flex items-center justify-between gap-2"><h4 className="font-extrabold">{t("Quality deviations & corrective actions", "انحرافات کیفی و اقدامات اصلاحی")}</h4><span className="text-[10px] text-slate-400">{deviations.length} {t("records", "رکورد")}</span></div>
        <p className="text-xs text-slate-400">{t("Record protocol, data, quality, safety or ethics issues. Status is a workflow label, not regulatory certification.", "مشکلات پروتکل، داده، کیفیت، ایمنی یا اخلاق را ثبت کنید. وضعیت‌ها صرفاً برچسب گردش کار هستند، نه گواهی انطباق مقرراتی.")}</p>
        <form onSubmit={addDeviation} className="grid gap-2 md:grid-cols-[1fr_140px_140px]">
          <input value={deviationTitle} onChange={e => setDeviationTitle(e.target.value)} required maxLength={200} placeholder={t("Deviation title", "عنوان انحراف")} className={field} />
          <select value={deviationCategory} onChange={e => setDeviationCategory(e.target.value)} className={field}><option value="protocol">{t("Protocol", "پروتکل")}</option><option value="data">{t("Data", "داده")}</option><option value="quality">{t("Quality", "کیفیت")}</option><option value="safety">{t("Safety", "ایمنی")}</option><option value="ethics">{t("Ethics", "اخلاق")}</option><option value="other">{t("Other", "سایر")}</option></select>
          <select value={deviationSeverity} onChange={e => setDeviationSeverity(e.target.value)} className={field}><option value="low">{t("Low", "کم")}</option><option value="medium">{t("Medium", "متوسط")}</option><option value="high">{t("High", "زیاد")}</option><option value="critical">{t("Critical", "بحرانی")}</option></select>
          <textarea value={deviationDescription} onChange={e => setDeviationDescription(e.target.value)} required maxLength={8000} rows={2} placeholder={t("Describe the observed issue…", "شرح مشکل مشاهده‌شده…")} className={field + " md:col-span-2"} />
          <input value={deviationImpact} onChange={e => setDeviationImpact(e.target.value)} maxLength={4000} placeholder={t("Potential impact (optional)", "پیامد احتمالی (اختیاری)")} className={field} />
          <input value={deviationOwner} onChange={e => setDeviationOwner(e.target.value)} maxLength={120} placeholder={t("Responsible owner (optional)", "مسئول پیگیری (اختیاری)")} className={field} />
          <label className="grid gap-1 text-[10px] text-slate-400">{t("Target date (optional)", "موعد هدف (اختیاری)")}<input type="date" value={deviationDueDate} onChange={e => setDeviationDueDate(e.target.value)} className={field} /></label>
          <button disabled={busy || !deviationTitle.trim() || !deviationDescription.trim()} className="rounded-xl bg-amber-200 px-4 py-2 text-xs font-black text-slate-950 disabled:opacity-40">{t("Record deviation", "ثبت انحراف")}</button>
        </form>
        {deviations.length === 0 ? <p className="text-xs text-slate-400">{t("No quality deviations recorded.", "هنوز انحراف کیفی ثبت نشده است.")}</p> : deviations.map(d => <article key={d.id} className="space-y-2 rounded-xl border border-white/10 bg-slate-900/70 p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{d.title}</p><p className="text-[10px] text-slate-400">{d.category} · {d.severity} · {d.status}</p><p className="mt-1 text-xs text-slate-300">{d.description}</p>{d.impact && <p className="text-[11px] text-amber-100/80">{t("Potential impact", "پیامد احتمالی")}: {d.impact}</p>}<p className="text-[10px] text-slate-400">{d.owner_label ? `${t("Owner", "مسئول")}: ${d.owner_label}` : t("No owner assigned", "مسئولی تعیین نشده")} · {d.due_date || t("No target date", "بدون موعد هدف")}</p>{d.root_cause && <p className="text-[11px] text-slate-400">{t("Root cause", "علت ریشه‌ای")}: {d.root_cause}</p>}{d.corrective_action && <p className="text-[11px] text-slate-400">{t("Corrective action", "اقدام اصلاحی")}: {d.corrective_action}</p>}</div><select aria-label={t("Deviation status", "وضعیت انحراف")} disabled={busy} value={d.status} onChange={e => void updateDeviation(d, { status: e.target.value })} className={field}><option value="open">{t("Open", "باز")}</option><option value="investigating">{t("Investigating", "در حال بررسی")}</option><option value="corrective_action">{t("Corrective action", "اقدام اصلاحی")}</option><option value="implemented">{t("Implemented", "اجراشده")}</option><option value="verified" disabled={!d.corrective_action?.trim()}>{t("Verified", "تأییدشده")}</option><option value="closed">{t("Closed", "بسته")}</option></select></div><div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]"><input value={deviationRootCauseDrafts[d.id] ?? d.root_cause} onChange={e => setDeviationRootCauseDrafts(v => ({ ...v, [d.id]: e.target.value }))} aria-label={t("Root cause", "علت ریشه‌ای")} placeholder={t("Document root cause", "ثبت علت ریشه‌ای")} className={field} /><input value={deviationActionDrafts[d.id] ?? d.corrective_action} onChange={e => setDeviationActionDrafts(v => ({ ...v, [d.id]: e.target.value }))} aria-label={t("Corrective action", "اقدام اصلاحی")} placeholder={t("Document corrective action", "ثبت اقدام اصلاحی")} className={field} /><button type="button" disabled={busy || ((deviationRootCauseDrafts[d.id] ?? d.root_cause) === d.root_cause && (deviationActionDrafts[d.id] ?? d.corrective_action) === d.corrective_action)} onClick={() => void saveDeviationInvestigation(d)} className="rounded-xl border border-cyan-200/20 px-3 py-2 text-xs font-bold text-cyan-100 disabled:opacity-40">{t("Save investigation", "ذخیره بررسی")}</button></div><p className="text-[10px] text-amber-200">{t("Verification is a human quality decision, not GMP/GCP certification.", "تأیید یک تصمیم انسانی در کیفیت است، نه گواهی GMP/GCP.")}</p></article>)}
      </section>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-extrabold">{t("Recent project activity", "فعالیت‌های اخیر پروژه")}</h4><span className="text-[10px] text-slate-500">{snapshot?.audit?.total ?? 0} {t("audit events", "رویداد ثبت‌شده")}</span></div>
        {!snapshot?.audit?.recent?.length ? <p className="rounded-xl border border-dashed border-white/15 p-3 text-sm text-slate-400">{t("No audit activity recorded yet.", "هنوز فعالیتی در دفتر ثبت رویدادها وجود ندارد.")}</p> : snapshot.audit.recent.map(event => <article key={event.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[.025] p-3"><div><p className="text-sm font-semibold text-slate-200">{event.action.replaceAll(".", " · ")}</p><p className="mt-1 text-[10px] text-slate-500">{event.target_type} · {event.target_type === "task" ? t("Task", "وظیفه") : event.target_type === "milestone" ? t("Milestone", "مرحله") : event.target_type}</p></div><time className="text-[10px] text-slate-500">{event.created_at ? new Date(event.created_at).toLocaleString(fa ? "fa-IR" : "en-US") : "—"}</time></article>)}
      </div>
      <p className="text-[11px] leading-5 text-slate-500">{t("Health and publication readiness remain unknown until their dedicated evidence and quality records exist. No completion is inferred from missing data.", "سلامت و آمادگی انتشار تا زمان ثبت شواهد و داده‌های اختصاصی نامشخص باقی می‌ماند؛ داده مفقود به‌عنوان تکمیل‌شده فرض نمی‌شود.")}</p>
    </section>
  );
}

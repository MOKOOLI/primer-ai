"use client";

import { useEffect, useMemo, useState } from "react";
import { calculateReproducibilityCoverage, validateArtifactGraph, type LineageEdge } from "./research-lineage.mjs";

type Language = "en" | "fa";
type ArtifactKind = "dataset" | "protocol" | "analysis" | "result" | "figure" | "table" | "manuscript" | "other";
type Artifact = { id: string; serverId?: string; title: string; kind: ArtifactKind; version: string; source: string; reference: string; status: "recorded" | "reviewed" | "approved" };
type Edge = Omit<LineageEdge, "relationship"> & { id: string; serverId?: string; relationship: "derived" | "used" | "generated" | "supports" };
type AuditEvent = { id: string; action: string; target_type: string; target_id: string; details?: Record<string, unknown>; created_at: string };
type ProjectStatus = "draft" | "active" | "completed" | "archived";
const nextLifecycleTarget = (status: ProjectStatus): ProjectStatus => ({ draft: "active", active: "completed", completed: "active", archived: "draft" } satisfies Record<ProjectStatus, ProjectStatus>)[status];
const kinds: ArtifactKind[] = ["dataset", "protocol", "analysis", "result", "figure", "table", "manuscript", "other"];

const copy = {
  en: {
    eyebrow: "PROJECT TRACEABILITY · REPRODUCIBILITY · LINEAGE",
    title: "Research Lineage & Reproducibility Registry",
    intro: "Register research artifacts, connect their provenance, and document the minimum metadata needed to understand how an output was produced.",
    artifacts: "Research artifact registry", addArtifact: "Add artifact", empty: "No artifacts registered yet.",
    artifactTitle: "Artifact title", kind: "Artifact type", version: "Version / release", source: "Source or origin", reference: "Stable reference / file hash", status: "Documentation status",
    recorded: "Recorded", reviewed: "Reviewed", approved: "Human-approved", remove: "Remove",
    lineage: "Lineage relationships", from: "Source artifact", to: "Derived / target artifact", relationship: "Relationship", addEdge: "Connect artifacts", noEdges: "No lineage relationships yet.",
    derived: "derived from", used: "used by", generated: "generated", supports: "supports",
    manifest: "Reproducibility manifest", datasetVersion: "Dataset version / identifier", protocolVersion: "Protocol / SOP version", analysisMethod: "Analysis method", software: "Software and version", parameters: "Key parameters / configuration", outputReference: "Output identifier / hash", limitations: "Limitations and deviations",
    coverage: "Metadata coverage", documented: "documented", export: "Download manifest JSON", clear: "Clear local editor", removeSavedHint: "Saved server records are append-only here; this control removes only unsaved local records.",
    checks: "Integrity checks", noErrors: "No structural issues detected in the current registry.", cycle: "Lineage cycle detected", duplicate: "Duplicate relationship detected", missing: "Relationship points to a missing artifact", self: "An artifact cannot reference itself",
    project: "Save to an existing account project", chooseProject: "Choose a project", signIn: "Sign in to enable server storage.", loadError: "Could not load your projects.", loadDataError: "Could not load saved research records for this project.", loadingProject: "Loading saved project records…", saveServer: "Save to project database", savedServer: "Saved to your account project", saving: "Saving…", serverError: "Server save failed.", noProject: "Create a project first in your BioAIFlow workspace.", serverHint: "Server storage creates versioned records and audit events. This sends the metadata shown above; do not include patient identifiers or confidential information.",
    auditTitle: "Project audit history", auditEmpty: "No audit events recorded yet.", auditLoading: "Audit history is loaded with the project.", auditTarget: "Target", lifecycleTitle: "Project lifecycle", lifecycleStatus: "Current status", lifecycleUpdate: "Update status", lifecycleSaving: "Updating…", lifecycleConflict: "Status changed elsewhere. Reload the project.", lifecycleError: "Could not update project status.", statusDraft: "Draft", statusActive: "Active", statusCompleted: "Completed", statusArchived: "Archived",
    note: "The server registry stores structured metadata in your authenticated BioAIFlow project. Binary files are not uploaded. Artifact versions are append-only through this API; approval labels remain user-entered and are not authenticated signatures. Metadata coverage does not prove scientific validity or independent reproducibility. Do not enter patient identifiers, confidential data, credentials or sensitive unpublished content."
  },
  fa: {
    eyebrow: "رهگیری پروژه · بازتولیدپذیری · منشأ نتایج",
    title: "ثبت منشأ پژوهش و بازتولیدپذیری",
    intro: "مستندات و خروجی‌های پژوهش را ثبت کنید، ارتباط منشأ آن‌ها را بسازید و حداقل فراداده لازم برای فهم مسیر تولید هر خروجی را مستند کنید.",
    artifacts: "ثبت مستندات و خروجی‌های پژوهش", addArtifact: "افزودن مستند", empty: "هنوز مستندی ثبت نشده است.",
    artifactTitle: "عنوان مستند یا خروجی", kind: "نوع مستند", version: "نسخه / انتشار", source: "منبع یا منشأ", reference: "شناسه پایدار / هش فایل", status: "وضعیت مستندسازی",
    recorded: "ثبت‌شده", reviewed: "بازبینی‌شده", approved: "تأییدشده توسط انسان", remove: "حذف",
    lineage: "ارتباطات منشأ پژوهش", from: "مستند مبدأ", to: "مستند مقصد / مشتق‌شده", relationship: "نوع ارتباط", addEdge: "اتصال مستندها", noEdges: "هنوز ارتباطی ثبت نشده است.",
    derived: "مشتق‌شده از", used: "استفاده‌شده در", generated: "تولید کرده", supports: "پشتیبانی می‌کند از",
    manifest: "شناسنامه بازتولیدپذیری", datasetVersion: "نسخه / شناسه مجموعه‌داده", protocolVersion: "نسخه پروتکل / SOP", analysisMethod: "روش تحلیل", software: "نرم‌افزار و نسخه", parameters: "پارامترها / تنظیمات کلیدی", outputReference: "شناسه خروجی / هش", limitations: "محدودیت‌ها و انحرافات",
    coverage: "پوشش فراداده", documented: "مورد مستند", export: "دریافت شناسنامه JSON", clear: "پاک‌کردن ویرایشگر محلی", removeSavedHint: "مستندهای ذخیره‌شده در سرور در این بخش فقط افزایشی هستند؛ این کنترل فقط موارد ذخیره‌نشده محلی را حذف می‌کند.",
    checks: "کنترل‌های یکپارچگی", noErrors: "در ساختار فعلی ثبت، مشکل ساختاری شناسایی نشد.", cycle: "در گراف منشأ، چرخه شناسایی شد", duplicate: "ارتباط تکراری ثبت شده است", missing: "ارتباط به مستند ناموجود اشاره می‌کند", self: "یک مستند نمی‌تواند به خودش ارجاع دهد",
    project: "ذخیره در پرونده موجود حساب کاربری", chooseProject: "انتخاب پرونده", signIn: "برای ذخیره‌سازی پایدار وارد حساب شوید.", loadError: "دریافت فهرست پرونده‌ها ناموفق بود.", loadDataError: "بازیابی اطلاعات پژوهشی ذخیره‌شده در این پرونده ناموفق بود.", loadingProject: "در حال بازیابی اطلاعات ذخیره‌شده…", saveServer: "ذخیره در پایگاه داده پرونده", savedServer: "در پرونده حساب شما ذخیره شد", saving: "در حال ذخیره…", serverError: "ذخیره‌سازی روی سرور ناموفق بود.", noProject: "ابتدا در فضای کار BioAIFlow یک پرونده ایجاد کنید.", serverHint: "ذخیره‌سازی سرور، مستندات نسخه‌بندی‌شده و رویدادهای ممیزی ایجاد می‌کند. فقط فراداده نمایش‌داده‌شده ارسال می‌شود؛ شناسه بیمار یا اطلاعات محرمانه وارد نکنید.",
    auditTitle: "تاریخچه ممیزی پرونده", auditEmpty: "هنوز رویداد ممیزی ثبت نشده است.", auditLoading: "تاریخچه ممیزی همراه پرونده بازیابی می‌شود.", auditTarget: "موضوع", lifecycleTitle: "چرخه عمر پروژه", lifecycleStatus: "وضعیت فعلی", lifecycleUpdate: "به‌روزرسانی وضعیت", lifecycleSaving: "در حال به‌روزرسانی…", lifecycleConflict: "وضعیت در جای دیگری تغییر کرده است؛ پرونده را دوباره بارگذاری کنید.", lifecycleError: "به‌روزرسانی وضعیت پروژه ناموفق بود.", statusDraft: "پیش‌نویس", statusActive: "فعال", statusCompleted: "تکمیل‌شده", statusArchived: "بایگانی‌شده",
    note: "ثبت سرور، فراداده ساختاریافته را در پرونده احراز هویت‌شده BioAIFlow ذخیره می‌کند؛ فایل باینری بارگذاری نمی‌شود. نسخه‌های مستندات از طریق این API فقط افزایشی هستند؛ برچسب تأیید همچنان ورودی کاربر است و امضای معتبر محسوب نمی‌شود. پوشش فراداده اعتبار علمی یا بازتولید مستقل را اثبات نمی‌کند. شناسه بیمار، داده محرمانه، گذرواژه یا محتوای حساس منتشرنشده وارد نکنید."
  }
} as const;

export function ResearchLineageRegistry({ language = "en", onSummaryChange }: { language?: Language; onSummaryChange?: (value: string | null) => void }) {
  const fa = language === "fa";
  const t = copy[language];
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [nextId, setNextId] = useState(1);
  const [draft, setDraft] = useState({ datasetVersion: "", protocolVersion: "", analysisMethod: "", software: "", parameters: "", outputReference: "", limitations: "" });
  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [relationship, setRelationship] = useState<"derived" | "used" | "generated" | "supports">("derived");
  const [projects, setProjects] = useState<Array<{ id: number; title: string }>>([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [serverBusy, setServerBusy] = useState(false);
  const [serverSaved, setServerSaved] = useState(false);
  const [projectLoading, setProjectLoading] = useState(false);
  const [manifestServerId, setManifestServerId] = useState("");
  const [serverMessage, setServerMessage] = useState("");
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>("draft");
  const [lifecycleTarget, setLifecycleTarget] = useState<ProjectStatus>("active");
  const [lifecycleBusy, setLifecycleBusy] = useState(false);
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";

  useEffect(() => {
    let cancelled = false;
    const loadProjects = async () => {
      const token = window.sessionStorage.getItem("token") || "";
      await Promise.resolve();
      if (cancelled) return;
      setAccessToken(token);
      if (!token) return;
      try {
        const response = await fetch(`${apiBase}/bio/projects`, { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error(t.loadError);
        const data = await response.json() as { projects?: Array<{ id: number; title: string }> };
        if (!cancelled) setProjects(Array.isArray(data.projects) ? data.projects : []);
      } catch {
        if (!cancelled) setServerMessage(t.loadError);
      }
    };
    void loadProjects();
    return () => { cancelled = true; };
  }, [apiBase, t.loadError]);

  useEffect(() => {
    if (!accessToken || !selectedProject) return;
    let cancelled = false;
    const loadSavedProject = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setProjectLoading(true);
      setServerMessage("");
      try {
        const headers = { Authorization: `Bearer ${accessToken}` };
        const base = `${apiBase}/bio/projects/${Number(selectedProject)}/research-core`;
        const listResponse = await fetch(`${base}/artifacts?limit=200&offset=0`, { headers });
        if (!listResponse.ok) throw new Error(t.loadDataError);
        const listData = await listResponse.json() as { items?: Array<{
          id: string; title: string; artifact_type: ArtifactKind; external_ref?: string;
          latest_version?: { metadata?: Record<string, unknown>; version_number?: number };
        }> };
        const detailRows = listData.items || [];
        const lineageResponse = await fetch(`${base}/lineage`, { headers });
        if (!lineageResponse.ok) throw new Error(t.loadDataError);
        const lineageData = await lineageResponse.json() as { items?: Array<{ id: string; source_artifact_id: string; target_artifact_id: string; relationship: Edge["relationship"] }> };
        const lifecycleResponse = await fetch(`${base}/lifecycle`, { headers });
        if (!lifecycleResponse.ok) throw new Error(t.loadDataError);
        const lifecycleData = await lifecycleResponse.json() as { status?: ProjectStatus };
        const auditResponse = await fetch(`${base}/audit?limit=50&offset=0`, { headers });
        if (!auditResponse.ok) throw new Error(t.loadDataError);
        const auditData = await auditResponse.json() as { items?: AuditEvent[] };
        if (cancelled) return;
        const restored: Artifact[] = [];
        let restoredManifest = { datasetVersion: "", protocolVersion: "", analysisMethod: "", software: "", parameters: "", outputReference: "", limitations: "" };
        let restoredManifestId = "";
        for (const row of detailRows) {
          const latest = row.latest_version;
          const metadata = latest?.metadata || {};
          if (metadata.document_type === "reproducibility-manifest") {
            restoredManifest = {
              datasetVersion: String(metadata.datasetVersion || ""),
              protocolVersion: String(metadata.protocolVersion || ""),
              analysisMethod: String(metadata.analysisMethod || ""),
              software: String(metadata.software || ""),
              parameters: String(metadata.parameters || ""),
              outputReference: String(metadata.outputReference || ""),
              limitations: String(metadata.limitations || "")
            };
            restoredManifestId = row.id;
            continue;
          }
          restored.push({
            id: row.id, serverId: row.id, title: row.title, kind: row.artifact_type,
            version: String(metadata.local_version || latest?.version_number || ""),
            source: String(metadata.source || ""), reference: String(metadata.external_ref || row.external_ref || ""),
            status: metadata.documentation_status === "approved" || metadata.documentation_status === "reviewed"
              ? metadata.documentation_status : "recorded"
          });
        }
        setArtifacts(restored);
        setAuditEvents(auditData.items || []);
        const restoredStatus = lifecycleData.status || "draft";
        setProjectStatus(restoredStatus);
        setLifecycleTarget(nextLifecycleTarget(restoredStatus));
        setEdges((lineageData.items || []).map((edge) => ({
          id: edge.id, serverId: edge.id, sourceId: edge.source_artifact_id,
          targetId: edge.target_artifact_id, relationship: edge.relationship
        })));
        setDraft(restoredManifest);
        setManifestServerId(restoredManifestId);
        setNextId(restored.length + 1);
        setServerSaved(true);
      } catch (error) {
        if (!cancelled) setServerMessage(error instanceof Error ? error.message : t.loadDataError);
      } finally {
        if (!cancelled) setProjectLoading(false);
      }
    };
    void loadSavedProject();
    return () => { cancelled = true; };
  }, [accessToken, selectedProject, apiBase, t.loadDataError]);

  const errors = useMemo(() => validateArtifactGraph(artifacts, edges), [artifacts, edges]);
  const coverage = useMemo(() => calculateReproducibilityCoverage(draft), [draft]);
  const summary = useMemo(() => JSON.stringify({
    schemaVersion: "1.0",
    artifactCount: artifacts.length,
    relationshipCount: edges.length,
    integrityIssueCount: errors.length,
    reproducibilityMetadata: coverage,
    artifactTypes: artifacts.reduce<Record<string, number>>((counts, item) => ({ ...counts, [item.kind]: (counts[item.kind] || 0) + 1 }), {}),
    documentationStatuses: artifacts.reduce<Record<string, number>>((counts, item) => ({ ...counts, [item.status]: (counts[item.status] || 0) + 1 }), {}),
    manifestFieldsDocumented: coverage.documented
  }), [artifacts, edges, errors, coverage]);

  useEffect(() => { onSummaryChange?.(artifacts.length || edges.length || coverage.documented ? summary : null); }, [summary, artifacts.length, edges.length, coverage.documented, onSummaryChange]);

  const addArtifact = () => {
    const id = `artifact-${nextId}`;
    setServerSaved(false);
    setArtifacts((current) => [...current, { id, title: "", kind: "dataset", version: "", source: "", reference: "", status: "recorded" }]);
    setNextId((value) => value + 1);
  };
  const updateArtifact = (id: string, patch: Partial<Artifact>) => { setServerSaved(false); setArtifacts((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item)); };
  const addEdge = () => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const candidate: Edge = { id: `edge-${edges.length + 1}`, sourceId, targetId, relationship };
    const next = [...edges, candidate];
    if (validateArtifactGraph(artifacts, next).length) return;
    setServerSaved(false);
    setEdges(next);
  };
  const persistToServer = async () => {
    if (!accessToken || !selectedProject || errors.length || serverSaved || projectLoading) return;
    const projectId = Number(selectedProject);
    if (!Number.isInteger(projectId) || projectId <= 0) return;
    setServerBusy(true); setServerMessage("");
    try {
      const headers = { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" };
      const idMap = new Map<string, string>(artifacts.filter((item) => item.serverId).map((item) => [item.id, item.serverId as string]));
      const newArtifactIds = new Map<string, string>();
      for (const item of artifacts) {
        if (!item.title.trim()) continue;
        const metadata = { title: item.title.trim(), artifact_type: item.kind, external_ref: item.reference, local_version: item.version, source: item.source, documentation_status: item.status };
        const response = item.serverId
          ? await fetch(`${apiBase}/bio/projects/${projectId}/research-core/artifacts/${encodeURIComponent(item.serverId)}/versions`, { method: "POST", headers, body: JSON.stringify({ metadata }) })
          : await fetch(`${apiBase}/bio/projects/${projectId}/research-core/artifacts`, {
              method: "POST", headers,
              body: JSON.stringify({ artifact_type: item.kind, title: item.title.trim(), external_ref: item.reference, metadata })
            });
        const data = await response.json().catch(() => ({})) as { id?: string; artifact_id?: string; detail?: string };
        if (!response.ok) throw new Error(data.detail || t.serverError);
        if (!item.serverId) {
          if (!data.id) throw new Error(t.serverError);
          idMap.set(item.id, data.id);
          newArtifactIds.set(item.id, data.id);
        }
      }
      if (coverage.documented > 0) {
        const metadata = { ...draft, metadata_coverage: coverage, document_type: "reproducibility-manifest" };
        const response = manifestServerId
          ? await fetch(`${apiBase}/bio/projects/${projectId}/research-core/artifacts/${encodeURIComponent(manifestServerId)}/versions`, { method: "POST", headers, body: JSON.stringify({ metadata }) })
          : await fetch(`${apiBase}/bio/projects/${projectId}/research-core/artifacts`, {
              method: "POST", headers,
              body: JSON.stringify({ artifact_type: "analysis", title: fa ? "شناسنامه بازتولیدپذیری" : "Reproducibility manifest", metadata })
            });
        const data = await response.json().catch(() => ({})) as { id?: string; detail?: string };
        if (!response.ok) throw new Error(data.detail || t.serverError);
        if (!manifestServerId) setManifestServerId(data.id || "");
      }
      const newEdgeIds = new Map<string, string>();
      for (const edge of edges) {
        if (edge.serverId) continue;
        const source = idMap.get(edge.sourceId), target = idMap.get(edge.targetId);
        if (!source || !target) continue;
        const response = await fetch(`${apiBase}/bio/projects/${projectId}/research-core/lineage`, {
          method: "POST", headers,
          body: JSON.stringify({ source_artifact_id: source, target_artifact_id: target, relationship: edge.relationship })
        });
        const data = await response.json().catch(() => ({})) as { id?: string; detail?: string };
        if (!response.ok || !data.id) throw new Error(data.detail || t.serverError);
        newEdgeIds.set(edge.id, data.id);
        setEdges((current) => current.map((entry) => entry.id === edge.id ? { ...entry, serverId: data.id } : entry));
      }
      setArtifacts((current) => current.map((item) => newArtifactIds.has(item.id) ? { ...item, serverId: newArtifactIds.get(item.id) } : item));
      setEdges((current) => current.map((edge) => newEdgeIds.has(edge.id) ? { ...edge, serverId: newEdgeIds.get(edge.id) } : edge));
      const auditResponse = await fetch(`${apiBase}/bio/projects/${projectId}/research-core/audit?limit=50&offset=0`, { headers });
      if (auditResponse.ok) {
        const auditData = await auditResponse.json() as { items?: AuditEvent[] };
        setAuditEvents(auditData.items || []);
      }
      setServerSaved(true);
      setServerMessage(t.savedServer);
    } catch (error) {
      setServerMessage(error instanceof Error ? error.message : t.serverError);
    } finally { setServerBusy(false); }
  };
  const updateProjectLifecycle = async () => {
    if (!accessToken || !selectedProject || lifecycleBusy || lifecycleTarget === projectStatus) return;
    setLifecycleBusy(true);
    setServerMessage("");
    try {
      const base = `${apiBase}/bio/projects/${Number(selectedProject)}/research-core`;
      const headers = { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" };
      const response = await fetch(`${base}/lifecycle`, { method: "POST", headers,
        body: JSON.stringify({ expected_status: projectStatus, status: lifecycleTarget }) });
      const data = await response.json().catch(() => ({})) as { status?: ProjectStatus; detail?: string };
      if (!response.ok || !data.status) throw new Error(response.status === 409 ? t.lifecycleConflict : data.detail || t.lifecycleError);
      setProjectStatus(data.status);
      setLifecycleTarget(nextLifecycleTarget(data.status));
      const auditResponse = await fetch(`${base}/audit?limit=50&offset=0`, { headers });
      if (auditResponse.ok) {
        const auditData = await auditResponse.json() as { items?: AuditEvent[] };
        setAuditEvents(auditData.items || []);
      }
    } catch (error) {
      setServerMessage(error instanceof Error ? error.message : t.lifecycleError);
    } finally { setLifecycleBusy(false); }
  };
  const exportManifest = () => {
    const payload = { schemaVersion: "1.0", documentType: "research-lineage-and-reproducibility-manifest", exportedAt: new Date().toISOString(), artifacts, relationships: edges, reproducibility: draft, metadataCoverage: coverage, integrityIssues: errors, limitations: ["Server persistence is available only when explicitly saved to an authenticated account project; unsaved edits remain in browser memory.", "Metadata coverage is not evidence of scientific validity or successful replication.", "Human approval labels are user-entered and are not authenticated signatures.", "Do not store patient identifiers or confidential records."] };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "research-lineage-manifest.json"; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const kindLabel = (kind: ArtifactKind) => ({ dataset: fa ? "مجموعه‌داده" : "Dataset", protocol: fa ? "پروتکل / SOP" : "Protocol / SOP", analysis: fa ? "تحلیل" : "Analysis", result: fa ? "نتیجه" : "Result", figure: fa ? "شکل" : "Figure", table: fa ? "جدول" : "Table", manuscript: fa ? "مقاله" : "Manuscript", other: fa ? "سایر" : "Other" })[kind];

  return (
    <section dir={fa ? "rtl" : "ltr"} lang={fa ? "fa" : "en"} className="rounded-3xl border border-sky-200 bg-white p-5 shadow-sm md:p-8" aria-labelledby="research-lineage-title">
      <p className="text-[10px] font-bold uppercase tracking-[.18em] text-sky-700">{t.eyebrow}</p>
      <h2 id="research-lineage-title" className="mt-2 text-2xl font-black text-[#102b3b] md:text-3xl">{t.title}</h2>
      <p className="mt-3 text-sm leading-8 text-slate-600">{t.intro}</p>

      <div className="mt-6 rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
        <h3 className="font-extrabold text-[#102b3b]">{t.project}</h3>
        {!accessToken ? <p className="mt-2 text-sm text-slate-600">{t.signIn}</p> : projects.length === 0 ? <p className="mt-2 text-sm text-slate-600">{t.noProject}</p> : <div className="mt-3 flex flex-wrap gap-3">
          <select aria-label={t.chooseProject} value={selectedProject} onChange={(event) => { setSelectedProject(event.target.value); setAuditEvents([]); setProjectStatus("draft"); setLifecycleTarget("active"); setServerSaved(false); setProjectLoading(false); setServerMessage(""); }} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
            <option value="">{t.chooseProject}</option>
            {projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
          </select>
          <button type="button" disabled={!selectedProject || serverBusy || projectLoading || serverSaved || errors.length > 0 || artifacts.every((item) => !item.title.trim()) && coverage.documented === 0}
            onClick={persistToServer} className="rounded-xl bg-sky-900 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">
            {serverBusy ? t.saving : serverSaved ? t.savedServer : t.saveServer}
          </button>
        </div>}
        {projectLoading && <p role="status" className="mt-2 text-sm text-sky-950">{t.loadingProject}</p>}
        {serverMessage && <p role="status" className="mt-2 text-sm text-sky-950">{serverMessage}</p>}
        {selectedProject && <div className="mt-4 rounded-xl border border-sky-100 bg-white p-3">
          <h4 className="text-sm font-extrabold text-[#102b3b]">{t.lifecycleTitle}</h4>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-600">{t.lifecycleStatus}:</span>
            <strong className="rounded-lg bg-sky-50 px-2 py-1 text-xs text-sky-900">{t[({ draft: "statusDraft", active: "statusActive", completed: "statusCompleted", archived: "statusArchived" } as const)[projectStatus]]}</strong>
            <select aria-label={t.lifecycleTitle} value={lifecycleTarget} onChange={(event) => setLifecycleTarget(event.target.value as ProjectStatus)} className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-2 text-xs">
              {(["draft", "active", "completed", "archived"] as ProjectStatus[]).filter((status) => status !== projectStatus && ({ draft: ["active", "archived"], active: ["completed", "archived"], completed: ["active", "archived"], archived: ["draft"] } as Record<ProjectStatus, ProjectStatus[]>)[projectStatus].includes(status)).map((status) => <option key={status} value={status}>{t[({ draft: "statusDraft", active: "statusActive", completed: "statusCompleted", archived: "statusArchived" } as const)[status]]}</option>)}
            </select>
            <button type="button" disabled={lifecycleBusy || projectLoading} onClick={updateProjectLifecycle} className="rounded-lg bg-sky-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{lifecycleBusy ? t.lifecycleSaving : t.lifecycleUpdate}</button>
          </div>
        </div>}
        <p className="mt-2 text-xs leading-6 text-slate-600">{t.serverHint}</p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-extrabold text-[#102b3b]">{t.artifacts}</h3>
        <button type="button" onClick={addArtifact} className="rounded-xl bg-sky-800 px-4 py-2.5 text-sm font-bold text-white">{t.addArtifact}</button>
      </div>
      {artifacts.length === 0 ? <p className="mt-3 rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">{t.empty}</p> : <div className="mt-4 space-y-3">
        {artifacts.map((item, index) => <article key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 flex items-center justify-between gap-3"><strong className="text-sm text-[#102b3b]">{fa ? "مستند" : "Artifact"} {index + 1}</strong><button type="button" disabled={Boolean(item.serverId)} title={item.serverId ? t.removeSavedHint : undefined} onClick={() => { setServerSaved(false); setArtifacts((current) => current.filter((entry) => entry.id !== item.id)); setEdges((current) => current.filter((edge) => edge.sourceId !== item.id && edge.targetId !== item.id)); }} className="text-xs font-semibold text-rose-700 disabled:cursor-not-allowed disabled:opacity-40">{t.remove}</button></div>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block text-xs font-bold text-slate-700">{t.artifactTitle}<input value={item.title} onChange={(event) => updateArtifact(item.id, { title: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal" /></label>
            <label className="block text-xs font-bold text-slate-700">{t.kind}<select value={item.kind} disabled={Boolean(item.serverId)} onChange={(event) => updateArtifact(item.id, { kind: event.target.value as ArtifactKind })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal">{kinds.map((kind) => <option key={kind} value={kind}>{kindLabel(kind)}</option>)}</select></label>
            <label className="block text-xs font-bold text-slate-700">{t.version}<input value={item.version} onChange={(event) => updateArtifact(item.id, { version: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal" /></label>
            <label className="block text-xs font-bold text-slate-700">{t.source}<input value={item.source} onChange={(event) => updateArtifact(item.id, { source: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal" /></label>
            <label className="block text-xs font-bold text-slate-700">{t.reference}<input value={item.reference} onChange={(event) => updateArtifact(item.id, { reference: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal" /></label>
            <label className="block text-xs font-bold text-slate-700">{t.status}<select value={item.status} onChange={(event) => updateArtifact(item.id, { status: event.target.value as Artifact["status"] })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal"><option value="recorded">{t.recorded}</option><option value="reviewed">{t.reviewed}</option><option value="approved">{t.approved}</option></select></label>
          </div>
        </article>)}
      </div>}

      <div className="mt-7 rounded-2xl border border-slate-200 p-4">
        <h3 className="font-extrabold text-[#102b3b]">{t.lineage}</h3>
        {artifacts.length >= 2 ? <div className="mt-3 grid gap-3 md:grid-cols-4">
          <label className="text-xs font-bold text-slate-700">{t.from}<select value={sourceId} onChange={(event) => setSourceId(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-2 py-2 text-sm">{artifacts.map((item) => <option key={item.id} value={item.id}>{item.title || item.id}</option>)}</select></label>
          <label className="text-xs font-bold text-slate-700">{t.to}<select value={targetId} onChange={(event) => setTargetId(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-2 py-2 text-sm">{artifacts.map((item) => <option key={item.id} value={item.id}>{item.title || item.id}</option>)}</select></label>
          <label className="text-xs font-bold text-slate-700">{t.relationship}<select value={relationship} onChange={(event) => setRelationship(event.target.value as typeof relationship)} className="mt-1 w-full rounded-xl border border-slate-200 px-2 py-2 text-sm"><option value="derived">{t.derived}</option><option value="used">{t.used}</option><option value="generated">{t.generated}</option><option value="supports">{t.supports}</option></select></label>
          <button type="button" onClick={addEdge} className="self-end rounded-xl bg-sky-800 px-4 py-2.5 text-sm font-bold text-white">{t.addEdge}</button>
        </div> : <p className="mt-2 text-sm text-slate-500">{fa ? "برای ایجاد ارتباط، حداقل دو مستند ثبت کنید." : "Register at least two artifacts to create a relationship."}</p>}
        {edges.length === 0 ? <p className="mt-3 text-sm text-slate-500">{t.noEdges}</p> : <ul className="mt-3 space-y-2">{edges.map((edge) => <li key={edge.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"><span>{artifacts.find((item) => item.id === edge.sourceId)?.title || edge.sourceId} → {t[edge.relationship]} → {artifacts.find((item) => item.id === edge.targetId)?.title || edge.targetId}</span><button type="button" disabled={Boolean(edge.serverId)} title={edge.serverId ? t.removeSavedHint : undefined} onClick={() => setEdges((current) => current.filter((item) => item.id !== edge.id))} className="font-semibold text-rose-700 disabled:cursor-not-allowed disabled:opacity-40">{t.remove}</button></li>)}</ul>}
      </div>

      <div className="mt-7 rounded-2xl border border-slate-200 p-4">
        <h3 className="font-extrabold text-[#102b3b]">{t.manifest}</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {(["datasetVersion", "protocolVersion", "analysisMethod", "software", "parameters", "outputReference", "limitations"] as const).map((field) => <label key={field} className="block text-xs font-bold text-slate-700">{t[field]}<textarea rows={field === "limitations" || field === "parameters" ? 2 : 1} value={draft[field]} onChange={(event) => { setServerSaved(false); setDraft((current) => ({ ...current, [field]: event.target.value })); }} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal" /></label>)}
        </div>
        <div className="mt-4 rounded-xl bg-sky-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-sky-950">{t.coverage}</strong><span className="text-sm font-black tabular-nums text-sky-900">{coverage.percentage}%</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-sky-100"><div className="h-full rounded-full bg-sky-700" style={{ width: `${coverage.percentage}%` }} /></div>
          <p className="mt-2 text-xs text-sky-900">{coverage.documented} / {coverage.total} {t.documented}</p>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 p-4">
        <h3 className="font-extrabold text-[#102b3b]">{t.checks}</h3>
        {errors.length === 0 ? <p className="mt-2 text-sm text-emerald-800">{t.noErrors}</p> : <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-rose-800">{errors.map((error) => <li key={error}>{error === "cycle" ? t.cycle : error === "duplicate-edge" ? t.duplicate : error === "missing-artifact" ? t.missing : t.self}</li>)}</ul>}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={exportManifest} className="rounded-xl bg-sky-800 px-5 py-3 text-sm font-bold text-white">{t.export}</button>
        <button type="button" onClick={() => { setServerSaved(false); setArtifacts([]); setEdges([]); setDraft({ datasetVersion: "", protocolVersion: "", analysisMethod: "", software: "", parameters: "", outputReference: "", limitations: "" }); setSourceId(""); setTargetId(""); setNextId(1); }} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">{t.clear}</button>
      </div>
      {selectedProject && <div className="mt-5 rounded-2xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-extrabold text-[#102b3b]">{t.auditTitle}</h3>
          <span className="text-xs tabular-nums text-slate-500">{auditEvents.length} / 50</span>
        </div>
        {auditEvents.length === 0 ? <p className="mt-3 text-sm text-slate-500">{t.auditEmpty}</p> : <ol className="mt-3 space-y-2">
          {auditEvents.map((event) => <li key={event.id} className="rounded-xl bg-slate-50 px-3 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-xs text-slate-800">{event.action.replace(/[._]/g, " ")}</strong>
              <time dateTime={event.created_at} className="text-[11px] text-slate-500">{new Date(event.created_at).toLocaleString(fa ? "fa-IR" : "en-US")}</time>
            </div>
            <p className="mt-1 break-all text-[11px] text-slate-600">{t.auditTarget}: {event.target_type} · {event.target_id}</p>
          </li>)}
        </ol>}
        <p className="mt-2 text-[11px] leading-5 text-slate-500">{t.auditLoading}</p>
      </div>}
      <p className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-7 text-amber-950">{t.note}</p>
    </section>
  );
}

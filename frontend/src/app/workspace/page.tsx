"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ResearchPageShell, SectionHeading, GlassCard, Metric } from "../components/ResearchPageShell";
import { ResearchProjectCockpit } from "./ResearchProjectCockpit";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";

type Primer = { id: number | null; name: string; gene?: string; left_seq?: string; right_seq?: string; created_at?: string; legacy?: boolean };
type Classroom = { id: number; name: string; role: string; created_at?: string };
type ProjectSummary = {
  id: number;
  title: string;
  organism: string;
  content_hash: string;
  created_at?: string;
  updated_at?: string;
};
type ProjectDetail = ProjectSummary & {
  dossier: Record<string, unknown>;
  integrity_verified: boolean;
};
type ProjectDossier = {
  schema_version: number;
  research_question: string;
  summary: string;
  notes: string;
  datasets: unknown[];
  analysis_runs: unknown[];
  provenance: Record<string, unknown>;
};

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export default function Page() {
  const [token, setToken] = useState<string | null>(null);
  const [primers, setPrimers] = useState<Primer[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectDetail | null>(null);
  const [projectTitle, setProjectTitle] = useState("");
  const [organism, setOrganism] = useState("");
  const [researchQuestion, setResearchQuestion] = useState("");
  const [projectNotes, setProjectNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [projectLoading, setProjectLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  const authHeaders = useCallback((access: string, json = false): HeadersInit => ({
    Authorization: `Bearer ${access}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  }), []);

  const load = useCallback(async () => {
    const access = sessionStorage.getItem("token");
    setToken(access);
    if (!access) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const headers = authHeaders(access);
      const [primerResponse, classroomResponse, projectResponse] = await Promise.all([
        fetch(API + "/my-primers", { headers }),
        fetch(API + "/classrooms", { headers }),
        fetch(API + "/bio/projects", { headers }),
      ]);
      if ([primerResponse, classroomResponse, projectResponse].some((response) => response.status === 401)) {
        throw new Error("نشست ورود منقضی شده است؛ دوباره وارد حساب شوید.");
      }
      if (!primerResponse.ok || !classroomResponse.ok || !projectResponse.ok) {
        throw new Error("دریافت اطلاعات فضای کار از سرور با خطا روبه‌رو شد.");
      }
      const [primerData, classroomData, projectData] = await Promise.all([
        primerResponse.json() as Promise<{ primers?: Primer[] }>,
        classroomResponse.json() as Promise<{ classrooms?: Classroom[] }>,
        projectResponse.json() as Promise<{ projects?: ProjectSummary[] }>,
      ]);
      setPrimers(Array.isArray(primerData.primers) ? primerData.primers : []);
      setClassrooms(Array.isArray(classroomData.classrooms) ? classroomData.classrooms : []);
      setProjects(Array.isArray(projectData.projects) ? projectData.projects : []);
      setLastUpdated(new Date().toLocaleString());
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطای ارتباط با سرور.");
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openProject = async (projectId: number) => {
    if (!token) return;
    setProjectLoading(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API}/bio/projects/${projectId}`, {
        headers: authHeaders(token),
      });
      if (response.status === 401) throw new Error("نشست ورود منقضی شده است؛ دوباره وارد حساب شوید.");
      if (!response.ok) throw new Error(response.status === 404 ? "پرونده پژوهشی پیدا نشد." : "بارگذاری پرونده ناموفق بود.");
      const project = await response.json() as ProjectDetail;
      setSelectedProject(project);
      setResearchQuestion(asText(project.dossier.research_question));
      setProjectNotes(asText(project.dossier.notes));
    } catch (e) {
      setError(e instanceof Error ? e.message : "بارگذاری پرونده ناموفق بود.");
    } finally {
      setProjectLoading(false);
    }
  };

  const createProject = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token || !projectTitle.trim()) return;
    setSaving(true);
    setError("");
    setNotice("");
    const dossier: ProjectDossier = {
      schema_version: 1,
      research_question: "",
      summary: "",
      notes: "",
      datasets: [],
      analysis_runs: [],
      provenance: { created_via: "BioAIFlow Research Workspace" },
    };
    try {
      const response = await fetch(API + "/bio/projects", {
        method: "POST",
        headers: authHeaders(token, true),
        body: JSON.stringify({ title: projectTitle.trim(), organism: organism.trim(), dossier }),
      });
      if (response.status === 401) throw new Error("نشست ورود منقضی شده است؛ دوباره وارد حساب شوید.");
      if (!response.ok) {
        const data = await response.json().catch(() => ({})) as { detail?: string };
        throw new Error(data.detail || "ساخت پرونده پژوهشی ناموفق بود.");
      }
      const created = await response.json() as { id: number };
      setProjectTitle("");
      setOrganism("");
      setNotice("پرونده پژوهشی با موفقیت در حساب شما ذخیره شد.");
      await load();
      await openProject(created.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ساخت پرونده ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  const saveProject = async () => {
    if (!token || !selectedProject) return;
    setSaving(true);
    setError("");
    setNotice("");
    const dossier: ProjectDossier = {
      schema_version: 1,
      research_question: researchQuestion,
      summary: asText(selectedProject.dossier.summary),
      notes: projectNotes,
      datasets: Array.isArray(selectedProject.dossier.datasets) ? selectedProject.dossier.datasets : [],
      analysis_runs: Array.isArray(selectedProject.dossier.analysis_runs) ? selectedProject.dossier.analysis_runs : [],
      provenance: {
        ...(typeof selectedProject.dossier.provenance === "object" && selectedProject.dossier.provenance !== null
          ? selectedProject.dossier.provenance as Record<string, unknown>
          : {}),
        last_edited_via: "BioAIFlow Research Workspace",
      },
    };
    try {
      const response = await fetch(`${API}/bio/projects/${selectedProject.id}`, {
        method: "PUT",
        headers: authHeaders(token, true),
        body: JSON.stringify({ title: selectedProject.title, organism: selectedProject.organism, dossier }),
      });
      if (response.status === 401) throw new Error("نشست ورود منقضی شده است؛ دوباره وارد حساب شوید.");
      if (!response.ok) throw new Error("ذخیره تغییرات پرونده ناموفق بود.");
      setNotice("یادداشت‌ها و پرسش پژوهشی ذخیره شدند.");
      await load();
      await openProject(selectedProject.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ذخیره تغییرات ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  const deleteProject = async (project: ProjectSummary) => {
    if (!token || !window.confirm(`پرونده «${project.title}» برای همیشه حذف شود؟`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API}/bio/projects/${project.id}`, {
        method: "DELETE",
        headers: authHeaders(token),
      });
      if (response.status === 401) throw new Error("نشست ورود منقضی شده است؛ دوباره وارد حساب شوید.");
      if (!response.ok) throw new Error("حذف پرونده ناموفق بود.");
      if (selectedProject?.id === project.id) setSelectedProject(null);
      setNotice("پرونده پژوهشی حذف شد.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "حذف پرونده ناموفق بود.");
    }
  };

  const exportProject = () => {
    if (!selectedProject) return;
    const dossier = {
      ...selectedProject,
      dossier: {
        ...selectedProject.dossier,
        research_question: researchQuestion,
        notes: projectNotes,
      },
      exported_at: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(dossier, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `bioaiflow-project-${selectedProject.id}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ResearchPageShell
      eyebrow="Authenticated research workspace"
      title="Your research projects, in one place."
      description="Create account-scoped research dossiers, keep research questions and notes, and export a portable JSON record with its integrity fingerprint."
      action={{ label: "Open research tools", href: "/?tool=design" }}
    >
      <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/[.06] p-4 text-sm leading-6 text-cyan-50/80">
        <strong className="text-cyan-200">Private project library:</strong> project records are loaded from authenticated account endpoints. Project ownership is enforced by the API; this workspace does not expose a sharing link or claim cloud file storage.
      </div>
      {!token && <GlassCard><h2 className="text-xl font-black text-white">Sign in to load your workspace</h2><p className="mt-2 text-sm leading-6 text-slate-400">Your saved items are private to your BioAIFlow account. Sign in through the main platform, then return here.</p><Link href="/?tool=design#account-tools" className="mt-5 inline-flex rounded-xl bg-gradient-to-r from-cyan-300 to-emerald-300 px-5 py-3 text-sm font-black text-slate-950">Open sign-in ↗</Link></GlassCard>}
      {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[.06] p-4 text-sm text-rose-200">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-300/20 bg-emerald-300/[.06] p-4 text-sm text-emerald-100">{notice}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-slate-500">{lastUpdated ? `Last synced: ${lastUpdated}` : "Account data sync"}</p><button type="button" onClick={() => void load()} disabled={!token || loading} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-bold text-slate-200 disabled:opacity-40">↻ Refresh</button></div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Metric value={loading ? "…" : String(projects.length)} label="Research projects" note="Private dossiers in your account"/>
        <Metric value={loading ? "…" : String(primers.length)} label="Saved primer records" note="Your account library"/>
        <Metric value={loading ? "…" : String(classrooms.length)} label="Classroom spaces" note="Your memberships"/>
        <Metric value="Local export" label="Project portability" note="Download dossier as JSON"/>
      </div>

      <section className="space-y-5">
        <SectionHeading kicker="Project library" title="Research dossiers" description="Create a persistent project record for a gene, target, experiment or analysis. Each dossier has a server-generated SHA-256 integrity fingerprint."/>
        <GlassCard>
          <form onSubmit={createProject} className="grid gap-3 md:grid-cols-[1.4fr_1fr_auto] md:items-end">
            <label className="block text-xs font-bold text-slate-300">Project title
              <input required maxLength={120} value={projectTitle} onChange={(event) => setProjectTitle(event.target.value)} placeholder="e.g. CD19 expression and primer validation" className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none focus:border-cyan-300/50"/>
            </label>
            <label className="block text-xs font-bold text-slate-300">Organism / model
              <input maxLength={80} value={organism} onChange={(event) => setOrganism(event.target.value)} placeholder="e.g. Homo sapiens" className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none focus:border-cyan-300/50"/>
            </label>
            <button disabled={!token || saving || !projectTitle.trim()} className="rounded-xl bg-gradient-to-r from-cyan-300 to-emerald-300 px-5 py-3 text-sm font-black text-slate-950 disabled:opacity-40">{saving ? "Saving…" : "＋ Create project"}</button>
          </form>
        </GlassCard>
        {loading ? <p className="text-sm text-slate-400">Loading account records…</p> : projects.length === 0 ? <GlassCard><p className="text-sm text-slate-300">No research dossiers yet. Create your first project above; it will be stored in your authenticated account.</p></GlassCard> :
          <div className="grid gap-3 md:grid-cols-2">{projects.map((project) => <GlassCard key={project.id} className="flex flex-col justify-between gap-4">
            <div><p className="text-[10px] font-black uppercase tracking-[.18em] text-cyan-200">{project.organism || "Organism not specified"}</p><h3 className="mt-2 font-extrabold text-white">{project.title}</h3><p className="mt-2 text-xs text-slate-500">Updated: {project.updated_at || "Date not recorded"}</p><p className="mt-2 break-all font-mono text-[10px] text-slate-600">SHA-256 · {project.content_hash}</p></div>
            <div className="flex flex-wrap gap-2"><button type="button" onClick={() => void openProject(project.id)} className="rounded-lg bg-cyan-300/10 px-3 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-300/20">Open dossier</button><button type="button" onClick={() => void deleteProject(project)} className="rounded-lg border border-rose-300/20 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-300/10">Delete</button></div>
          </GlassCard>)}</div>}
      </section>

      {projectLoading && <p className="text-sm text-cyan-100">Loading selected dossier…</p>}
      {selectedProject && <section className="space-y-5">
        <SectionHeading kicker="Selected project" title={selectedProject.title} description={`Integrity check: ${selectedProject.integrity_verified ? "stored content matches its SHA-256 fingerprint" : "fingerprint mismatch — do not rely on this record until reviewed"}`}/>
        {!selectedProject.integrity_verified && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[.06] p-4 text-sm text-rose-200">The stored dossier did not match its integrity fingerprint. Editing is disabled until this is investigated.</p>}
        <GlassCard className="space-y-4">
          <label className="block text-xs font-bold text-slate-300">Research question
            <textarea rows={3} value={researchQuestion} onChange={(event) => setResearchQuestion(event.target.value)} disabled={!selectedProject.integrity_verified} placeholder="What scientific question is this project designed to answer?" className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm leading-6 text-white outline-none focus:border-cyan-300/50 disabled:opacity-50"/>
          </label>
          <label className="block text-xs font-bold text-slate-300">Research notes
            <textarea rows={7} value={projectNotes} onChange={(event) => setProjectNotes(event.target.value)} disabled={!selectedProject.integrity_verified} placeholder="Record rationale, methods, decisions, limitations and next steps…" className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm leading-6 text-white outline-none focus:border-cyan-300/50 disabled:opacity-50"/>
          </label>
          <div className="flex flex-wrap gap-2"><button type="button" onClick={() => void saveProject()} disabled={saving || !selectedProject.integrity_verified} className="rounded-xl bg-gradient-to-r from-cyan-300 to-emerald-300 px-5 py-3 text-sm font-black text-slate-950 disabled:opacity-40">{saving ? "Saving…" : "Save research notes"}</button><button type="button" onClick={exportProject} className="rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-200">Export JSON ↧</button><button type="button" onClick={() => setSelectedProject(null)} className="rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-400">Close</button></div>
          <p className="text-xs leading-5 text-slate-500">The server verifies the dossier hash when opening it. Exports are generated in your browser. Dataset uploads, analysis-run orchestration and collaborator sharing are separate roadmap items and are not enabled yet.</p>
        </GlassCard>
      </section>}

      {selectedProject && token && <ResearchProjectCockpit projectId={selectedProject.id} token={token} apiUrl={API} />}

      <section className="space-y-5"><SectionHeading kicker="Research library" title="Saved primer designs" description="Records retrieved from the existing private /my-primers endpoint."/>
        {loading ? <p className="text-sm text-slate-400">Loading account records…</p> : primers.length === 0 ? <GlassCard><p className="text-sm text-slate-300">No saved primer records were found. Design and save a primer in the research workbench to see it here.</p><Link href="/?tool=design" className="mt-4 inline-flex text-sm font-bold text-cyan-200 underline underline-offset-4">Go to primer design ↗</Link></GlassCard> :
          <div className="space-y-3">{primers.map((primer, index) => <GlassCard key={primer.id ?? `legacy-${index}`} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-[10px] font-black uppercase tracking-[.18em] text-cyan-200">{primer.gene || "Primer record"}{primer.legacy ? " · Imported" : ""}</p><h3 className="mt-2 font-extrabold text-white">{primer.name || "Untitled primer"}</h3><p className="mt-1 text-xs text-slate-500">{primer.created_at || "Date not recorded"}</p></div><div className="text-xs text-slate-400"><p>Forward: {primer.left_seq ? `${primer.left_seq.slice(0, 12)}…` : "—"}</p><p className="mt-1">Reverse: {primer.right_seq ? `${primer.right_seq.slice(0, 12)}…` : "—"}</p></div></GlassCard>)}</div>}
      </section>
      <section className="space-y-5"><SectionHeading kicker="Learning & collaboration" title="Your classroom spaces" description="Existing classroom membership and assignment workflows are surfaced here."/>
        {loading ? <p className="text-sm text-slate-400">Loading classrooms…</p> : classrooms.length === 0 ? <GlassCard><p className="text-sm text-slate-300">No classroom memberships found.</p><Link href="/?tool=classroom" className="mt-4 inline-flex text-sm font-bold text-cyan-200 underline underline-offset-4">Open classroom tools ↗</Link></GlassCard> :
          <div className="grid gap-3 md:grid-cols-2">{classrooms.map((room) => <GlassCard key={room.id}><p className="text-[10px] font-black uppercase tracking-[.18em] text-emerald-200">{room.role}</p><h3 className="mt-2 font-extrabold text-white">{room.name}</h3><p className="mt-1 text-xs text-slate-500">{room.created_at || "Date not recorded"}</p><Link href="/?tool=classroom" className="mt-4 inline-flex text-xs font-bold text-cyan-200 underline underline-offset-4">Open classroom ↗</Link></GlassCard>)}</div>}
      </section>
      <div className="flex flex-wrap gap-3"><Link href="/research-copilot" className="rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-300">Open Research Copilot</Link><Link href="/orders" className="rounded-xl bg-white px-5 py-3 text-sm font-black text-slate-950">Create a new service request</Link></div>
    </ResearchPageShell>
  );
}

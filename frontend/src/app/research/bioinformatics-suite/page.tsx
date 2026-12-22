"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ResearchPageShell, SectionHeading, GlassCard, Metric } from "../../components/ResearchPageShell";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type NetworkEdge = { a: string; b: string; score: number };
type GeoItem = { accession: string; title: string; url: string; organism: string; type: string; n_samples?: number; date: string; summary: string };
type ApiPayload = {
  provider?: string; n_terms?: number; n_nodes?: number; n_edges?: number;
  hubs?: Array<{ gene: string; degree: number }>; edges?: NetworkEdge[];
  total?: number; items?: GeoItem[]; most_severe_consequence?: string; assembly?: string;
  primers?: Array<{ n_variants?: number }>; n_significant?: number; method?: string;
  [key: string]: unknown;
};
type Result = { data: ApiPayload | null; error?: string; retrievedAt: string };
type RunState = "idle" | "running" | "done" | "error";
type SavedProject = { id: number; title: string; organism: string; content_hash: string; created_at: string; updated_at: string };
type RnaSeqJob = { id: string; status: string; created_at?: string; updated_at?: string; attempt_count?: number; error_code?: string | null; manifest_sha256?: string };
type RnaSeqOutputFile = { path: string; size_bytes: number; sha256: string; content_type: string; download_url: string; expires_in_seconds: number };
const RNASEQ_SUBMISSION_ENABLED = process.env.NEXT_PUBLIC_RNASEQ_ENABLED === "true";

function accountToken() { return typeof window === "undefined" ? "" : sessionStorage.getItem("token") || localStorage.getItem("token") || ""; }

function downloadJson(name: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
function ResultCard({ title, result }: { title: string; result?: Result }) {
  if (!result) return null;
  return <GlassCard className="space-y-3">
    <div className="flex items-center justify-between gap-3"><h3 className="font-bold text-white">{title}</h3><span className={result.error ? "text-xs text-rose-300" : "text-xs text-emerald-300"}>{result.error ? "Needs attention" : "Retrieved"}</span></div>
    {result.error ? <p className="text-sm text-rose-200">{result.error}</p> : <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-black/20 p-3 text-xs leading-6 text-slate-300">{JSON.stringify(result.data, null, 2)}</pre>}
    <p className="text-[10px] text-slate-500">Captured {new Date(result.retrievedAt).toLocaleString()}</p>
  </GlassCard>;
}

export default function BioinformaticsSuitePage() {
  const [project, setProject] = useState("Untitled research project");
  const [organism, setOrganism] = useState("hsapiens");
  const [genesText, setGenesText] = useState("TP53\nBRCA1\nEGFR");
  const [geoTerm, setGeoTerm] = useState("Homo sapiens RNA-seq cancer");
  const [hgvs, setHgvs] = useState("");
  const [primerName, setPrimerName] = useState("Primer-1");
  const [chrom, setChrom] = useState("17");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [strand, setStrand] = useState("+");
  const [score, setScore] = useState(700);
  const [omicsText, setOmicsText] = useState("gene\tcontrol_1\tcontrol_2\tcontrol_3\ttreatment_1\ttreatment_2\ttreatment_3\nTP53\t4.1\t4.0\t4.2\t7.8\t7.9\t8.0\nBRCA1\t6.1\t6.0\t6.2\t5.9\t6.1\t6.0");
  const [rnaControl, setRnaControl] = useState("control");
  const [rnaTreatment, setRnaTreatment] = useState("treatment");
  const [rnaSamplesheet, setRnaSamplesheet] = useState(["sample,fastq_1,fastq_2,condition", "c1,data/c1_R1.fastq.gz,data/c1_R2.fastq.gz,control", "c2,data/c2_R1.fastq.gz,data/c2_R2.fastq.gz,control", "t1,data/t1_R1.fastq.gz,data/t1_R2.fastq.gz,treatment", "t2,data/t2_R1.fastq.gz,data/t2_R2.fastq.gz,treatment"].join("\n"));
  const [rnaJobs, setRnaJobs] = useState<RnaSeqJob[]>([]);
  const [selectedRnaJob, setSelectedRnaJob] = useState("");
  const [rnaFiles, setRnaFiles] = useState<File[]>([]);
  const [rnaJobBusy, setRnaJobBusy] = useState(false);
  const [rnaJobMessage, setRnaJobMessage] = useState("");
  const [rnaOutputs, setRnaOutputs] = useState<Record<string, RnaSeqOutputFile[]>>({});
  const [rnaOutputBusy, setRnaOutputBusy] = useState("");

  const [controlSamplesText, setControlSamplesText] = useState("control_1, control_2, control_3");
  const [treatmentSamplesText, setTreatmentSamplesText] = useState("treatment_1, treatment_2, treatment_3");
  const [results, setResults] = useState<Record<string, Result>>({});
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [savedProjectId, setSavedProjectId] = useState<number | null>(null);
  const [savingProject, setSavingProject] = useState(false);
  const [workspaceMessage, setWorkspaceMessage] = useState("");
  const [state, setState] = useState<RunState>("idle");
  const [active, setActive] = useState("");
  const genes = useMemo(() => Array.from(new Set(genesText.split(/[\s,;]+/).map(x => x.trim()).filter(Boolean))), [genesText]);
  useEffect(() => {
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    if (!token) return;
    fetch(API + "/bio/rnaseq/jobs", { headers: { Authorization: `Bearer ${token}` } })
      .then(async response => response.ok ? response.json() : null)
      .then(payload => { if (payload?.items) setRnaJobs(payload.items); })
      .catch(() => {});
    fetch(API + "/bio/projects", { headers: { Authorization: `Bearer ${token}` } })
      .then(async response => response.ok ? response.json() : null)
      .then(payload => { if (payload?.projects) setSavedProjects(payload.projects); })
      .catch(() => {});
  }, []);

  const omicsInput = useMemo(() => {
    const lines = omicsText.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (lines.length < 2) return null;
    const headers = lines[0].split(/[\t,]/).map(x => x.trim());
    if (headers.length < 5 || headers[0].toLowerCase() !== "gene" || new Set(headers).size !== headers.length) return null;
    const rows = lines.slice(1).map(line => {
      const cells = line.split(/[\t,]/).map(x => x.trim());
      if (cells.length !== headers.length) return null;
      const values: Record<string, number> = {};
      headers.slice(1).forEach((sample, index) => { values[sample] = Number(cells[index + 1]); });
      return { gene: cells[0], values };
    });
    if (rows.some(row => !row || Object.values(row.values).some(value => !Number.isFinite(value)))) return null;
    return { samples: headers.slice(1), matrix: rows };
  }, [omicsText]);

  async function request(key: string, path: string, body: Record<string, unknown>) {
    setActive(key);
    try {
      const response = await fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const payload = await response.json().catch(() => ({})) as ApiPayload;
      if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : `Request failed (HTTP ${response.status})`);
      setResults(current => ({ ...current, [key]: { data: payload, retrievedAt: new Date().toISOString() } }));
      return payload;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected service error";
      setResults(current => ({ ...current, [key]: { data: null, error: message, retrievedAt: new Date().toISOString() } }));
      throw error;
    } finally { setActive(""); }
  }

  async function validateRnaManifest() {
    try {
      await request("rnaseqManifest", "/bio/rnaseq/validate-samplesheet", {
        samplesheet_csv: rnaSamplesheet, control: rnaControl, treatment: rnaTreatment,
      });
    } catch { /* request() stores the validation error for the result panel */ }
  }

  async function rnaApi(path: string, init: RequestInit = {}) {
    const token = accountToken();
    if (!token) throw new Error("Sign in to manage private RNA-seq jobs.");
    const headers = new Headers(init.headers || {});
    headers.set("Authorization", `Bearer ${token}`);
    if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    const response = await fetch(API + path, { ...init, headers });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : `Request failed (HTTP ${response.status})`);
    return payload;
  }

  async function refreshRnaJobs() {
    try {
      const payload = await rnaApi("/bio/rnaseq/jobs");
      setRnaJobs(Array.isArray(payload.items) ? payload.items : []);
    } catch (error) {
      setRnaJobMessage(error instanceof Error ? error.message : "Could not refresh RNA-seq jobs.");
    }
  }

  async function loadRnaOutputs(jobId: string) {
    setRnaOutputBusy(jobId); setRnaJobMessage("");
    try {
      const payload = await rnaApi(`/bio/rnaseq/jobs/${encodeURIComponent(jobId)}/outputs`);
      setRnaOutputs(current => ({ ...current, [jobId]: Array.isArray(payload.files) ? payload.files : [] }));
    } catch (error) {
      setRnaJobMessage(error instanceof Error ? error.message : "Could not retrieve private result links.");
    } finally { setRnaOutputBusy(""); }
  }

  async function createRnaJob() {
    setRnaJobBusy(true); setRnaJobMessage("");
    try {
      const payload = await rnaApi("/bio/rnaseq/jobs", { method: "POST", body: JSON.stringify({
        samplesheet_csv: rnaSamplesheet, control: rnaControl, treatment: rnaTreatment,
      }) });
      setSelectedRnaJob(String(payload.id || ""));
      setRnaJobMessage("Private job created. The worker will pick it up after all required FASTQ files are uploaded and verified.");
      await refreshRnaJobs();
    } catch (error) {
      setRnaJobMessage(error instanceof Error ? error.message : "Could not create RNA-seq job.");
    } finally { setRnaJobBusy(false); }
  }

  async function cancelRnaJob(jobId: string) {
    setRnaJobBusy(true); setRnaJobMessage("");
    try {
      await rnaApi(`/bio/rnaseq/jobs/${encodeURIComponent(jobId)}/cancel`, { method: "POST" });
      setRnaJobMessage("Cancellation requested. Refresh the job to confirm its final state.");
      await refreshRnaJobs();
    } catch (error) {
      setRnaJobMessage(error instanceof Error ? error.message : "Could not request cancellation.");
    } finally { setRnaJobBusy(false); }
  }

  async function uploadRnaInputs() {
    if (!selectedRnaJob || !rnaFiles.length) return;
    setRnaJobBusy(true); setRnaJobMessage("");
    try {
      for (const file of rnaFiles) {
        if (file.size < 1 || file.size > 256 * 1024 * 1024) {
          throw new Error(`${file.name}: browser upload is limited to 256 MiB per file for checksum calculation.`);
        }
        const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
        const sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
        const declaration = await rnaApi(`/bio/rnaseq/jobs/${encodeURIComponent(selectedRnaJob)}/uploads`, {
          method: "POST", body: JSON.stringify({ filename: file.name, size_bytes: file.size, sha256 }),
        });
        const put = await fetch(String(declaration.upload_url), {
          method: String(declaration.method || "PUT"),
          headers: declaration.required_headers || {},
          body: file,
        });
        if (!put.ok) throw new Error(`Private storage upload failed for ${file.name} (HTTP ${put.status}).`);
        await rnaApi(`/bio/rnaseq/jobs/${encodeURIComponent(selectedRnaJob)}/uploads/${encodeURIComponent(String(declaration.upload_id))}/complete`, { method: "POST" });
      }
      setRnaJobMessage("FASTQ inputs uploaded and verified. The worker can now claim the job when the production runtime is enabled.");
      setRnaFiles([]);
      await refreshRnaJobs();
    } catch (error) {
      setRnaJobMessage(error instanceof Error ? error.message : "RNA-seq upload did not complete.");
    } finally { setRnaJobBusy(false); }
  }

  async function runAll() {
    setState("running");
    const tasks: Array<Promise<unknown>> = [];
    const controlSamples = controlSamplesText.split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
    const treatmentSamples = treatmentSamplesText.split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
    if (omicsInput && controlSamples.length >= 2 && treatmentSamples.length >= 2 && [...controlSamples, ...treatmentSamples].every(sample => omicsInput.samples.includes(sample))) {
      tasks.push(request("omics", "/bio/omics/differential-expression", { matrix: omicsInput.matrix, control_samples: controlSamples, treatment_samples: treatmentSamples, alpha: 0.05 }));
    }
    if (genes.length >= 2) {
      tasks.push(request("enrichment", "/bio/enrichment", { genes, organism, threshold: 0.05 }));
      tasks.push(request("network", "/bio/string", { genes, organism, min_score: score }));
    }
    if (geoTerm.trim().length >= 2) tasks.push(request("geo", "/bio/geo", { term: geoTerm.trim(), retmax: 15 }));
    if (hgvs.trim()) tasks.push(request("variant", "/bio/variant", { hgvs: hgvs.trim() }));
    if (start.trim() && end.trim()) {
      tasks.push(request("primerRisk", "/bio/primer-snp", { primers: [{ name: primerName, chrom, start, end, strand }] }));
    }
    if (!tasks.length) { setState("error"); return; }
    const settled = await Promise.allSettled(tasks);
    setState(settled.every(x => x.status === "rejected") ? "error" : "done");
  }

  const dossier = {
    schema: "bioaiflow.research-dossier.v1",
    project: { name: project, organism, genes },
    workflow: "Experiment-to-Evidence research workflow",
    results,
    provenance: Object.fromEntries(Object.entries(results).map(([key, value]) => [key, {
      retrieved_at: value.retrievedAt,
      status: value.error ? "error" : "retrieved",
      provider: value.data?.provider || (key === "enrichment" ? "g:Profiler" : key === "network" ? "STRING" : key === "geo" ? "NCBI GEO" : key === "variant" || key === "primerRisk" ? "Ensembl" : "BioAIFlow"),
    }])),
    limitations: [
      "Research-use only; not a diagnostic or clinical interpretation.",
      "STRING associations are not proof of direct physical interaction.",
      "Enrichment depends on gene identifiers, organism and background assumptions.",
      "GEO search results require independent review of study design, platform and sample metadata.",
      "Variant annotations are not clinical classifications.",
      "Primer overlap checks require correctly mapped GRCh38 coordinates and do not replace in-silico PCR or wet-lab validation.",
      "This dossier includes only the analyses run and captured in the current project version.",
      "RNA-seq sample-sheet validation checks manifest structure only; it does not inspect FASTQ content or represent a completed Nextflow run.",
    ],
  };

  async function saveToWorkspace() {
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    if (!token) { setWorkspaceMessage("Sign in to save research projects to your private workspace."); return; }
    setSavingProject(true); setWorkspaceMessage("");
    try {
      const response = await fetch(API + (savedProjectId ? `/bio/projects/${savedProjectId}` : "/bio/projects"), {
        method: savedProjectId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: project, organism, dossier }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : `Save failed (HTTP ${response.status})`);
      if (payload.id) setSavedProjectId(payload.id);
      const refreshed = await fetch(API + "/bio/projects", { headers: { Authorization: `Bearer ${token}` } });
      if (refreshed.ok) { const data = await refreshed.json(); setSavedProjects(data.projects || []); }
      setWorkspaceMessage("Research project saved to your BioAIFlow account workspace.");
    } catch (error) {
      setWorkspaceMessage(error instanceof Error ? error.message : "Could not save this project.");
    } finally { setSavingProject(false); }
  }

  async function openSavedProject(id: number) {
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    if (!token) return;
    setWorkspaceMessage("");
    try {
      const response = await fetch(API + `/bio/projects/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(typeof payload.detail === "string" ? payload.detail : "Could not load project.");
      const saved = payload.dossier;
      setProject(payload.title || "Untitled research project");
      setOrganism(payload.organism || "hsapiens");
      setGenesText((saved?.project?.genes || []).join("\\n"));
      setResults(saved?.results || {});
      setSavedProjectId(id);
      setWorkspaceMessage("Saved research project loaded.");
    } catch (error) {
      setWorkspaceMessage(error instanceof Error ? error.message : "Could not load project.");
    }
  }

  const network = results.network?.data;
  const enrichment = results.enrichment?.data;
  const geo = results.geo?.data;
  const variant = results.variant?.data;
  const primerRisk = results.primerRisk?.data;
  const omics = results.omics?.data;
  const totalEdges = network?.edges?.length || 0;

  return <ResearchPageShell eyebrow="Integrated bioinformatics command center" title="From experiment design to biological evidence." description="Run connected analyses across gene sets, pathways, interaction networks, public omics studies and variant context. Capture source metadata and limitations in one exportable research dossier." action={{ label: "Open main research workbench", href: "/?tool=design" }}>
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric value="6" label="Connected analysis modules" note="Omics · enrichment · STRING · GEO · VEP · primer variant overlap"/>
      <Metric value={String(genes.length)} label="Unique gene identifiers" note="From the current project input"/>
      <Metric value={String(totalEdges)} label="Retrieved network edges" note="STRING associations in this session"/>
      <Metric value={String(omics?.n_significant ?? Object.keys(results).length)} label={omics ? "FDR-significant genes" : "Captured result sets"} note={omics ? "Exploratory Welch + BH analysis" : "Included in the dossier export"}/>
    </section>

    <section className="grid gap-6 xl:grid-cols-[.85fr_1.15fr]">
      <div className="space-y-5">
        <SectionHeading kicker="01 / Project context" title="Define one research question" description="The same project context is reused across compatible modules. External database requests run only after you start the workflow."/>
        <GlassCard className="space-y-4">
          <label className="block text-xs font-bold text-slate-400">Project name<input value={project} onChange={e => setProject(e.target.value)} maxLength={120} className="mt-2 w-full rounded-xl border border-white/10 bg-[#06111d] px-4 py-3 text-sm text-white"/></label>
          <label className="block text-xs font-bold text-slate-400">Organism<select value={organism} onChange={e => setOrganism(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#06111d] px-4 py-3 text-sm text-white"><option value="hsapiens">Homo sapiens</option><option value="mmusculus">Mus musculus</option><option value="rnorvegicus">Rattus norvegicus</option><option value="dmelanogaster">Drosophila melanogaster</option><option value="scerevisiae">Saccharomyces cerevisiae</option><option value="athaliana">Arabidopsis thaliana</option></select></label>
          <label className="block text-xs font-bold text-slate-400">Gene symbols / identifiers<textarea value={genesText} onChange={e => setGenesText(e.target.value)} rows={5} dir="ltr" className="mt-2 w-full rounded-xl border border-white/10 bg-[#06111d] p-3 font-mono text-sm text-white" placeholder="One gene per line"/></label>
          <p className="text-[11px] text-slate-500">{genes.length} unique identifiers detected · pathway analysis requires at least 2; STRING accepts up to 100.</p>
          <label className="block text-xs font-bold text-slate-400">GEO / omics dataset query<input value={geoTerm} onChange={e => setGeoTerm(e.target.value)} maxLength={200} className="mt-2 w-full rounded-xl border border-white/10 bg-[#06111d] px-4 py-3 text-sm text-white"/></label>
          <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/[.04] p-4">
            <p className="text-sm font-bold text-white">Omics Insight Studio · normalized expression matrix</p>
            <p className="mt-1 text-[11px] leading-5 text-slate-400">Paste tab-separated or comma-separated log2-normalized expression values. First column must be gene; remaining columns are biological samples.</p>
            <textarea value={omicsText} onChange={e=>setOmicsText(e.target.value)} rows={7} spellCheck={false} className="mt-3 w-full rounded-lg border border-white/10 bg-[#06111d] p-3 font-mono text-[11px] leading-5 text-slate-200"/>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="text-[11px] font-semibold text-slate-400">Control sample columns<input value={controlSamplesText} onChange={e=>setControlSamplesText(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#06111d] px-3 py-2 text-xs text-white"/></label>
              <label className="text-[11px] font-semibold text-slate-400">Treatment sample columns<input value={treatmentSamplesText} onChange={e=>setTreatmentSamplesText(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#06111d] px-3 py-2 text-xs text-white"/></label>
            </div>
            <p className={omicsInput ? "mt-2 text-[10px] text-emerald-300" : "mt-2 text-[10px] text-amber-300"}>{omicsInput ? `${omicsInput.matrix.length} genes · ${omicsInput.samples.length} sample columns parsed` : "Matrix format needs a gene column, unique sample headers and numeric values on every row."}</p>
          </div>
          <div className="rounded-xl border border-emerald-300/20 bg-emerald-300/[.035] p-4">
            <p className="text-sm font-bold text-white">Raw RNA-seq · paired-end sample sheet</p>
            <p className="mt-1 text-[11px] leading-5 text-slate-400">Validate a two-group FASTQ manifest before submitting it to the isolated Nextflow worker. This check validates metadata only; it does not upload or inspect read files.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="text-[11px] font-semibold text-slate-400">Control label<input value={rnaControl} onChange={e=>setRnaControl(e.target.value)} maxLength={80} className="mt-1 w-full rounded-lg border border-white/10 bg-[#06111d] px-3 py-2 text-xs text-white"/></label>
              <label className="text-[11px] font-semibold text-slate-400">Treatment label<input value={rnaTreatment} onChange={e=>setRnaTreatment(e.target.value)} maxLength={80} className="mt-1 w-full rounded-lg border border-white/10 bg-[#06111d] px-3 py-2 text-xs text-white"/></label>
            </div>
            <textarea aria-label="RNA-seq sample sheet CSV" value={rnaSamplesheet} onChange={e=>setRnaSamplesheet(e.target.value)} rows={5} spellCheck={false} className="mt-3 w-full rounded-lg border border-white/10 bg-[#06111d] p-3 font-mono text-[10px] leading-5 text-slate-200"/>
            <button type="button" onClick={()=>void validateRnaManifest()} disabled={!!active} className="mt-3 rounded-lg border border-emerald-300/30 bg-emerald-300/10 px-4 py-2.5 text-xs font-bold text-emerald-100 disabled:opacity-40">{active==="rnaseqManifest" ? "Validating manifest…" : "Validate RNA-seq sample sheet"}</button>
            {results.rnaseqManifest?.data && <p className="mt-2 text-[10px] text-emerald-300">{String(results.rnaseqManifest.data.n_samples || 0)} samples · manifest accepted · FASTQ files not inspected</p>}
            <div className="mt-4 rounded-xl border border-amber-300/25 bg-amber-300/[.05] p-3">
              <p className="text-xs font-bold text-amber-100">Production execution is currently disabled</p>
              <p className="mt-1 text-[10px] leading-5 text-amber-100/70">Job submission is blocked until the dedicated worker, private storage, approved transcriptome reference bundle and immutable workflow revision are configured. No FASTQ analysis runs inside the public API.</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={()=>void createRnaJob()} disabled={rnaJobBusy || !RNASEQ_SUBMISSION_ENABLED} className="rounded-lg bg-emerald-300 px-3 py-2 text-xs font-black text-[#04111b] disabled:opacity-40">{rnaJobBusy ? "Working…" : RNASEQ_SUBMISSION_ENABLED ? "Submit RNA-seq job" : "Worker not enabled"}</button>
              <button type="button" onClick={()=>void refreshRnaJobs()} disabled={rnaJobBusy} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-slate-200 disabled:opacity-40">Refresh jobs</button>
            </div>
            {rnaJobs.length > 0 && <div className="mt-3 space-y-2">
              <label className="block text-[10px] font-semibold text-slate-400">Select a job for verified input upload
                <select value={selectedRnaJob} onChange={e=>setSelectedRnaJob(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-[#06111d] px-3 py-2 text-xs text-white">
                  <option value="">Choose a private job</option>
                  {rnaJobs.map(job=><option key={job.id} value={job.id}>{job.id.slice(0,8)} · {job.status} · {job.attempt_count ?? 0} attempts</option>)}
                </select>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input type="file" multiple accept=".fastq.gz" disabled={!RNASEQ_SUBMISSION_ENABLED} onChange={e=>setRnaFiles(Array.from(e.target.files || []))} className="min-w-0 flex-1 text-[10px] text-slate-300"/>
                <button type="button" onClick={()=>void uploadRnaInputs()} disabled={!RNASEQ_SUBMISSION_ENABLED || rnaJobBusy || !selectedRnaJob || !rnaFiles.length} className="rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-3 py-2 text-xs font-bold text-cyan-100 disabled:opacity-40">Upload & verify</button>
              </div>
              {rnaFiles.length > 0 && <p className="text-[10px] text-slate-500">{rnaFiles.length} file(s) selected · max 256 MiB each in this browser interface. Names must exactly match the sample sheet.</p>}
              <div className="space-y-2">
                {rnaJobs.map(job=><div key={job.id} className="rounded-lg border border-white/10 bg-black/15 p-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div><p className="font-mono text-[10px] text-slate-300">{job.id}</p><p className="text-[10px] text-slate-500">{job.status} · {job.created_at ? new Date(job.created_at).toLocaleString() : "created time unavailable"}{job.error_code ? ` · ${job.error_code}` : ""}</p></div>
                    <div className="flex flex-wrap gap-2">
                      {job.status === "succeeded" && <button type="button" onClick={()=>void loadRnaOutputs(job.id)} disabled={rnaOutputBusy===job.id} className="rounded-md border border-emerald-300/25 px-2 py-1 text-[10px] text-emerald-200 disabled:opacity-40">{rnaOutputBusy===job.id ? "Preparing links…" : "View result files"}</button>}
                      {["queued","claimed","running","cancelling"].includes(job.status) && <button type="button" onClick={()=>void cancelRnaJob(job.id)} disabled={rnaJobBusy} className="rounded-md border border-rose-300/25 px-2 py-1 text-[10px] text-rose-200 disabled:opacity-40">Request cancel</button>}
                    </div>
                  </div>
                  {rnaOutputs[job.id]?.length > 0 && <div className="mt-2 space-y-1 border-t border-white/10 pt-2">
                    {rnaOutputs[job.id].map(file=><div key={file.path} className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                      <span className="min-w-0 break-all text-slate-300">{file.path} · {(file.size_bytes/1024/1024).toFixed(2)} MiB</span>
                      <a href={file.download_url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-cyan-200 underline">Download</a>
                    </div>)}
                    <p className="text-[9px] text-slate-500">Private links expire in {rnaOutputs[job.id][0]?.expires_in_seconds ?? 300} seconds. Refresh to issue new links.</p>
                  </div>}
                </div>)}
              </div>
            </div>}
            {rnaJobMessage && <p role="status" className="mt-2 text-[10px] leading-5 text-cyan-100">{rnaJobMessage}</p>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold text-slate-400">HGVS variant (optional)<input value={hgvs} onChange={e => setHgvs(e.target.value)} placeholder="ENST...:c.803C>T" dir="ltr" className="mt-2 w-full rounded-xl border border-white/10 bg-[#06111d] px-3 py-3 font-mono text-xs text-white"/></label>
            <label className="block text-xs font-bold text-slate-400">STRING minimum score<input type="number" min={150} max={999} value={score} onChange={e => setScore(Math.max(150, Math.min(999, Number(e.target.value)||700)))} className="mt-2 w-full rounded-xl border border-white/10 bg-[#06111d] px-3 py-3 text-sm text-white"/></label>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/15 p-4">
            <p className="text-sm font-bold text-white">Primer variant-risk check (optional)</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <input aria-label="Primer name" value={primerName} onChange={e=>setPrimerName(e.target.value)} placeholder="Primer name" className="rounded-lg border border-white/10 bg-[#06111d] px-3 py-2 text-xs text-white"/>
              <input aria-label="Chromosome" value={chrom} onChange={e=>setChrom(e.target.value)} placeholder="Chromosome" className="rounded-lg border border-white/10 bg-[#06111d] px-3 py-2 text-xs text-white"/>
              <input aria-label="Start coordinate" value={start} onChange={e=>setStart(e.target.value)} placeholder="GRCh38 start" className="rounded-lg border border-white/10 bg-[#06111d] px-3 py-2 text-xs text-white"/>
              <input aria-label="End coordinate" value={end} onChange={e=>setEnd(e.target.value)} placeholder="GRCh38 end" className="rounded-lg border border-white/10 bg-[#06111d] px-3 py-2 text-xs text-white"/>
              <select aria-label="Primer strand" value={strand} onChange={e=>setStrand(e.target.value)} className="col-span-2 rounded-lg border border-white/10 bg-[#06111d] px-3 py-2 text-xs text-white"><option value="+">Forward (+)</option><option value="-">Reverse (-)</option></select>
            </div>
            <p className="mt-2 text-[10px] leading-5 text-slate-500">Coordinates must be correctly mapped to GRCh38, 1-based inclusive. This checks known Ensembl variants overlapping the interval; it does not map primer sequences to the genome.</p>
          </div>
          <button type="button" onClick={()=>void runAll()} disabled={state==="running" || !!active} className="w-full rounded-xl bg-gradient-to-r from-cyan-300 to-emerald-300 px-5 py-3.5 text-sm font-black text-[#04111b] disabled:opacity-50">{state==="running" ? "Running connected analyses…" : "Run Experiment-to-Evidence workflow ↗"}</button>
          {state==="error" && <p role="alert" className="text-xs text-rose-300">No analysis completed. Check inputs or retry later.</p>}
          {state==="done" && <p role="status" className="text-xs text-emerald-300">Workflow finished. Review each result and export the dossier when ready.</p>}
        </GlassCard>
      </div>

      <div className="space-y-5">
        <SectionHeading kicker="02 / Connected evidence" title="One view across biological context" description="Results are fetched from the existing BioAIFlow backend integrations. Each card retains the returned provider and retrieval timestamp."/>
        <div className="grid gap-3 sm:grid-cols-2">
          <GlassCard><p className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">Pathway intelligence</p><p className="mt-2 text-3xl font-black text-white">{enrichment?.n_terms ?? "—"}</p><p className="text-xs text-slate-400">Enriched terms from g:Profiler</p><p className="mt-3 text-xs leading-5 text-slate-500">GO, KEGG and Reactome categories. Corrected significance and background assumptions should be reviewed.</p></GlassCard>
          <GlassCard><p className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">Biological interaction graph</p><p className="mt-2 text-3xl font-black text-white">{network?.n_nodes ?? "—"} <span className="text-sm font-semibold text-slate-400">nodes</span></p><p className="text-xs text-slate-400">{network?.n_edges ?? 0} STRING edges · score ≥ {score}</p>{network?.hubs?.length ? <p className="mt-3 text-xs leading-5 text-slate-300">Top hubs: {network.hubs.slice(0,5).map((x)=>x.gene).join(", ")}</p> : null}</GlassCard>
          <GlassCard><p className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">Omics differential analysis</p><p className="mt-2 text-3xl font-black text-white">{omics?.n_significant ?? "—"}</p><p className="text-xs text-slate-400">FDR-significant genes</p><p className="mt-3 text-xs leading-5 text-slate-500">{omics ? omics.method : "Welch test + Benjamini–Hochberg on normalized expression."}</p></GlassCard>
          <GlassCard><p className="text-[10px] font-bold uppercase tracking-widest text-violet-300">Public omics discovery</p><p className="mt-2 text-3xl font-black text-white">{geo?.total ?? "—"}</p><p className="text-xs text-slate-400">NCBI GEO series found</p><p className="mt-3 text-xs leading-5 text-slate-500">{geo?.items?.slice(0,2).map((x)=>x.accession).join(" · ") || "Search datasets by organism, disease, tissue or assay."}</p></GlassCard>
          <GlassCard><p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">Variant interpretation context</p><p className="mt-2 text-xl font-black text-white">{variant?.most_severe_consequence || "—"}</p><p className="text-xs text-slate-400">{variant?.assembly || "Ensembl VEP annotation"}</p><p className="mt-3 text-xs leading-5 text-slate-500">{primerRisk ? `${primerRisk.primers?.[0]?.n_variants ?? 0} known variants overlapping primer interval` : "Optional HGVS and primer-interval checks."}</p></GlassCard>
        </div>
        {network?.edges?.length ? <GlassCard className="space-y-3"><h3 className="font-bold text-white">Evidence graph · highest-scoring associations</h3><div className="space-y-2">{network.edges.slice(0,12).map((edge:NetworkEdge,i:number)=><div key={i} className="flex items-center gap-2 text-xs"><span className="min-w-16 rounded-lg bg-cyan-300/10 px-2 py-1 text-center font-bold text-cyan-100">{edge.a}</span><div className="h-px flex-1 bg-gradient-to-r from-cyan-300/60 to-emerald-300/60"/><span className="min-w-16 rounded-lg bg-emerald-300/10 px-2 py-1 text-center font-bold text-emerald-100">{edge.b}</span><span className="w-12 text-right tabular-nums text-slate-400">{Math.round(edge.score*100)}%</span></div>)}</div><p className="text-[10px] leading-5 text-slate-500">STRING functional associations may include text mining and predicted evidence; they do not establish direct physical binding.</p></GlassCard> : null}
      </div>
    </section>

    <section className="space-y-5">
      <SectionHeading kicker="03 / Detailed outputs" title="Review before interpreting or publishing" description="Inspect raw returned records, then export the complete session bundle with source and limitation metadata."/>
      <div className="grid gap-4 lg:grid-cols-2">
        <ResultCard title="RNA-seq manifest validation" result={results.rnaseqManifest}/><ResultCard title="Differential expression · Welch + BH" result={results.omics}/><ResultCard title="Pathway enrichment · g:Profiler" result={results.enrichment}/>
        <ResultCard title="Protein association network · STRING" result={results.network}/>
        <ResultCard title="Omics study discovery · NCBI GEO" result={results.geo}/>
        <ResultCard title="Variant effect annotation · Ensembl VEP" result={results.variant}/>
        <ResultCard title="Primer interval variant overlap · Ensembl" result={results.primerRisk}/>
      </div>
      {geo?.items?.length ? <GlassCard><h3 className="font-bold text-white">GEO studies to inspect</h3><div className="mt-3 space-y-3">{geo.items.slice(0,10).map((item:GeoItem)=><div key={item.accession} className="border-b border-white/10 pb-3 last:border-0"><a href={item.url} target="_blank" rel="noreferrer" className="font-semibold text-cyan-200 underline underline-offset-4">{item.accession} · {item.title || "Untitled series"}</a><p className="mt-1 text-xs text-slate-400">{item.organism} · {item.type} · {item.n_samples ?? "—"} samples · {item.date}</p><p className="mt-1 text-xs leading-5 text-slate-500">{item.summary}</p></div>)}</div></GlassCard> : null}
    </section>

    <section className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center">
      <GlassCard><p className="text-[10px] font-bold uppercase tracking-[.2em] text-emerald-300">04 / Reproducibility</p><h2 className="mt-2 text-xl font-black text-white">Export an evidence-linked research dossier</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">The JSON bundle captures project inputs, returned analysis payloads, retrieval timestamps, provider labels and known limitations. Signed-in users can save project versions to their private BioAIFlow workspace; each stored version is content-hashed but is not an independently audited or regulatory record.</p></GlassCard>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={()=>void saveToWorkspace()} disabled={savingProject || !Object.keys(results).length} className="rounded-xl bg-gradient-to-r from-cyan-300 to-emerald-300 px-6 py-4 text-sm font-black text-[#04111b] disabled:opacity-40">{savingProject ? "Saving…" : savedProjectId ? "Update saved project ↻" : "Save to private workspace ↗"}</button>
        <button type="button" onClick={()=>downloadJson("bioaiflow-research-dossier.json",dossier)} disabled={!Object.keys(results).length} className="rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-6 py-4 text-sm font-black text-cyan-100 disabled:cursor-not-allowed disabled:opacity-40">Export research dossier ↓</button>
      </div>
      {workspaceMessage && <p role="status" className="mt-3 text-xs text-cyan-200">{workspaceMessage}</p>}
      {savedProjects.length > 0 && <div className="mt-5 w-full rounded-xl border border-white/10 bg-black/15 p-4"><p className="text-xs font-bold text-slate-200">Your saved research projects</p><div className="mt-3 flex flex-wrap gap-2">{savedProjects.map(item=><button key={item.id} type="button" onClick={()=>void openSavedProject(item.id)} className={savedProjectId===item.id ? "rounded-lg border border-cyan-300/40 bg-cyan-300/10 px-3 py-2 text-xs text-cyan-100" : "rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300"}>{item.title} · {new Date(item.updated_at).toLocaleDateString()}</button>)}</div></div>}
    </section>

    <section className="rounded-2xl border border-amber-300/20 bg-amber-300/[.05] p-5 text-sm leading-7 text-amber-100/80">
      <strong className="text-amber-200">Scientific scope and current boundaries.</strong> This release integrates local exploratory differential-expression analysis for pre-normalized log2 values plus live enrichment, STRING, GEO discovery, Ensembl VEP and primer-coordinate variant-overlap services. Signed-in users can persist project dossiers in their account workspace. The repository now includes a paired-end Nextflow workflow (FastQC, fastp, Salmon, tximport, DESeq2 and MultiQC) and sample-sheet validation. Remote execution still requires a separately deployed isolated worker, queue and storage; GEO search alone is not RNA-seq analysis. All outputs are research aids and need independent review and, where appropriate, experimental validation.
    </section>

    <section className="space-y-5">
      <SectionHeading kicker="05 / Molecular biology workbench" title="Continue into the existing wet-lab design tools" description="The command center complements the established BioAIFlow modules; it does not replace primer design, qPCR or construct-design workflows."/>
      <div className="flex flex-wrap gap-3">
        <Link href="/?tool=design" className="rounded-xl border border-cyan-300/25 bg-cyan-300/[.06] px-4 py-3 text-sm font-bold text-cyan-100">PCR primer design ↗</Link>
        <Link href="/?tool=qpcr" className="rounded-xl border border-white/10 px-4 py-3 text-sm font-bold text-slate-200">RT-qPCR analysis ↗</Link>
        <Link href="/?tool=bio" className="rounded-xl border border-white/10 px-4 py-3 text-sm font-bold text-slate-200">Sequence & bioinformatics toolbox ↗</Link>
        <Link href="/?tool=multiplex" className="rounded-xl border border-white/10 px-4 py-3 text-sm font-bold text-slate-200">Multiplex PCR ↗</Link>
        <Link href="/?tool=gibson" className="rounded-xl border border-white/10 px-4 py-3 text-sm font-bold text-slate-200">Gibson assembly ↗</Link>
        <Link href="/?tool=crispr" className="rounded-xl border border-white/10 px-4 py-3 text-sm font-bold text-slate-200">CRISPR guide exploration ↗</Link>
      </div>
    </section>

    <div className="flex flex-wrap gap-3"><Link href="/research-copilot" className="rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-300">Interpret with Research Copilot ↗</Link><Link href="/workspace" className="rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-300">Open Research Workspace ↗</Link><Link href="/scientific-quality" className="rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-300">Scientific quality & methods ↗</Link></div>
  </ResearchPageShell>;
}

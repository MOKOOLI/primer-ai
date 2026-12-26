"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { FormEvent } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
const subscribeToLocation = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const getSector = () => new URLSearchParams(window.location.search).get("sector") || "";
const getServerSector = () => "";

const serviceGroups = [
  { id: "pharma", title: "Pharmaceutical R&D & intelligence", description: "Drug-target assessment, mechanism-of-action analysis, clinical evidence and competitive intelligence.", services: ["Drug target assessment and validation", "Mechanism of action and pathway analysis", "Preclinical data and biomarker interpretation", "Clinical-trial evidence review", "Pipeline and competitor intelligence", "Licensing and partnership opportunity analysis"] },
  { id: "gene", title: "Gene expression & genomics", description: "From qPCR and RNA-seq to variant interpretation and biomarker discovery.", services: ["RT-qPCR and ΔΔCt analysis", "Primer design and specificity review", "RNA-seq quality control and differential expression", "GEO dataset analysis", "Variant, SNP and CNV interpretation", "Biomarker and gene-signature discovery"] },
  { id: "crispr", title: "CRISPR & genome engineering", description: "Computational design and analysis of genome-editing experiments.", services: ["CRISPR guide RNA design", "On-target and off-target assessment", "CRISPRi and CRISPRa design", "Amplicon sequencing analysis", "Pooled CRISPR-screen analysis"] },
  { id: "docking", title: "Molecular docking & simulation", description: "Structure preparation, docking, interaction analysis and molecular dynamics.", services: ["Protein–ligand molecular docking", "Protein–protein docking", "Virtual screening and compound prioritization", "Binding-site and interaction analysis", "Molecular-dynamics trajectory analysis"] },
  { id: "bioinformatics", title: "Bioinformatics & systems biology", description: "Sequence, pathway, network and public-dataset analysis.", services: ["DNA, RNA and protein sequence analysis", "GO, KEGG, Reactome and GSEA enrichment", "Protein–protein interaction networks", "Microbiome and metagenomics analysis", "Public NCBI, GEO, SRA and TCGA data analysis"] },
  { id: "omics", title: "Multi-omics", description: "Integrate molecular layers to investigate mechanisms and biomarkers.", services: ["Transcriptomics and differential expression", "Proteomics and phosphoproteomics", "Metabolomics and lipidomics", "Epigenomics and ChIP-seq", "Integrated multi-omics analysis"] },
  { id: "statistics", title: "Biostatistics & meta-analysis", description: "Study planning, statistical modelling and publication-ready reporting.", services: ["Sample-size and power calculation", "Regression, ANOVA and mixed-effects models", "Survival analysis and Cox regression", "ROC, AUC and diagnostic performance", "Systematic review and meta-analysis"] },
  { id: "lab", title: "Laboratory data & imaging", description: "Interpret experimental, cellular, animal and clinical datasets.", services: ["ELISA and standard-curve analysis", "Western blot densitometry", "Flow-cytometry analysis", "Microscopy and immunofluorescence image analysis", "Cell viability, apoptosis and proliferation analysis"] },
  { id: "design", title: "Study design & methodology", description: "Choose a defensible study design before committing time and experimental resources.", services: ["Research question and endpoint definition", "Study design, controls and bias assessment", "Statistical analysis plan", "Method and assay validation planning", "Protocol and methodology review"] },
  { id: "publication", title: "Scientific figures, manuscripts & reports", description: "Transparent, traceable and reproducible research outputs.", services: ["Publication-ready figures and tables", "Methods and results reporting", "Graphical abstracts and pathway diagrams", "Reproducible R/Python notebooks", "Manuscript and supplementary-file review"] },
];

const deliverableOptions = [
  "Cleaned and structured dataset", "Statistical tables and full analysis outputs",
  "Publication-quality figures", "Methods and results report (English)",
  "Methods and results report (Persian)", "Reproducible code or notebook",
  "Scientific interpretation and limitations", "Supplementary files",
  "Structured project dossier",
];

const initialForm = {
  full_name: "", email: "", phone: "", institution: "", project_title: "", discipline: "",
  project_summary: "", data_type: "", sample_size: "", methods_software: "",
  deadline: "flexible", budget_range: "to_be_discussed", target_journal: "",
  file_link: "", additional_notes: "", consent: false, website: "",
};
const inputClass = "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-100";
const labelClass = "block text-sm font-semibold text-slate-700";

export default function EnglishOrdersPage() {
  const sector = useSyncExternalStore(subscribeToLocation, getSector, getServerSector);
  const isPharma = sector === "pharma";
  const isValidation = sector === "research-validation";
  const [form, setForm] = useState(initialForm);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [deliverables, setDeliverables] = useState<string[]>([]);
  const [department, setDepartment] = useState("");
  const [requesterRole, setRequesterRole] = useState("");
  const [ndaStatus, setNdaStatus] = useState("not_discussed");
  const [dataClassification, setDataClassification] = useState("public_or_non_sensitive");
  const [procurementMode, setProcurementMode] = useState("to_be_discussed");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ code?: string; trackUrl?: string; error?: string } | null>(null);
  const [search, setSearch] = useState("");

  const selectedGroups = useMemo(
    () => serviceGroups.filter(group => group.services.some(service => selectedServices.includes(service))).map(group => group.id),
    [selectedServices]
  );
  const visibleGroups = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return serviceGroups;
    return serviceGroups.map(group => ({
      ...group,
      services: group.services.filter(service => (group.title + " " + group.description + " " + service).toLowerCase().includes(query)),
    })).filter(group => group.services.length || group.title.toLowerCase().includes(query));
  }, [search]);
  const progress = Math.round((
    Number(!!form.full_name) + Number(!!form.email) + Number(!!form.project_title) +
    Number(form.project_summary.trim().length >= 30) + Number(selectedServices.length > 0) +
    Number(deliverables.length > 0)
  ) / 6 * 100);

  function field(key: keyof typeof initialForm, value: string | boolean) {
    setForm(old => ({ ...old, [key]: value }));
  }
  function toggleService(service: string) {
    setSelectedServices(old => old.includes(service) ? old.filter(item => item !== service) : [...old, service]);
  }
  function toggleDeliverable(item: string) {
    setDeliverables(old => old.includes(item) ? old.filter(value => value !== item) : [...old, item]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(null);
    if (!selectedGroups.length || !selectedServices.length || !deliverables.length) {
      setResult({ error: "Select at least one service area, one service and one deliverable." });
      return;
    }
    if (form.project_summary.trim().length < 30) {
      setResult({ error: "Please provide a project summary of at least 30 characters." });
      return;
    }
    if (!form.consent) {
      setResult({ error: "Please confirm the privacy notice before submitting." });
      return;
    }
    setLoading(true);
    try {
      const organizationNotes = isPharma
        ? [
            "Additional pharmaceutical organization details:",
            "Requesting department: " + (department || "Not specified"),
            "Requester role: " + (requesterRole || "Not specified"),
            "NDA status: " + ndaStatus,
            "Procurement method: " + procurementMode,
            "Data classification: " + dataClassification,
            form.additional_notes,
          ].filter(Boolean).join("\n")
        : form.additional_notes;
      const response = await fetch(API + "/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          additional_notes: organizationNotes.slice(0, 3000),
          service_groups: selectedGroups,
          services: selectedServices.slice(0, 80),
          deliverables: deliverables.slice(0, 12),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = data?.detail;
        const message = typeof detail === "string"
          ? detail
          : Array.isArray(detail)
            ? detail.map((item: unknown) => {
                const issue = item && typeof item === "object" ? item as Record<string, unknown> : {};
                const location = Array.isArray(issue.loc) ? issue.loc.filter((part): part is string => typeof part === "string" && part !== "body").join(" → ") : "";
                const description = typeof issue.msg === "string" ? issue.msg : "";
                return [location, description].filter(Boolean).join(": ");
              }).filter(Boolean).join("; ")
            : "Your request could not be submitted. Please review the form and try again.";
        throw new Error(message || "Your request could not be submitted.");
      }
      setResult({
        code: data.order_code || "Received",
        trackUrl: typeof data.tracking_token === "string" ? `/orders/track?token=${encodeURIComponent(data.tracking_token)}` : undefined,
      });
      setForm(initialForm);
      setSelectedServices([]);
      setDeliverables([]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setResult({ error: error instanceof Error ? error.message : "Could not connect to the server." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main lang="en" dir="ltr" className="min-h-screen overflow-hidden bg-[#f5f8f8] text-slate-900">
      <div className="pointer-events-none fixed inset-0 -z-0 opacity-60" style={{ backgroundImage: "radial-gradient(#cbd5e1 0.7px, transparent 0.7px)", backgroundSize: "22px 22px" }} />
      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        <nav className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-950 text-sm font-black text-teal-300 shadow-lg">B.</span><span><b className="block text-sm tracking-tight">BioAIFlow</b><span className="text-[11px] text-slate-500">Research services</span></span></Link>
          <Link href="/hubs" className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-teal-300 hover:text-teal-800">Explore hubs</Link>
        </nav>

        <header className="mt-7 grid gap-7 rounded-[2rem] bg-[#101a30] p-6 text-white shadow-xl shadow-slate-900/10 md:grid-cols-[1.2fr_.8fr] md:p-10">
          <div>
            <span className="inline-flex rounded-full border border-teal-300/25 bg-teal-300/10 px-3 py-2 text-[10px] font-extrabold tracking-[.16em] text-teal-200">
              {isPharma ? "PHARMACEUTICAL R&D · B2B SERVICES" : isValidation ? "RESEARCH DESIGN · METHODS · VALIDATION" : "RESEARCH & COMPUTATIONAL BIOLOGY"}
            </span>
            <h1 className="mt-5 max-w-3xl text-3xl font-black leading-tight sm:text-5xl">
              {isPharma ? <>From a drug-development question to a <span className="text-teal-300">defensible decision</span></> : isValidation ? <>From a research question to a <span className="text-teal-300">validated output</span></> : <>From raw data to <span className="text-teal-300">scientific insight</span></>}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-8 text-slate-300 sm:text-base">
              {isPharma
                ? "Submit a scoped request for pharmaceutical R&D, product development, evidence assessment and competitive intelligence. Feasibility, scope, timing and cost are reviewed before any work is accepted."
                : isValidation
                  ? "Request support for study design, sample-size planning, statistical analysis, methodology review, assay validation and research reproducibility."
                  : "Select the research and computational services you need, then share your project brief for expert review. Scope, feasibility, timing and cost are confirmed before work begins."}
            </p>
            <div className="mt-7 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-300">
              {(isPharma ? ["Drug target assessment", "MoA analysis", "Clinical evidence", "Regulatory monitoring", "Competitive intelligence"] : isValidation ? ["Study design", "Sample size", "Biostatistics", "Method validation", "Reproducibility"] : ["Biostatistics", "Gene expression", "CRISPR", "Molecular docking", "Multi-omics"]).map(item => <span key={item} className="rounded-full border border-white/10 bg-white/5 px-3 py-2">{item}</span>)}
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/[.06] p-5 backdrop-blur">
            <div className="flex items-center justify-between text-xs"><span className="font-bold text-slate-200">Request completion</span><b className="text-teal-300">{progress}%</b></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-teal-300 transition-all" style={{ width: progress + "%" }} /></div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-2xl bg-black/15 p-3"><b className="block text-2xl">{serviceGroups.length}</b><span className="mt-1 block text-[10px] text-slate-400">Service domains</span></div>
              <div className="rounded-2xl bg-black/15 p-3"><b className="block text-2xl">No fee</b><span className="mt-1 block text-[10px] text-slate-400">To submit a request</span></div>
            </div>
            <p className="mt-4 text-[11px] leading-6 text-slate-400">Submitting a request is free. No payment is taken. A quote is shared for approval before any paid work begins.</p>
          </div>
        </header>

        {result?.code && <div role="status" className="mt-7 rounded-3xl border border-teal-200 bg-teal-50 p-6 text-teal-950">
          <b className="text-lg">Your request has been recorded.</b>
          <p className="mt-2 text-sm">Reference: <b dir="ltr">{result.code}</b></p>
          <p className="mt-2 text-sm">No payment has been taken. The team will review feasibility and scope before preparing a quotation.</p>
          {result.trackUrl && <Link href={result.trackUrl} className="mt-4 inline-flex rounded-xl bg-teal-800 px-5 py-3 text-sm font-bold text-white">Track request status</Link>}
        </div>}
        {result?.error && <div role="alert" className="mt-7 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-800">{result.error}</div>}

        <form onSubmit={submit} className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            <section id="services" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-end justify-between gap-3"><div><span className="text-[10px] font-black tracking-[.18em] text-teal-700">01 / SELECT SERVICES</span><h2 className="mt-2 text-2xl font-black">Service catalogue</h2><p className="mt-2 text-sm text-slate-500">Choose one or more services. Your selected areas are calculated automatically.</p></div><span className="rounded-full bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800">{selectedServices.length} selected</span></div>
              <label className="mt-5 block"><span className="sr-only">Search services</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search services, e.g. RNA-seq, target assessment, CRISPR…" className={inputClass} /></label>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {visibleGroups.map(group => <fieldset key={group.id} className="rounded-2xl border border-slate-200 p-4">
                  <legend className="px-1 text-sm font-extrabold text-[#102b3b]">{group.title}</legend>
                  <p className="mb-3 text-xs leading-6 text-slate-500">{group.description}</p>
                  <div className="space-y-2">
                    {group.services.map(service => <label key={service} className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-slate-700">
                      <input type="checkbox" checked={selectedServices.includes(service)} onChange={() => toggleService(service)} className="mt-1 h-4 w-4 shrink-0 accent-teal-700" />
                      <span>{service}</span>
                    </label>)}
                  </div>
                </fieldset>)}
                {!visibleGroups.length && <p className="col-span-full rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No matching services. Try another search.</p>}
              </div>
            </section>

            <section id="project" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <span className="text-[10px] font-black tracking-[.18em] text-teal-700">02 / PROJECT BRIEF</span><h2 className="mt-2 text-2xl font-black">Project details</h2><p className="mt-2 text-sm leading-6 text-slate-500">Share enough context for an initial scientific and feasibility review.</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className={labelClass}>Full name *<input required minLength={2} maxLength={120} className={inputClass} value={form.full_name} onChange={event => field("full_name", event.target.value)} /></label>
                <label className={labelClass}>Email *<input required type="email" maxLength={254} className={inputClass} value={form.email} onChange={event => field("email", event.target.value)} dir="ltr" placeholder="name@example.com" /></label>
                <label className={labelClass}>Phone or messenger<input maxLength={40} className={inputClass} value={form.phone} onChange={event => field("phone", event.target.value)} /></label>
                <label className={labelClass}>{isPharma ? "Pharmaceutical company / organization *" : "University, institution or organization"}<input required={isPharma} maxLength={180} className={inputClass} value={form.institution} onChange={event => field("institution", event.target.value)} /></label>
                <label className={labelClass}>Project or manuscript title *<input required minLength={3} maxLength={220} className={inputClass} value={form.project_title} onChange={event => field("project_title", event.target.value)} /></label>
                <label className={labelClass}>Discipline / project area<input maxLength={120} className={inputClass} value={form.discipline} onChange={event => field("discipline", event.target.value)} /></label>
                {isPharma && <>
                  <label className={labelClass}>Requesting department<select className={inputClass} value={department} onChange={event => setDepartment(event.target.value)}><option value="">Select department</option><option value="rnd">R&D</option><option value="medical">Medical affairs</option><option value="regulatory">Regulatory affairs</option><option value="quality">Quality assurance</option><option value="business">Business development</option><option value="other">Other</option></select></label>
                  <label className={labelClass}>Your role<input maxLength={120} className={inputClass} value={requesterRole} onChange={event => setRequesterRole(event.target.value)} placeholder="e.g. R&D manager" /></label>
                  <label className={labelClass}>NDA status<select className={inputClass} value={ndaStatus} onChange={event => setNdaStatus(event.target.value)}><option value="not_discussed">Not discussed</option><option value="required_before_data">Required before data exchange</option><option value="already_signed">Already signed</option><option value="not_required">Not required</option></select></label>
                  <label className={labelClass}>Procurement method<select className={inputClass} value={procurementMode} onChange={event => setProcurementMode(event.target.value)}><option value="to_be_discussed">To be discussed after review</option><option value="purchase_order">Purchase order (PO)</option><option value="contract">Organizational contract</option><option value="direct_invoice">Direct invoice</option></select></label>
                  <label className={labelClass}>Data classification<select className={inputClass} value={dataClassification} onChange={event => setDataClassification(event.target.value)}><option value="public_or_non_sensitive">Public or non-sensitive</option><option value="internal_non_sensitive">Internal, non-confidential</option><option value="confidential_pending_nda">Confidential; only after NDA and secure-channel approval</option></select></label>
                </>}
              </div>
              <label className={labelClass + " mt-5"}>Research question and project summary *<textarea required minLength={30} maxLength={6000} rows={5} className={inputClass + " resize-y"} value={form.project_summary} onChange={event => field("project_summary", event.target.value)} placeholder="Describe the scientific question, model or sample type, study groups, endpoints and current project status." /></label>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className={labelClass}>Data type<select className={inputClass} value={form.data_type} onChange={event => field("data_type", event.target.value)}><option value="">Select data type</option>{["Excel / CSV","SPSS / SAV","R / RDS","FASTQ / FASTA","Counts / TPM / FPKM","Images / microscopy","Clinical or trial data","Other"].map(item => <option key={item}>{item}</option>)}</select></label>
                <label className={labelClass}>Sample size / groups<input maxLength={80} className={inputClass} value={form.sample_size} onChange={event => field("sample_size", event.target.value)} placeholder="e.g. 60 samples, 3 groups" /></label>
                <label className={labelClass}>Target journal<input maxLength={180} className={inputClass} value={form.target_journal} onChange={event => field("target_journal", event.target.value)} /></label>
                <label className={labelClass}>Preferred methods or software<input maxLength={1500} className={inputClass} value={form.methods_software} onChange={event => field("methods_software", event.target.value)} placeholder="e.g. R, GraphPad, DESeq2, GROMACS" /></label>
              </div>
              <label className={labelClass + " mt-4"}>Secure file link (optional)<input type="url" maxLength={1000} className={inputClass} value={form.file_link} onChange={event => field("file_link", event.target.value)} placeholder="https://…" dir="ltr" /><span className="mt-2 block text-xs font-normal leading-5 text-slate-500">Only share links to public or non-sensitive materials. Do not include patient-identifiable or confidential company data.</span></label>
            </section>

            <section id="deliverables" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <span className="text-[10px] font-black tracking-[.18em] text-teal-700">03 / DELIVERABLES</span><h2 className="mt-2 text-2xl font-black">Outputs and timing</h2><p className="mt-2 text-sm text-slate-500">Select the outputs you expect at the end of the project.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">{deliverableOptions.map(item => <label key={item} className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-xs leading-5 text-slate-700"><input type="checkbox" checked={deliverables.includes(item)} onChange={() => toggleDeliverable(item)} className="mt-1 h-4 w-4 accent-teal-700" /><span>{item}</span></label>)}</div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className={labelClass}>Preferred timeline<select className={inputClass} value={form.deadline} onChange={event => field("deadline", event.target.value)}><option value="flexible">Flexible / to be discussed</option><option value="1_week">Within one week</option><option value="2_weeks">Within two weeks</option><option value="1_month">Within one month</option><option value="urgent">Urgent — subject to review</option></select></label>
                <label className={labelClass}>Budget range (optional)<select className={inputClass} value={form.budget_range} onChange={event => field("budget_range", event.target.value)}><option value="to_be_discussed">To be discussed after review</option><option value="under_5m">Under 5 million Toman</option><option value="5m_15m">5–15 million Toman</option><option value="15m_40m">15–40 million Toman</option><option value="over_40m">Over 40 million Toman</option></select></label>
              </div>
              <label className={labelClass + " mt-4"}>Additional notes<textarea rows={3} maxLength={3000} className={inputClass + " resize-y"} value={form.additional_notes} onChange={event => field("additional_notes", event.target.value)} /></label>
            </section>

            <section id="review" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <span className="text-[10px] font-black tracking-[.18em] text-teal-700">04 / REVIEW & SUBMIT</span><h2 className="mt-2 text-2xl font-black">Submit your request</h2>
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-950"><b>Privacy and scientific integrity:</b> Do not submit patient-identifiable data, confidential company files or restricted information through this public form. Use public or non-sensitive materials until a secure workspace and appropriate legal agreement are in place. Computational analysis does not replace experimental or clinical validation.</div>
              <label className="mt-5 flex cursor-pointer items-start gap-3 text-xs leading-6 text-slate-600"><input type="checkbox" checked={form.consent} onChange={event => field("consent", event.target.checked)} className="mt-1 h-4 w-4 accent-teal-700" /><span>I have read the <Link href="/privacy" className="font-bold text-teal-800 underline">privacy notice</Link> and consent to processing all information I submit with this request, including contact details, project description, selected services and deliverables, budget, notes and any file link. If configured, relevant order details may be shared with authorized administrators through a restricted Telegram chat; a public channel receives only a limited non-identifying notice. Telegram is not a secure research-data workspace.</span></label>
              <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={form.website} onChange={event => field("website", event.target.value)} />
              <button type="submit" disabled={loading} className="mt-6 flex w-full items-center justify-center gap-3 rounded-2xl bg-teal-800 px-6 py-4 text-sm font-black text-white shadow-xl shadow-teal-900/15 transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Submitting…" : "Submit research request"}</button>
              <p className="mt-4 text-xs leading-6 text-slate-500">Submitting a request is free. A scope, timeline and quotation will be shared for your approval before paid work begins.</p>
            </section>
          </div>

          <aside className="h-fit space-y-5 lg:sticky lg:top-6">
            <div className="rounded-3xl bg-slate-950 p-5 text-white shadow-xl">
              <span className="text-[10px] font-black tracking-[.16em] text-teal-300">YOUR REQUEST</span><h3 className="mt-2 text-lg font-black">Request summary</h3>
              <div className="mt-5 flex items-center justify-between text-xs"><span className="text-slate-400">Service areas</span><b>{selectedGroups.length}</b></div>
              <div className="mt-2 flex items-center justify-between text-xs"><span className="text-slate-400">Selected services</span><b className="text-teal-300">{selectedServices.length}</b></div>
              <div className="mt-2 flex items-center justify-between text-xs"><span className="text-slate-400">Deliverables</span><b>{deliverables.length}</b></div>
              {selectedServices.length ? <div className="mt-5 max-h-64 space-y-2 overflow-auto">{selectedServices.map(item => <div key={item} className="flex gap-2 text-[10px] leading-5 text-slate-300"><span className="text-teal-300">✓</span><span>{item}</span></div>)}</div> : <p className="mt-5 rounded-xl bg-white/5 p-3 text-xs leading-6 text-slate-400">Your selected services will appear here.</p>}
              {deliverables.length > 0 && <div className="mt-4 border-t border-white/10 pt-4"><b className="text-xs">Expected outputs</b><div className="mt-2 flex flex-wrap gap-1.5">{deliverables.map(item => <span key={item} className="rounded-lg bg-teal-300/10 px-2 py-1 text-[9px] text-teal-100">{item}</span>)}</div></div>}
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5"><b className="text-sm">What happens next?</b><ol className="mt-3 space-y-3 text-xs leading-6 text-slate-600"><li><b className="me-2 text-teal-700">01</b>Scientific and feasibility review</li><li><b className="me-2 text-teal-700">02</b>Scope, deliverables and timeline confirmation</li><li><b className="me-2 text-teal-700">03</b>Quotation shared for approval</li><li><b className="me-2 text-teal-700">04</b>Work begins only after agreement</li></ol></div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5"><b className="text-sm">Need guidance before submitting?</b><p className="mt-2 text-xs leading-6 text-slate-500">Describe the research question and available data. The initial review can help clarify the most suitable analytical route.</p><a href="mailto:bioaiflow@gmail.com" className="mt-3 inline-flex text-xs font-bold text-teal-800 underline">Contact BioAIFlow</a></div>
          </aside>
        </form>
        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-400"><span>BioAIFlow · Pharmaceutical and life-science research services</span><Link href="/privacy" className="font-bold text-teal-800 underline">Privacy notice</Link></footer>
      </div>
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import PharmaHypothesisCandidates from "./PharmaHypothesisCandidates";
import PharmaRegulatoryLandscapePanel from "./PharmaRegulatoryLandscapePanel";
import { buildPharmaDossierMarkdown, pharmaDossierMarkdownFilename } from "./pharma-dossier-report.mjs";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type Node = { id: string; type: string; identifier: string; label: string; provider: string; source_url?: string; metadata?: Record<string, unknown>; provenance?: { provider?: string; source_record_id?: string; source_url?: string; retrieved_at?: string | null; license?: string } };
type Edge = { source: string; target: string; relationship: string; provider: string; source_url?: string; basis: string; evidence?: Record<string, unknown> };
type EvidenceRecord = {
  schema_version: string; evidence_id: string; provider: string; source_record_id: string;
  source_url: string; license: string; retrieved_at: string; publication_date?: string | null;
  claim?: string | null; study_type?: string | null; study_model: string;
  organism_or_population?: string | null; sample_size?: number | null; outcome?: string | null;
  direction_of_effect: string; finding_polarity: string; limitations?: string | null;
};
type AssociationRanking = {
  disease_id: string; methodology: string; requested_target_count: number; retrieved_target_count: number;
  ranking: { target_id: string; symbol: string; status: string; association_score: number | null; error?: string;
    evidence_ref?: { provider: string; source_record_id: string; source_url: string; evidence_id: string } }[];
  limitations: string[];
};
type Dossier = {
  schema: string; generated_at: string; research_question: string;
  query: { target_id: string; compound_id: string; trial_ids: string[] };
  graph: { nodes: Node[]; edges: Edge[] };
  evidence_records?: EvidenceRecord[];
  evidence_record_count?: number;
  sources: { provider: string; status: string; retrieved_at?: string; source_url?: string; error?: string; license?: string }[];
  coverage: { node_count: number; edge_count: number; trial_records: number; publication_records: number; activity_records: number };
  research_gaps: { source: string; area: string; status: string; note: string }[];
  follow_up_queue: { source: string; priority: string; area: string; reason: string }[];
  evidence_assessments?: {
    clinical_trials: {
      record_id: string; assessment: { score: number; scale: string };
      review_flags: { code: string; severity: string; message?: string }[];
      study_characterization?: {
        design: { classification: string; source_study_type: string | null; phases: string[]; allocation: string | null; intervention_model: string | null; primary_purpose: string | null; masking: string | null; masking_description?: string | null };
        population: { conditions: string[]; sex: string | null; minimum_age: string | null; maximum_age: string | null; standard_ages?: string[]; healthy_volunteers?: boolean | null; enrollment_count: number | null; enrollment_type: string | null };
        outcomes: { primary_outcomes: { measure: string; time_frame: string; description?: string }[]; results_available: boolean; reported_outcome_measure_count: number };
      };
    }[];
    chembl_activities: { items: { activity_id?: number; assessment: { score: number; scale: string }; review_flags: { code: string; severity: string }[] }[] } | null;
    interpretation: string;
  };
  contradiction_assessment?: {
    clusters: { claim_key: string; context_key: string; status: string; record_count: number; supporting_record_ids: string[]; refuting_record_ids: string[]; interpretation: string }[];
    unassessable_records: { evidence_id: string; reason: string }[];
    limitations: string[];
  };
  target_review: {
    target_id: string | null; status: string; pathway_records: number; drug_mechanism_links: number;
    biological_priority_score: number | null; priority_note: string; disease_association_count?: number;
    top_disease_associations?: { disease_id: string; disease_name: string; association_score: number; datatype_scores?: { id: string; score: number }[]; source_url?: string }[];
    priority_assessment?: {
      status: string; available_dimensions: string[]; missing_dimensions: string[];
      unscored_dimensions?: string[]; composite_score: number | null; note: string;
      dimension_evidence?: Record<string, {
        status: string;
        scored_evidence: { value: number; source_datatype?: string; evidence_ref: { provider: string; source_record_id: string; source_url: string; scope?: { disease_id?: string } } }[];
        unscored_evidence: { provider: string; source_record_id: string; source_url: string }[];
      }>;
    };
  };
  hypothesis_candidates: { id: string; rule: string; title: string; research_question: string; rationale: string; evidence_level: string; review_required: boolean; evidence: { node_id: string; label: string; provider: string; source_url: string; source_record_id: string }[]; validation_requirements: string[]; limitations: string[] }[];
  interpretation_boundary: string;
};

function download(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: unknown) {
  let text = String(value ?? "");
  if (/^[\s\u0000-\u001f]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export default function PharmaIntelligenceDossierPage() {
  const [lang, setLang] = useState<"fa" | "en">("fa");
  const [token, setToken] = useState("");
  const [targetId, setTargetId] = useState("");
  const [compoundId, setCompoundId] = useState("");
  const [trialIds, setTrialIds] = useState("");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dossier, setDossier] = useState<Dossier | null>(null);
  const [rankingDiseaseId, setRankingDiseaseId] = useState("");
  const [rankingTargetIds, setRankingTargetIds] = useState("");
  const [rankingLoading, setRankingLoading] = useState(false);
  const [rankingError, setRankingError] = useState("");
  const [rankingResult, setRankingResult] = useState<AssociationRanking | null>(null);
  const fa = lang === "fa";

  useEffect(() => {
    const sync = () => {
      try {
        setLang(window.location.pathname === "/fa" || window.location.pathname.startsWith("/fa/") ? "fa" : "en");
        setToken(window.sessionStorage.getItem("token") || "");
      } catch {
        setLang("fa");
        setToken("");
      }
    };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener("bioaiflow:language-change", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("bioaiflow:language-change", sync);
    };
  }, []);

  async function buildDossier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setDossier(null);
    if (!token) {
      setError(fa ? "برای ساخت پرونده ابتدا وارد حساب شوید." : "Sign in before building a dossier.");
      return;
    }
    const ids = trialIds.split(/[\s,;]+/).map((value) => value.trim().toUpperCase()).filter(Boolean);
    if (ids.length > 10) {
      setError(fa ? "حداکثر ۱۰ شناسه کارآزمایی مجاز است." : "Enter no more than 10 trial identifiers.");
      return;
    }
    const params = new URLSearchParams();
    if (targetId.trim()) params.set("target_id", targetId.trim().toUpperCase());
    if (compoundId.trim()) params.set("compound_id", compoundId.trim().toUpperCase());
    if (question.trim()) params.set("research_question", question.trim());
    ids.forEach((id) => params.append("trial_ids", id));
    if (![targetId.trim(), compoundId.trim(), question.trim(), ...ids].some(Boolean)) {
      setError(fa ? "حداقل یک هدف، ترکیب، شناسه کارآزمایی یا پرسش وارد کنید." : "Enter at least one target, compound, trial ID or research question.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API}/pharma/intelligence/dossier?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }, cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : (fa ? "ساخت پرونده ناموفق بود." : "Could not build the dossier."));
      setDossier(data as Dossier);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (fa ? "خطای ارتباط با سرویس." : "Service connection error."));
    } finally {
      setLoading(false);
    }
  }

  async function runAssociationRanking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRankingError("");
    setRankingResult(null);
    if (!token) {
      setRankingError(fa ? "برای رتبه‌بندی ابتدا وارد حساب شوید." : "Sign in before ranking targets.");
      return;
    }
    const ids = Array.from(new Set(rankingTargetIds.split(/[\\s,;]+/)
      .map((value) => value.trim().toUpperCase()).filter(Boolean)));
    if (ids.length < 2 || ids.length > 20) {
      setRankingError(fa ? "بین ۲ تا ۲۰ شناسه یکتای Ensembl وارد کنید." : "Enter between 2 and 20 unique Ensembl IDs.");
      return;
    }
    if (!rankingDiseaseId.trim()) {
      setRankingError(fa ? "شناسه بیماری را وارد کنید." : "Enter a disease identifier.");
      return;
    }
    const params = new URLSearchParams({ disease_id: rankingDiseaseId.trim() });
    ids.forEach((id) => params.append("target_ids", id));
    setRankingLoading(true);
    try {
      const response = await fetch(`${API}/pharma/intelligence/targets/association-ranking?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }, cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : (fa ? "رتبه‌بندی انجام نشد." : "Target ranking failed."));
      setRankingResult(data as AssociationRanking);
    } catch (cause) {
      setRankingError(cause instanceof Error ? cause.message : (fa ? "خطای ارتباط با سرویس." : "Service connection error."));
    } finally {
      setRankingLoading(false);
    }
  }

  function exportJson() {
    if (!dossier) return;
    download(JSON.stringify(dossier, null, 2), "bioaiflow-pharma-dossier.json", "application/json;charset=utf-8");
  }

  function exportCsv() {
    if (!dossier) return;
    const rows = [
      ["record_type", "id", "label", "provider", "source_url", "source_record_id", "retrieved_at", "license", "metadata_or_relationship"],
      ...dossier.graph.nodes.map((node) => ["node", node.id, node.label, node.provider, node.source_url || "", node.provenance?.source_record_id || "", node.provenance?.retrieved_at || "", node.provenance?.license || "", JSON.stringify(node.metadata || {})]),
      ...dossier.graph.edges.map((edge) => ["edge", edge.source, edge.target, edge.provider, edge.source_url || "", "", "", "", JSON.stringify({ relationship: edge.relationship, basis: edge.basis, evidence: edge.evidence || null })]),
      ...(dossier.target_review.top_disease_associations || []).map((item) => ["target_disease_association", item.disease_id, item.disease_name, "Open Targets Platform", item.source_url || "", item.disease_id, "", "Open Targets association score", JSON.stringify({ association_score: item.association_score, datatype_scores: item.datatype_scores || [] })]),
      ...Object.entries(dossier.target_review.priority_assessment?.dimension_evidence || {}).flatMap(([dimension, item]) => [
        ...item.scored_evidence.map((entry) => ["target_priority_dimension", dimension, String(entry.value), entry.evidence_ref.provider, entry.evidence_ref.source_url, entry.evidence_ref.source_record_id, "", "provider-scored evidence", JSON.stringify({ scope: entry.evidence_ref.scope || null, source_datatype: entry.source_datatype || null })]),
        ...item.unscored_evidence.map((entry) => ["target_priority_dimension", dimension, item.status, entry.provider, entry.source_url, entry.source_record_id, "", "source record; no score", ""])
      ]),
      ...(dossier.evidence_assessments?.clinical_trials || []).map((item) => ["clinical_trial_metadata_assessment", item.record_id, item.record_id, "ClinicalTrials.gov", "", item.record_id, "", item.assessment.scale, JSON.stringify({ score: item.assessment.score, review_flags: item.review_flags, study_characterization: item.study_characterization || null })]),
      ...(dossier.evidence_assessments?.chembl_activities?.items || []).map((item) => ["chembl_activity_metadata_assessment", item.activity_id || "", item.activity_id || "", "ChEMBL", "", String(item.activity_id || ""), "", item.assessment.scale, JSON.stringify({ score: item.assessment.score, review_flags: item.review_flags })]),
      ...(dossier.evidence_records || []).map((item) => ["evidence_record", item.evidence_id, item.claim || item.source_record_id, item.provider, item.source_url, item.source_record_id, item.retrieved_at, item.license, JSON.stringify({ study_type: item.study_type, study_model: item.study_model, organism_or_population: item.organism_or_population, sample_size: item.sample_size, outcome: item.outcome, direction_of_effect: item.direction_of_effect, finding_polarity: item.finding_polarity, limitations: item.limitations })]),
      ...dossier.hypothesis_candidates.map((item) => ["hypothesis_candidate", item.id, item.title, "BioAIFlow rule engine", "", "", "", item.evidence_level, JSON.stringify({ research_question: item.research_question, evidence: item.evidence, validation_requirements: item.validation_requirements, limitations: item.limitations })]),
    ];
    download("\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n"), "bioaiflow-pharma-dossier.csv", "text/csv;charset=utf-8");
  }

  function exportMarkdown() {
    if (!dossier) return;
    const identifier = dossier.query.target_id || dossier.query.compound_id || dossier.generated_at?.slice(0, 10) || "research";
    download(buildPharmaDossierMarkdown(dossier, lang), pharmaDossierMarkdownFilename(identifier), "text/markdown;charset=utf-8");
  }

  const t = {
    title: fa ? "پرونده یکپارچه هوشمندی دارویی" : "Integrated Pharma Intelligence Dossier",
    intro: fa ? "رکوردهای عمومی هدف، ترکیب، آزمون، مقاله و کارآزمایی را در یک گراف قابل رهگیری گردآوری کنید. فقط روابطی نمایش داده می‌شوند که منبع اصلی صریحاً ثبت کرده باشد." : "Bring public target, compound, assay, publication and trial records into one traceable graph. Only relationships explicitly present in source records are shown.",
    target: fa ? "شناسه Ensembl هدف" : "Ensembl target ID",
    compound: fa ? "شناسه ChEMBL ترکیب" : "ChEMBL compound ID",
    trials: fa ? "شناسه‌های کارآزمایی (حداکثر ۱۰)" : "Trial IDs (up to 10)",
    question: fa ? "پرسش پژوهش برای جست‌وجوی مقاله" : "Research question for publication search",
    build: fa ? "ساخت پرونده" : "Build dossier",
    rankingTitle: fa ? "مقایسه و رتبه‌بندی اهداف برای یک بیماری" : "Compare and rank targets for a disease",
    rankingIntro: fa ? "۲ تا ۲۰ شناسه ژن Ensembl و یک شناسه بیماری وارد کنید. رتبه‌بندی بر اساس امتیاز ارتباط Open Targets است، نه اثربخشی درمانی." : "Enter 2–20 Ensembl gene IDs and one disease ID. Ranking uses Open Targets association scores, not therapeutic efficacy.",
    diseaseIdentifier: fa ? "شناسه پایدار بیماری" : "Stable disease identifier",
    targetCandidates: fa ? "شناسه‌های Ensembl (با ویرگول یا فاصله جدا کنید)" : "Ensembl target IDs (comma or space separated)",
    rankTargets: fa ? "رتبه‌بندی اهداف" : "Rank targets",
    rankedBy: fa ? "مبنای رتبه‌بندی" : "Ranking basis",
    notRanked: fa ? "برای این هدف امتیاز قابل رتبه‌بندی دریافت نشد." : "No rankable association score was returned for this target.",
    nodes: fa ? "رکوردهای گراف" : "Graph records",
    edges: fa ? "روابط مستند" : "Documented relationships",
    gaps: fa ? "خلأهای پژوهشی و پوشش منبع" : "Research gaps & source coverage",
    sources: fa ? "وضعیت منابع" : "Source status",
    evidenceRecords: fa ? "رکوردهای شواهد نرمال‌سازی‌شده" : "Normalized evidence records",
    recordOnly: fa ? "این رکورد، منشأ داده را ثبت می‌کند و به‌تنهایی یک ادعای علمی ارزیابی‌شده نیست." : "This record preserves source provenance; it is not by itself an appraised scientific claim.",
    associations: fa ? "ارتباط‌های هدف با بیماری‌ها" : "Target–disease associations",
    associationScore: fa ? "امتیاز ارتباط Open Targets" : "Open Targets association score",
    metadataAssessment: fa ? "کامل‌بودن فراداده شواهد" : "Evidence metadata completeness",
    metadataOnly: fa ? "این امتیاز فقط کامل‌بودن فیلدهای فراداده را می‌سنجد، نه کیفیت مطالعه یا قطعیت شواهد." : "This score measures metadata completeness only, not study quality or evidence certainty.",
    contradictions: fa ? "بررسی شواهد متعارض" : "Contradiction assessment",
    unassessable: fa ? "رکوردهای نیازمند کدگذاری ادعا و زمینه" : "Records awaiting claim/context coding",
    missingDimensions: fa ? "ابعاد فاقد ارزیابی" : "Dimensions not yet assessed",
    dimensionEvidence: fa ? "وضعیت شواهد هر بُعد" : "Evidence by prioritization dimension",
    sourceScored: fa ? "دارای امتیاز منبع" : "Source-scored",
    recordsOnly: fa ? "رکورد موجود، بدون امتیاز معتبر" : "Records present; no validated score",
    compositeWithheld: fa ? "امتیاز ترکیبی هدف به‌دلیل ناکافی بودن ابعاد ارزیابی‌شده محاسبه نشده است." : "Composite target-priority score is withheld because too few dimensions have independently assessed values.",
    boundary: fa ? "مرز تفسیر" : "Interpretation boundary",
    provenance: fa ? "منشأ و رهگیری رکورد" : "Record provenance",
    recordId: fa ? "شناسه رکورد منبع" : "Source record ID",
    retrievedAt: fa ? "زمان بازیابی" : "Retrieved at",
    license: fa ? "مجوز / شرایط استفاده" : "License / terms",
    notProvided: fa ? "در داده منبع ارائه نشده" : "Not supplied by source",
  };

  return <main lang={lang} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#071522] px-4 py-10 text-slate-100 md:px-8">
    <div className="mx-auto max-w-6xl space-y-7">
      <nav className="text-xs text-slate-400"><Link href="/" className="hover:text-teal-300">BioAIFlow</Link><span className="mx-2">/</span><Link href="/research/pharma-data-bank" className="hover:text-teal-300">{fa ? "بانک داده دارویی" : "Pharma Data Bank"}</Link><span className="mx-2">/</span>{t.title}</nav>
      <header className="rounded-[2rem] border border-teal-300/15 bg-gradient-to-br from-[#10283a] to-[#0b1b2b] p-7 shadow-2xl md:p-10">
        <p className="text-xs font-bold tracking-[.2em] text-teal-300">BIOAIFLOW · PHARMA INTELLIGENCE</p>
        <h1 className="mt-4 text-3xl font-black md:text-5xl">{t.title}</h1>
        <p className="mt-4 max-w-4xl text-sm leading-8 text-slate-300">{t.intro}</p>
      </header>
      <section className="rounded-3xl border border-white/10 bg-[#0d2030] p-6 md:p-8">
        <form onSubmit={buildDossier} className="grid gap-4 md:grid-cols-2">
          <label className="text-sm text-slate-300">{t.target}<input value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="ENSG00000141510" maxLength={32} className="mt-2 w-full rounded-xl border border-white/15 bg-[#071522] px-3 py-3 text-white" /></label>
          <label className="text-sm text-slate-300">{t.compound}<input value={compoundId} onChange={(e) => setCompoundId(e.target.value)} placeholder="CHEMBL25" maxLength={32} className="mt-2 w-full rounded-xl border border-white/15 bg-[#071522] px-3 py-3 text-white" /></label>
          <label className="text-sm text-slate-300">{t.trials}<input value={trialIds} onChange={(e) => setTrialIds(e.target.value)} placeholder="NCT00000001, NCT00000002" className="mt-2 w-full rounded-xl border border-white/15 bg-[#071522] px-3 py-3 text-white" /></label>
          <label className="text-sm text-slate-300">{t.question}<input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={300} placeholder={fa ? "مثلاً مقاومت دارویی در سرطان..." : "e.g. drug resistance in cancer"} className="mt-2 w-full rounded-xl border border-white/15 bg-[#071522] px-3 py-3 text-white" /></label>
          <div className="md:col-span-2"><button disabled={loading} className="rounded-xl bg-teal-300 px-6 py-3 font-black text-[#06202a] disabled:opacity-50">{loading ? (fa ? "در حال گردآوری..." : "Collecting...") : t.build}</button></div>
        </form>
        {!token && <p className="mt-4 text-sm text-amber-200">{fa ? "برای فراخوانی منابع و ساخت پرونده نیاز به ورود دارید." : "Sign-in is required to query sources and build a dossier."} <Link href="/login" className="underline">{fa ? "ورود" : "Sign in"}</Link></p>}
        {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
      </section>
      <section className="rounded-3xl border border-teal-300/15 bg-[#0d2030] p-6 md:p-8">
        <h2 className="text-xl font-black">{t.rankingTitle}</h2>
        <p className="mt-2 text-sm leading-7 text-slate-400">{t.rankingIntro}</p>
        <form onSubmit={runAssociationRanking} className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="text-sm text-slate-300">{t.diseaseIdentifier}<input value={rankingDiseaseId} onChange={(e) => setRankingDiseaseId(e.target.value)} maxLength={80} placeholder="EFO_0000311" className="mt-2 w-full rounded-xl border border-white/15 bg-[#071522] px-3 py-3 text-white" /></label>
          <label className="text-sm text-slate-300">{t.targetCandidates}<textarea value={rankingTargetIds} onChange={(e) => setRankingTargetIds(e.target.value)} rows={3} placeholder={"ENSG00000141510\nENSG00000139618"} className="mt-2 w-full rounded-xl border border-white/15 bg-[#071522] px-3 py-3 text-white" /></label>
          <div className="md:col-span-2"><button disabled={rankingLoading} className="rounded-xl border border-teal-300/40 px-5 py-3 text-sm font-bold text-teal-200 disabled:opacity-50">{rankingLoading ? (fa ? "در حال دریافت داده‌ها..." : "Retrieving source data...") : t.rankTargets}</button></div>
        </form>
        {rankingError && <p role="alert" className="mt-3 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{rankingError}</p>}
        {rankingResult && <div className="mt-5 space-y-3" aria-live="polite">
          <p className="text-xs text-slate-400">{t.rankedBy}: {rankingResult.methodology} · {rankingResult.retrieved_target_count}/{rankingResult.requested_target_count} {fa ? "هدف بازیابی شد" : "targets retrieved"}</p>
          {rankingResult.ranking.map((item, index) => <article key={item.target_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3">
            <div><strong className="text-sm text-teal-100">{index + 1}. {item.symbol}</strong><p className="mt-1 text-xs text-slate-400">{item.target_id} · {item.status}</p>{item.evidence_ref?.source_url && <a href={item.evidence_ref.source_url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-teal-300 underline">{fa ? "منبع و منشأ" : "Source provenance"}</a>}</div>
            <strong className="text-lg tabular-nums text-teal-200">{item.association_score === null ? t.notRanked : item.association_score.toFixed(3)}</strong>
          </article>)}
          <p className="text-xs leading-6 text-slate-500">{rankingResult.limitations.join(" ")}</p>
        </div>}
      </section>
      <PharmaRegulatoryLandscapePanel token={token} lang={lang} />
      {dossier && <section aria-live="polite" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-black">{fa ? "خلاصه پرونده" : "Dossier summary"}</h2><p className="mt-1 text-xs text-slate-400">{new Date(dossier.generated_at).toLocaleString(fa ? "fa-IR" : "en-US")}</p></div><div className="flex gap-2"><button onClick={exportJson} className="rounded-lg border border-teal-300/30 px-3 py-2 text-xs font-bold text-teal-200">JSON</button><button onClick={exportCsv} className="rounded-lg border border-teal-300/30 px-3 py-2 text-xs font-bold text-teal-200">CSV</button><button onClick={exportMarkdown} className="rounded-lg border border-teal-300/30 px-3 py-2 text-xs font-bold text-teal-200">Markdown</button></div></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[[t.nodes, dossier.coverage.node_count], [t.edges, dossier.coverage.edge_count], [fa ? "فعالیت‌ها" : "Assays", dossier.coverage.activity_records], [fa ? "مقالات" : "Publications", dossier.coverage.publication_records]].map(([label, value]) => <div key={String(label)} className="rounded-2xl border border-white/10 bg-[#0d2030] p-4"><p className="text-xs text-slate-400">{label}</p><p className="mt-2 text-3xl font-black tabular-nums text-teal-200">{value}</p></div>)}
        </div>
        <div className="rounded-3xl border border-white/10 bg-[#0d2030] p-6"><h3 className="text-lg font-bold">{t.sources}</h3><div className="mt-4 grid gap-3 sm:grid-cols-2">{dossier.sources.map((source) => <article key={source.provider} className="rounded-xl border border-white/10 p-3"><div className="flex items-center justify-between gap-2"><strong className="text-sm">{source.provider}</strong><span className={source.status === "available" ? "text-xs text-emerald-300" : "text-xs text-amber-300"}>{source.status}</span></div>{source.retrieved_at && <p className="mt-1 text-[11px] text-slate-400">{source.retrieved_at}</p>}{source.license && <p className="mt-1 text-[10px] leading-5 text-slate-500">{source.license}</p>}{source.source_url && <a href={source.source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-teal-300 underline">{fa ? "منبع" : "Source"}</a>}</article>)}</div></div>
        <div className="rounded-3xl border border-white/10 bg-[#0d2030] p-6"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg font-bold">{t.evidenceRecords}</h3><span className="text-xs text-slate-400">{dossier.evidence_record_count ?? dossier.evidence_records?.length ?? 0}</span></div>{dossier.evidence_records?.length ? <div className="mt-4 space-y-3">{dossier.evidence_records.map((item) => <article key={item.evidence_id} className="rounded-xl border border-white/10 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-teal-100">{item.provider}</strong><span className="text-[10px] text-slate-400">{item.study_model}</span></div><p className="mt-1 break-all text-xs text-slate-400">{item.source_record_id} · {item.publication_date || (fa ? "تاریخ انتشار نامشخص" : "Publication date unknown")}</p>{item.claim && <p className="mt-2 text-sm text-slate-200">{item.claim}</p>}<p className="mt-2 text-[11px] text-slate-400">{fa ? "جهت اثر" : "Effect direction"}: {item.direction_of_effect} · {fa ? "نتیجه کدگذاری‌شده" : "Coded finding"}: {item.finding_polarity} · {fa ? "نمونه" : "Sample"}: {item.sample_size ?? "—"}</p><p className="mt-1 text-[10px] text-slate-500">{t.retrievedAt}: {item.retrieved_at} · {item.license}</p><a href={item.source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-teal-300 underline">{fa ? "مشاهده منبع اصلی" : "Open primary source"}</a></article>)}</div> : <p className="mt-3 text-sm text-slate-400">{fa ? "در این بازیابی، رکوردی با منشأ کامل برای فهرست شواهد نرمال‌سازی‌شده در دسترس نیست." : "No fully provenance-qualified records were available for the normalized evidence list in this retrieval."}</p>}<p className="mt-3 text-[11px] leading-5 text-slate-500">{t.recordOnly}</p></div>
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-3xl border border-white/10 bg-[#0d2030] p-6">
            <h3 className="text-lg font-bold">{t.associations}</h3>
            {dossier.target_review.top_disease_associations?.length ? <div className="mt-4 space-y-2">{dossier.target_review.top_disease_associations.map((item) => <div key={item.disease_id} className="rounded-xl border border-white/10 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-teal-100">{item.disease_name}</strong><span className="text-sm tabular-nums text-teal-200">{item.association_score.toFixed(3)}</span></div><p className="mt-1 text-xs text-slate-400">{item.disease_id} · {t.associationScore}</p>{item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-teal-300 underline">{fa ? "مشاهده منبع" : "Open source"}</a>}</div>)}</div> : <p className="mt-3 text-sm text-slate-400">{fa ? "برای این هدف، رکورد ارتباط بیماری در این بازیابی موجود نیست." : "No disease-association records were available for this target retrieval."}</p>}
            <p className="mt-3 text-xs leading-6 text-slate-500">{fa ? "امتیازهای Open Targets، امتیاز ارتباط پایگاه داده‌اند و احتمال، علیت یا اثربخشی درمانی نیستند." : "Open Targets scores are database association scores, not probabilities, causality, or therapeutic efficacy."}</p>
          </article>
          <article className="rounded-3xl border border-white/10 bg-[#0d2030] p-6">
            <h3 className="text-lg font-bold">{t.metadataAssessment}</h3>
            {dossier.evidence_assessments?.clinical_trials?.length ? <div className="mt-3 space-y-2">{dossier.evidence_assessments.clinical_trials.map((item) => <div key={item.record_id} className="rounded-xl border border-white/10 p-3"><div className="flex items-center justify-between gap-2"><strong className="text-sm">{item.record_id}</strong><span className="text-sm tabular-nums text-teal-200">{item.assessment.score}%</span></div><p className="mt-1 text-xs text-slate-400">{item.review_flags.length} {fa ? "پرچم بازبینی" : "review flags"}</p>{item.study_characterization && <div className="mt-2 rounded-lg bg-white/[0.03] p-2 text-[11px] leading-5 text-slate-300"><p>{fa ? "طرح مطالعه" : "Study design"}: {item.study_characterization.design.classification} · {item.study_characterization.design.allocation || "—"} · {item.study_characterization.design.masking || "—"}</p><p>{fa ? "جمعیت" : "Population"}: {item.study_characterization.population.sex || "—"} · {item.study_characterization.population.minimum_age || "—"}–{item.study_characterization.population.maximum_age || "—"} · n={item.study_characterization.population.enrollment_count ?? "—"}</p><p>{fa ? "پیامدهای اولیه" : "Primary outcomes"}: {item.study_characterization.outcomes.primary_outcomes.map((outcome) => outcome.measure).filter(Boolean).join("; ") || "—"}</p><p>{fa ? "نتایج ثبت‌شده" : "Registry results"}: {item.study_characterization.outcomes.results_available ? item.study_characterization.outcomes.reported_outcome_measure_count : (fa ? "در دسترس نیست" : "Not available")}</p></div>}</div>)}</div> : <p className="mt-3 text-sm text-slate-400">{fa ? "ارزیابی فراداده کارآزمایی در این بازیابی موجود نیست." : "No clinical-trial metadata assessment is available in this retrieval."}</p>}
            {dossier.evidence_assessments?.chembl_activities?.items?.length ? <div className="mt-3 space-y-2">{dossier.evidence_assessments.chembl_activities.items.map((item, index) => <div key={item.activity_id ?? index} className="flex items-center justify-between rounded-xl border border-white/10 p-3 text-xs"><span>ChEMBL · {item.activity_id ?? "—"} · {item.review_flags.length} {fa ? "پرچم" : "flags"}</span><strong className="tabular-nums text-teal-200">{item.assessment.score}%</strong></div>)}</div> : null}
            <p className="mt-3 text-xs leading-6 text-slate-500">{dossier.evidence_assessments?.interpretation || t.metadataOnly}</p>
          </article>
        </div>
        <div className="rounded-3xl border border-white/10 bg-[#0d2030] p-6">
          <h3 className="text-lg font-bold">{t.contradictions}</h3>
          <p className="mt-2 text-sm text-slate-300">{fa ? "خوشه‌های متعارض شناسایی‌شده" : "Detected conflict clusters"}: {dossier.contradiction_assessment?.clusters.length ?? 0}</p>
          {dossier.contradiction_assessment?.clusters.length ? <div className="mt-3 space-y-2">{dossier.contradiction_assessment.clusters.map((item) => <div key={item.claim_key + item.context_key} className="rounded-xl border border-amber-300/20 p-3"><strong className="text-sm text-amber-200">{item.status}</strong><p className="mt-1 text-xs text-slate-400">{item.claim_key} · {item.context_key} · {item.record_count} {fa ? "رکورد" : "records"}</p><p className="mt-1 text-xs text-slate-400">{item.interpretation}</p></div>)}</div> : <p className="mt-2 text-sm text-slate-400">{fa ? "هیچ تعارض قابل ارزیابی با کدگذاری صریح ادعا و زمینه ثبت نشده است." : "No assessable conflict was recorded using explicit claim and context coding."}</p>}
          <p className="mt-2 text-xs text-slate-500">{t.unassessable}: {dossier.contradiction_assessment?.unassessable_records.length ?? 0}</p>
          <p className="mt-2 text-xs leading-6 text-slate-500">{fa ? "تشخیص تعارض خودکارِ متن مقاله نیست؛ کدگذاری ادعا و زمینه باید توسط پژوهشگر یا فرایند اعتبارسنجی‌شده انجام شود." : "This is not automated article-text contradiction mining; claim and context coding must be curated or produced by a validated process."}</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-[#0d2030] p-6"><h3 className="text-lg font-bold">{t.nodes} ({dossier.graph.nodes.length})</h3><div className="mt-4 grid gap-3 md:grid-cols-2">{dossier.graph.nodes.map((node) => <article key={node.id} className="rounded-xl border border-white/10 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-teal-100">{node.label}</strong><span className="text-[10px] uppercase tracking-wide text-slate-400">{node.type}</span></div><p className="mt-1 text-xs text-slate-400">{node.identifier} · {node.provider}</p>{node.source_url && <a href={node.source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-teal-300 underline">{fa ? "رکورد اصلی" : "Source record"}</a>}{node.type === "publication" && node.metadata && <p className="mt-2 text-[10px] leading-5 text-slate-400">{[node.metadata.doi ? "DOI: " + node.metadata.doi : "", node.metadata.journal_title, node.metadata.publication_year, Array.isArray(node.metadata.publication_types) ? node.metadata.publication_types.join(", ") : "", node.metadata.is_open_access ? (fa ? "دسترسی آزاد" : "Open access") : ""].filter(Boolean).join(" · ")}</p>}{node.type === "protein" && typeof node.metadata?.uniprot_url === "string" && <a href={node.metadata.uniprot_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-teal-300 underline">UniProt accession</a>}{node.type === "pubchem_candidate" && <p className="mt-2 text-[10px] leading-5 text-amber-200">{fa ? "نامزد حاصل از جست‌وجوی نام؛ تطبیق هویت با ChEMBL تأیید نشده و بازبینی لازم است." : "Name-search candidate only; identity match to ChEMBL is unconfirmed and requires review."}</p>}{node.provenance && <div className="mt-3 rounded-lg border border-white/5 bg-[#071522]/70 p-3 text-[10px] leading-5 text-slate-400"><p className="mb-1 font-bold text-slate-300">{t.provenance}</p>{node.provenance.source_record_id && <p>{t.recordId}: <span className="text-slate-300">{node.provenance.source_record_id}</span></p>}{node.provenance.retrieved_at && <p>{t.retrievedAt}: <span className="text-slate-300">{node.provenance.retrieved_at}</span></p>}<p>{t.license}: <span className="text-slate-300">{node.provenance.license && node.provenance.license !== "not_provided" ? node.provenance.license : t.notProvided}</span></p></div>}</article>)}</div></div>
        <div className="rounded-3xl border border-white/10 bg-[#0d2030] p-6"><h3 className="text-lg font-bold">{t.edges} ({dossier.graph.edges.length})</h3>{dossier.graph.edges.length ? <div className="mt-4 space-y-2">{dossier.graph.edges.map((edge, index) => <div key={index} className="rounded-xl border border-white/10 p-3 text-xs"><p className="font-bold text-teal-100">{edge.source} → {edge.target}</p><p className="mt-1 text-slate-400">{edge.relationship} · {edge.provider} · {edge.basis}</p></div>)}</div> : <p className="mt-3 text-sm text-slate-400">{fa ? "رابطه مستقیمی در رکوردهای دریافتی ثبت نشده است؛ این به معنای نبود رابطه زیستی نیست." : "No direct relationship was recorded in the retrieved records; this does not mean a biological relationship is absent."}</p>}</div>
        <PharmaHypothesisCandidates items={dossier.hypothesis_candidates || []} lang={lang} />
        <div className="rounded-3xl border border-amber-300/15 bg-amber-300/5 p-6"><h3 className="text-lg font-bold text-amber-100">{t.gaps}</h3>{dossier.research_gaps.length ? <ul className="mt-3 list-disc space-y-2 ps-5 text-sm text-slate-300">{dossier.research_gaps.map((gap) => <li key={gap.source}><strong>{gap.area}</strong> — {gap.status}. {gap.note}</li>)}</ul> : <p className="mt-3 text-sm text-slate-300">{fa ? "برای منابع درخواستی داده‌ای دریافت شد؛ پوشش کامل یا جامع بودن آن تضمین نمی‌شود." : "Records were returned for the requested sources; completeness is not guaranteed."}</p>}</div>
        <div className="grid gap-4 md:grid-cols-2">
          <article className="rounded-3xl border border-white/10 bg-[#0d2030] p-5"><h3 className="font-bold">{fa ? "اولویت پیگیری پژوهش" : "Research follow-up priority"}</h3>{dossier.follow_up_queue.length ? <ul className="mt-3 space-y-2 text-sm text-slate-300">{dossier.follow_up_queue.map((item) => <li key={item.source} className="rounded-xl bg-white/[0.04] p-3"><span className="font-bold text-amber-200">{item.priority}</span> · {item.area}<p className="mt-1 text-xs text-slate-400">{item.reason}</p></li>)}</ul> : <p className="mt-3 text-sm text-slate-400">{fa ? "در منابع درخواستی خلأ مشخصی ثبت نشده است." : "No requested-source gaps were recorded."}</p>}</article>
          <article className="rounded-3xl border border-white/10 bg-[#0d2030] p-5">
            <h3 className="font-bold">{fa ? "وضعیت بررسی و اولویت هدف" : "Target review & prioritization"}</h3>
            <p className="mt-2 text-sm text-teal-200">{dossier.target_review.status}</p>
            <p className="mt-2 text-xs leading-6 text-slate-400">{dossier.target_review.priority_note}</p>
            <p className="mt-2 text-xs text-slate-400">{fa ? "مسیرهای ثبت‌شده" : "Pathway records"}: {dossier.target_review.pathway_records} · {fa ? "پیوندهای مکانیسمی" : "Mechanism links"}: {dossier.target_review.drug_mechanism_links}</p>
            <p className="mt-2 text-xs text-slate-400">{t.missingDimensions}: {dossier.target_review.priority_assessment?.missing_dimensions.join(", ") || "—"}</p>
            {dossier.target_review.priority_assessment?.unscored_dimensions?.length ? <p className="mt-1 text-xs text-slate-400">{fa ? "دارای رکورد ولی فاقد امتیاز معتبر" : "Records available without validated scores"}: {dossier.target_review.priority_assessment.unscored_dimensions.join(", ")}</p> : null}
            {dossier.target_review.priority_assessment?.dimension_evidence && <div className="mt-4 space-y-2">
              <p className="text-xs font-bold text-slate-300">{t.dimensionEvidence}</p>
              {Object.entries(dossier.target_review.priority_assessment.dimension_evidence).map(([dimension, item]) => <div key={dimension} className="rounded-lg border border-white/5 bg-[#071522]/60 p-2">
                <p className="text-xs font-semibold text-slate-200">{dimension}</p>
                <p className="mt-1 text-[10px] text-slate-400">{item.status === "source_scored_by_provider" ? t.sourceScored : item.status === "source_records_available_score_unavailable" ? t.recordsOnly : (fa ? "هنوز ارزیابی نشده" : "Not assessed")}</p>
                {item.scored_evidence.map((entry, index) => <p key={index} className="mt-1 text-[10px] text-teal-200">{entry.value.toFixed(3)} · {entry.evidence_ref.scope?.disease_id || entry.evidence_ref.source_record_id} · <a href={entry.evidence_ref.source_url} target="_blank" rel="noreferrer" className="underline">{entry.evidence_ref.provider}</a></p>)}
                {item.unscored_evidence.map((entry, index) => <p key={index} className="mt-1 text-[10px] text-slate-500">{entry.source_record_id} · <a href={entry.source_url} target="_blank" rel="noreferrer" className="underline">{entry.provider}</a></p>)}
              </div>)}
            </div>}
            <p className="mt-3 text-xs leading-6 text-amber-200">{t.compositeWithheld}</p>
          </article>
        </div>
        <p className="rounded-2xl border border-sky-300/15 bg-sky-300/5 p-4 text-xs leading-7 text-sky-100"><strong>{t.boundary}:</strong> {dossier.interpretation_boundary}</p>
      </section>}
    </div>
  </main>;
}

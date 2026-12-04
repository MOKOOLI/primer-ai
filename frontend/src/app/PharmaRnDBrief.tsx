"use client";

import { useEffect, useState } from "react";

type Profile = {
  id: string;
  name: string;
  canonical_smiles: string | null;
  standard_inchi_key: string | null;
  molecule_url: string;
};
type Structure = {
  cid: number;
  canonical_smiles: string | null;
  inchikey: string | null;
  molecular_weight: number | null;
  xlogp: number | null;
  hbd: number | null;
  hba: number | null;
  compound_url: string;
} | null;

type Props = { profile: Profile; structure: Structure; smiles: string; lang?: string; call: (path: string, init?: RequestInit) => Promise<any>; orgId?: string; canWrite?: boolean };

const domains = [
  ["chemistry", "Medicinal chemistry & API identity", "شیمی دارویی و هویت ماده مؤثره"],
  ["formulation", "Formulation, solubility & stability", "فرمولاسیون، حلالیت و پایداری"],
  ["analytical", "Analytical methods & impurities", "روش‌های آنالیتیکال و ناخالصی‌ها"],
  ["pk", "Pharmacokinetics & DMPK", "فارماکوکینتیک و DMPK"],
  ["safety", "Toxicology & safety assessment", "سم‌شناسی و ارزیابی ایمنی"],
  ["clinical", "Clinical evidence & unmet need", "شواهد بالینی و نیاز درمانی"],
  ["regulatory", "Regulatory pathway & GxP quality", "مسیر رگولاتوری و کیفیت GxP"],
  ["ip", "IP landscape & freedom to operate", "مالکیت فکری و آزادی بهره‌برداری"],
  ["market", "Market, competitors & product value", "بازار، رقبا و ارزش محصول"],
] as const;

export default function PharmaRnDBrief({ profile, structure, smiles, call, orgId, canWrite }: Props) {
  const [fa] = useState(() => typeof document !== "undefined" && document.documentElement.lang.toLowerCase().startsWith("fa"));
  const [brief, setBrief] = useState({
    indication: "", route: "", dosageForm: "", population: "", comparator: "",
    stage: "discovery", differentiation: "", nextExperiment: "",
  });
  const [reviewed, setReviewed] = useState<string[]>([]);
  const [evidenceStatus, setEvidenceStatus] = useState<Record<string, string>>({});
  const [decisionNote, setDecisionNote] = useState("");
  const [safetyData, setSafetyData] = useState<any>(null);
  const [labelData, setLabelData] = useState<any>(null);
  const [trialData, setTrialData] = useState<any>(null);
  const [publicationData, setPublicationData] = useState<any>(null);
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [evidenceError, setEvidenceError] = useState("");
  const [dossierSaving, setDossierSaving] = useState(false);
  const [dossierMessage, setDossierMessage] = useState("");
  const [patentReview, setPatentReview] = useState({
    publicationNumber: "", title: "", assignee: "", jurisdiction: "",
    filingDate: "", priorityDate: "", legalStatus: "", family: "",
    claimScope: "", sourceUrl: "", reviewerNote: "",
  });

  const updatePatent = (key: keyof typeof patentReview, value: string) =>
    setPatentReview(current => ({ ...current, [key]: value }));

  const update = (key: keyof typeof brief, value: string) =>
    setBrief(current => ({ ...current, [key]: value }));

  useEffect(() => {
    let active = true;
    const term = profile.name.trim();
    if (term.length < 2) return;
    setEvidenceLoading(true);
    setEvidenceError("");
    Promise.allSettled([
      call("/pharma/safety/events?q=" + encodeURIComponent(term) + "&limit=10"),
      call("/pharma/regulatory/labels?q=" + encodeURIComponent(term) + "&limit=10"),
      call("/pharma/catalog/search?q=" + encodeURIComponent(term) + "&kind=trial"),
      call("/pharma/catalog/search?q=" + encodeURIComponent(term) + "&kind=publication"),
    ]).then(results => {
      if (!active) return;
      if (results[0].status === "fulfilled") setSafetyData(results[0].value);
      if (results[1].status === "fulfilled") setLabelData(results[1].value);
      if (results[2].status === "fulfilled") setTrialData(results[2].value);
      if (results[3].status === "fulfilled") setPublicationData(results[3].value);
      if (results.every(item => item.status === "rejected")) setEvidenceError(fa ? "دریافت شواهد FDA ناموفق بود؛ اتصال یا دسترسی را بررسی کنید." : "FDA evidence lookup failed. Check connectivity or access.");
    }).finally(() => { if (active) setEvidenceLoading(false); });
    return () => { active = false; };
  }, [profile.name, call, fa]);

  const providerError = (data: any, provider: string) =>
    Array.isArray(data?.source_errors) ? data.source_errors.find((item: any) => item.provider === provider)?.message : undefined;

  const buildBriefPayload = () => ({
    project: "BioAIFlow Pharmaceutical R&D",
    reference_compound: { chembl_id: profile.id, name: profile.name },
    candidate_identity: {
      pubchem_cid: structure?.cid ?? null,
      canonical_smiles: structure?.canonical_smiles || smiles || profile.canonical_smiles,
      inchikey: structure?.inchikey || profile.standard_inchi_key,
    },
    target_product_profile: brief,
    cross_functional_review_domains_marked: reviewed,
    evidence_gap_review: { statuses: evidenceStatus, decision_note: decisionNote, domains_not_reviewed: domains.filter(([id]) => !reviewed.includes(id)).map(([id]) => id), interpretation: "Workflow completeness aid only; not a scientific risk score or go/no-go recommendation." },
    available_descriptors: {
      molecular_weight: structure?.molecular_weight ?? null,
      xlogp: structure?.xlogp ?? null,
      hbd: structure?.hbd ?? null,
      hba: structure?.hba ?? null,
    },
    source_urls: [profile.molecule_url, structure?.compound_url].filter(Boolean),
    retrieved_evidence: { fda_faers: safetyData, fda_labels: labelData, clinical_trials: trialData, publications: publicationData },
    patent_review: {
      record: patentReview,
      provenance: "Manually entered by the reviewer; not retrieved or legally verified by BioAIFlow.",
      interpretation: "Preliminary research capture only. Not a freedom-to-operate opinion or legal status determination.",
    },
    exported_at: new Date().toISOString(),
    status: "Draft for multidisciplinary review; not a validated clinical, regulatory or development-readiness assessment.",
  });

  const exportBrief = () => {
    const payload = buildBriefPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `BioAIFlow-RD-brief-${profile.id || "candidate"}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const saveToDossier = async () => {
    if (!orgId || !canWrite || dossierSaving) return;
    setDossierSaving(true);
    setDossierMessage("");
    try {
      const payload = buildBriefPayload();
      const title = `R&D brief · ${profile.name}`.slice(0, 200);
      const response = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/dossiers`, {
        method: "POST",
        body: JSON.stringify({
          title,
          sections: [{
            kind: "note",
            title: "Pharmaceutical R&D decision brief",
            text: "Structured candidate profile, evidence review and patent research notes. Review the structured data before making development decisions.",
            data: payload,
          }],
          note: "Initial R&D brief captured from Molecular Design Studio",
        }),
      });
      setDossierMessage(fa
        ? `پرونده سازمانی ذخیره شد؛ نسخه ${response.version || 1} · آماده بازبینی تیمی`
        : `Saved to organization dossier · version ${response.version || 1} · ready for team review`);
    } catch (error: any) {
      setDossierMessage(error?.message || (fa ? "ذخیره پرونده ناموفق بود." : "Could not save the dossier."));
    } finally {
      setDossierSaving(false);
    }
  };

  const field = "mt-1 w-full rounded-lg border border-slate-600 bg-[#0b1728] p-2 text-sm text-white";
  const label = "block text-xs text-slate-300";

  return (
    <section dir={fa ? "rtl" : "ltr"} className="space-y-4 rounded-xl border border-cyan-500/30 bg-[#12243a] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Pharmaceutical R&D · Decision workspace</p>
          <h4 className="mt-1 text-lg font-bold text-white">{fa ? "پرونده توسعه دارویی و تعریف محصول هدف" : "Drug development brief & Target Product Profile"}</h4>
          <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-300">{fa
            ? "از دید شرکت دارویی، مولکول باید در قالب یک محصول درمانی تعریف شود: بیمار هدف، اندیکاسیون، مسیر تجویز، شکل دارویی، مزیت رقابتی و شواهد موردنیاز. این پیش‌نویس فعلاً فقط در نشست مرورگر نگهداری می‌شود."
            : "For a pharma team, a molecule must be framed as a therapeutic product: target patient, indication, route, dosage form, differentiation and evidence needs. This draft currently remains in the browser session."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportBrief} className="rounded-lg bg-cyan-300 px-3 py-2 text-xs font-bold text-slate-950">
            {fa ? "خروجی پرونده R&D (JSON)" : "Export R&D brief (JSON)"}
          </button>
          {orgId && canWrite && <button type="button" onClick={() => void saveToDossier()} disabled={dossierSaving} className="rounded-lg border border-emerald-300 px-3 py-2 text-xs font-bold text-emerald-200 disabled:opacity-50">
            {dossierSaving ? (fa ? "در حال ذخیره…" : "Saving…") : (fa ? "ذخیره در پرونده سازمانی" : "Save to team dossier")}
          </button>}
        </div>
      </div>

      {dossierMessage && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-2 text-xs text-emerald-200">{dossierMessage}</p>}
      {!orgId && <p className="text-[11px] text-slate-400">{fa ? "برای ذخیره نسخه تیمی، ابتدا یک سازمان در فضای پژوهش انتخاب کنید." : "Select an organization in the research workspace to save a team dossier."}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className={label}>{fa ? "اندیکاسیون / کاربرد درمانی هدف" : "Target indication"}
          <input value={brief.indication} onChange={e => update("indication", e.target.value)} placeholder={fa ? "کاربرد درمانی موردنظر" : "Intended therapeutic use"} className={field} />
        </label>
        <label className={label}>{fa ? "مسیر تجویز" : "Intended route"}
          <select value={brief.route} onChange={e => update("route", e.target.value)} className={field}>
            <option value="">{fa ? "انتخاب نشده" : "Not selected"}</option>
            {["Oral", "Intravenous", "Subcutaneous", "Intramuscular", "Topical", "Inhaled", "Ophthalmic", "Other"].map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label className={label}>{fa ? "شکل دارویی هدف" : "Target dosage form"}
          <select value={brief.dosageForm} onChange={e => update("dosageForm", e.target.value)} className={field}>
            <option value="">{fa ? "انتخاب نشده" : "Not selected"}</option>
            {["Immediate-release tablet", "Capsule", "Oral solution/suspension", "Extended-release", "Sterile solution", "Lyophilized powder", "Cream/gel", "Inhalation product", "Other"].map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label className={label}>{fa ? "جمعیت هدف" : "Target population"}
          <input value={brief.population} onChange={e => update("population", e.target.value)} placeholder={fa ? "سن، شرایط و زیرگروه بیمار" : "Age, condition, patient subgroup"} className={field} />
        </label>
        <label className={label}>{fa ? "درمان مقایسه‌ای / استاندارد مراقبت" : "Comparator / standard of care"}
          <input value={brief.comparator} onChange={e => update("comparator", e.target.value)} placeholder={fa ? "درمان استاندارد فعلی" : "Current standard of care"} className={field} />
        </label>
        <label className={label}>{fa ? "مرحله توسعه" : "Development stage"}
          <select value={brief.stage} onChange={e => update("stage", e.target.value)} className={field}>
            <option value="discovery">Discovery</option><option value="lead-optimization">Lead optimization</option>
            <option value="preclinical">Preclinical</option><option value="phase-1">Clinical Phase I</option>
            <option value="phase-2">Clinical Phase II</option><option value="phase-3">Clinical Phase III</option>
            <option value="registration">Registration</option><option value="lifecycle">Lifecycle management</option>
          </select>
        </label>
      </div>

      <label className={label}>{fa ? "مزیت درمانی / اولویت محصول" : "Intended differentiation / product value"}
        <textarea rows={2} value={brief.differentiation} onChange={e => update("differentiation", e.target.value)}
          placeholder={fa ? "مثلاً بهبود تحمل‌پذیری، سهولت مصرف، پایداری یا نیاز درمانی برآورده‌نشده" : "e.g. tolerability, convenience, stability or unmet need"} className={field} />
      </label>
      <label className={label}>{fa ? "آزمایش یا اقدام بعدی پیشنهادی" : "Proposed next experiment / action"}
        <textarea rows={2} value={brief.nextExperiment} onChange={e => update("nextExperiment", e.target.value)}
          placeholder={fa ? "فرضیه، روش، خروجی مورد انتظار و معیار تصمیم را مشخص کنید" : "State hypothesis, method, expected output and decision criterion"} className={field} />
      </label>

      <div className="rounded-xl border border-slate-600 bg-[#0c1a2c] p-3">
        <h5 className="text-sm font-semibold text-cyan-200">{fa ? "چک‌لیست بازبینی بین‌رشته‌ای شرکت دارویی" : "Pharmaceutical cross-functional review checklist"}</h5>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {domains.map(([id, en, faLabel]) => (
            <label key={id} className="flex items-start gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={reviewed.includes(id)}
                onChange={() => setReviewed(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id])}
                className="mt-0.5 accent-cyan-400" />
              <span>{fa ? faLabel : en}</span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-slate-400">{fa
          ? `${reviewed.length} از ۹ حوزه علامت‌گذاری شده‌اند؛ این کار به معنی تأیید علمی یا تکمیل مستندات نیست.`
          : `${reviewed.length} of 9 domains marked; this does not certify scientific review or document completion.`}</p>
      </div>
      <div className="rounded-xl border border-cyan-500/25 bg-[#0c1a2c] p-3 space-y-3">
        <h5 className="text-sm font-semibold text-cyan-200">{fa ? "تحلیل شکاف شواهد و آمادگی پرونده" : "Evidence gap & dossier completeness review"}</h5>
        <p className="text-[11px] text-slate-400">{fa ? "این بخش شکاف‌های اطلاعاتی پرونده را نشان می‌دهد؛ امتیاز اثربخشی یا ایمنی تولید نمی‌کند." : "This section exposes missing dossier information; it does not generate efficacy or safety scores."}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {domains.map(([id, en, faLabel]) => <label key={id} className="text-xs text-slate-300">{fa ? faLabel : en}
            <select value={evidenceStatus[id] || "not-assessed"} onChange={event => setEvidenceStatus(current => ({...current, [id]: event.target.value}))} className={field}>
              <option value="not-assessed">{fa ? "ارزیابی نشده" : "Not assessed"}</option>
              <option value="evidence-available">{fa ? "شواهد شناسایی شده؛ ارزیابی نشده" : "Evidence identified; appraisal pending"}</option>
              <option value="gap">{fa ? "شکاف شواهد شناسایی شده" : "Evidence gap identified"}</option>
              <option value="not-applicable">{fa ? "غیرقابل اعمال؛ نیازمند توجیه" : "Not applicable; rationale required"}</option>
            </select>
          </label>)}
        </div>
        <label className="block text-xs text-slate-300">{fa ? "یادداشت جلسه تصمیم‌گیری و دلیل اقدام بعدی" : "Decision meeting note and rationale"}
          <textarea rows={3} value={decisionNote} onChange={event => setDecisionNote(event.target.value)} placeholder={fa ? "شواهد بررسی‌شده، عدم قطعیت‌ها، مسئول اقدام و موعد پیگیری را ثبت کنید." : "Record evidence reviewed, uncertainties, action owner and follow-up date."} className={field} />
        </label>
      </div>
      <div className="rounded-xl border border-cyan-500/25 bg-[#0c1a2c] p-3 space-y-3">
        <h5 className="text-sm font-semibold text-cyan-200">{fa ? "پایش شواهد رگولاتوری و ایمنی FDA" : "FDA regulatory & post-marketing safety evidence"}</h5>
        <p className="text-[11px] text-slate-400">{evidenceLoading ? (fa ? "در حال دریافت…" : "Loading…") : (fa ? "منابع بررسی‌شده در زمان بازیابی" : "Sources queried at retrieval time")}</p>
        {evidenceError && <p role="alert" className="text-xs text-amber-200">{evidenceError}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-700 p-3">
            <p className="text-xs font-semibold text-slate-200">FDA FAERS</p>
            <p className="mt-1 text-2xl font-bold text-white">{safetyData?.total_reports ?? "—"}</p>
            <p className="text-[11px] text-slate-400">{fa ? "تعداد گزارش‌های خوداظهاری؛ نه نرخ بروز یا رابطه علّی." : "Spontaneous report count; not incidence or causality."}</p>
            {safetyData?.source_url && <a className="mt-2 inline-block text-xs text-cyan-200 underline" href={safetyData.source_url} target="_blank" rel="noreferrer">FDA FAERS ↗</a>}
            {Array.isArray(safetyData?.items) && safetyData.items.slice(0,3).map((item:any) => <p key={item.safety_report_id} className="mt-2 text-[11px] text-slate-300">{item.received_date || "—"} · {item.serious ? (fa ? "جدی" : "Serious") : (fa ? "جدی گزارش نشده" : "Not marked serious")} · {(item.reactions || []).slice(0,2).join(", ")}</p>)}
          </div>
          <div className="rounded-lg border border-slate-700 p-3">
            <p className="text-xs font-semibold text-slate-200">{fa ? "برچسب‌های رسمی دارویی FDA" : "FDA official drug labels"}</p>
            <p className="mt-1 text-2xl font-bold text-white">{labelData?.total ?? labelData?.items?.length ?? "—"}</p>
            <p className="text-[11px] text-slate-400">{fa ? "تطبیق بر اساس نام است؛ هویت ماده و فرآورده باید تأیید شود." : "Name-based matching; verify active ingredient and product identity."}</p>
            {Array.isArray(labelData?.items) && labelData.items.slice(0,3).map((item:any) => <a key={item.set_id || item.source_url} className="mt-2 block text-[11px] text-cyan-200 underline" href={item.source_url} target="_blank" rel="noreferrer">{(item.brand_names || item.generic_names || ["FDA label"]).join(", ")} · {item.effective_time || "—"} ↗</a>)}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-700 p-3">
            <p className="text-xs font-semibold text-slate-200">ClinicalTrials.gov · {trialData?.items?.length ?? "—"}</p>
            {Array.isArray(trialData?.items) && trialData.items.length ? trialData.items.slice(0,5).map((item:any) => <a key={item.id} href={item.url} target="_blank" rel="noreferrer" className="mt-2 block rounded-md bg-slate-800/70 p-2 text-xs text-cyan-100">
              <span className="font-semibold">{item.title}</span><span className="mt-1 block text-[11px] text-slate-400">{item.id} · {item.summary || item.provider}</span>
            </a>) : <p className={`mt-2 text-[11px] ${providerError(trialData, "ClinicalTrials.gov") ? "text-amber-200" : "text-slate-400"}`}>{providerError(trialData, "ClinicalTrials.gov") ? (fa ? "منبع ClinicalTrials.gov موقتاً در دسترس نیست." : "ClinicalTrials.gov is temporarily unavailable.") : trialData ? (fa ? "در این جست‌وجو رکوردی پیدا نشد." : "No matching trial records found.") : (fa ? "هنوز داده‌ای دریافت نشده است." : "No data received yet.")}</p>}
            {trialData?.retrieved_at && <p className="mt-2 text-[10px] text-slate-500">{trialData.retrieved_at}</p>}
          </div>
          <div className="rounded-lg border border-slate-700 p-3">
            <p className="text-xs font-semibold text-slate-200">Europe PMC · {publicationData?.items?.length ?? "—"}</p>
            {Array.isArray(publicationData?.items) && publicationData.items.length ? publicationData.items.slice(0,5).map((item:any) => <a key={item.id} href={item.url} target="_blank" rel="noreferrer" className="mt-2 block rounded-md bg-slate-800/70 p-2 text-xs text-cyan-100">
              <span className="font-semibold">{item.title}</span><span className="mt-1 block text-[11px] text-slate-400">{item.summary || item.provider}</span>
            </a>) : <p className={`mt-2 text-[11px] ${providerError(publicationData, "Europe PMC") ? "text-amber-200" : "text-slate-400"}`}>{providerError(publicationData, "Europe PMC") ? (fa ? "منبع Europe PMC موقتاً در دسترس نیست." : "Europe PMC is temporarily unavailable.") : publicationData ? (fa ? "در این جست‌وجو رکوردی پیدا نشد." : "No matching publication records found.") : (fa ? "هنوز داده‌ای دریافت نشده است." : "No data received yet.")}</p>}
            {publicationData?.retrieved_at && <p className="mt-2 text-[10px] text-slate-500">{publicationData.retrieved_at}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <a className="text-cyan-200 underline" href={"https://clinicaltrials.gov/search?term=" + encodeURIComponent(profile.name)} target="_blank" rel="noreferrer">ClinicalTrials.gov search ↗</a>
          <a className="text-cyan-200 underline" href={"https://europepmc.org/search?query=" + encodeURIComponent(profile.name)} target="_blank" rel="noreferrer">Europe PMC literature search ↗</a>
          <a className="text-cyan-200 underline" href={"https://patents.google.com/?q=" + encodeURIComponent(profile.name)} target="_blank" rel="noreferrer">Google Patents search ↗</a>
        </div>
        <p className="text-[11px] leading-5 text-amber-200">{fa ? "گزارش‌های FAERS خوداظهاری‌اند و ممکن است تکراری، ناقص یا دارای سوگیری باشند؛ رابطه علّی، شیوع یا مقایسه ریسک را ثابت نمی‌کنند. جست‌وجوی نامی نیز تطبیق قطعی مولکول نیست." : "FAERS reports are spontaneous and may be duplicated, incomplete or biased; they do not establish causality, incidence or comparative risk. Name-based matches are not definitive compound identity."}</p>
      </div>
      <div className="rounded-xl border border-amber-500/25 bg-[#0c1a2c] p-3 space-y-3">
        <div>
          <h5 className="text-sm font-semibold text-cyan-200">{fa ? "هوشمندی پتنت و ثبت شواهد مالکیت فکری" : "Patent intelligence & IP evidence capture"}</h5>
          <p className="mt-1 text-[11px] leading-5 text-slate-400">{fa
            ? "جست‌وجو در پایگاه‌های پتنت و ثبت دستی رکوردی که پژوهشگر بررسی کرده است. در این نسخه، داده پتنت خودکار واکشی یا از نظر حقوقی اعتبارسنجی نمی‌شود."
            : "Search patent databases and capture a record inspected by a reviewer. This version does not automatically retrieve or legally validate patent data."}</p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <a className="text-cyan-200 underline" href={"https://patents.google.com/?q=" + encodeURIComponent(profile.name)} target="_blank" rel="noreferrer">Google Patents ↗</a>
          <a className="text-cyan-200 underline" href={"https://worldwide.espacenet.com/patent/search?q=" + encodeURIComponent(profile.name)} target="_blank" rel="noreferrer">EPO Espacenet ↗</a>
          <a className="text-cyan-200 underline" href="https://patentscope.wipo.int/" target="_blank" rel="noreferrer">WIPO PATENTSCOPE ↗</a>
          <a className="text-cyan-200 underline" href="https://patentcenter.uspto.gov/" target="_blank" rel="noreferrer">USPTO Patent Center ↗</a>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className={label}>{fa ? "شماره انتشار / درخواست" : "Publication / application number"}
            <input value={patentReview.publicationNumber} onChange={e => updatePatent("publicationNumber", e.target.value)} placeholder="e.g. WO2024…" className={field} />
          </label>
          <label className={label}>{fa ? "عنوان پتنت" : "Patent title"}
            <input value={patentReview.title} onChange={e => updatePatent("title", e.target.value)} className={field} />
          </label>
          <label className={label}>{fa ? "مالک / متقاضی" : "Assignee / applicant"}
            <input value={patentReview.assignee} onChange={e => updatePatent("assignee", e.target.value)} className={field} />
          </label>
          <label className={label}>{fa ? "حوزه قضایی" : "Jurisdiction"}
            <input value={patentReview.jurisdiction} onChange={e => updatePatent("jurisdiction", e.target.value)} placeholder="WO / US / EP / …" className={field} />
          </label>
          <label className={label}>{fa ? "تاریخ ثبت" : "Filing date"}
            <input value={patentReview.filingDate} onChange={e => updatePatent("filingDate", e.target.value)} placeholder="YYYY-MM-DD" className={field} />
          </label>
          <label className={label}>{fa ? "تاریخ اولویت" : "Priority date"}
            <input value={patentReview.priorityDate} onChange={e => updatePatent("priorityDate", e.target.value)} placeholder="YYYY-MM-DD" className={field} />
          </label>
          <label className={label}>{fa ? "وضعیت حقوقی طبق منبع" : "Legal status as shown by source"}
            <input value={patentReview.legalStatus} onChange={e => updatePatent("legalStatus", e.target.value)} className={field} />
          </label>
          <label className={label}>{fa ? "خانواده پتنت" : "Patent family"}
            <input value={patentReview.family} onChange={e => updatePatent("family", e.target.value)} className={field} />
          </label>
          <label className={label}>{fa ? "لینک رکورد اصلی" : "Primary record URL"}
            <input value={patentReview.sourceUrl} onChange={e => updatePatent("sourceUrl", e.target.value)} placeholder="https://…" className={field} />
          </label>
        </div>
        <label className={label}>{fa ? "دامنه ادعاها و ارتباط با ترکیب، کاربرد یا فرمولاسیون" : "Claim scope and relevance to compound, use or formulation"}
          <textarea rows={2} value={patentReview.claimScope} onChange={e => updatePatent("claimScope", e.target.value)} className={field} />
        </label>
        <label className={label}>{fa ? "یادداشت بازبین و پرسش‌های حقوقی" : "Reviewer notes and questions for counsel"}
          <textarea rows={2} value={patentReview.reviewerNote} onChange={e => updatePatent("reviewerNote", e.target.value)} className={field} />
        </label>
        <p className="text-[11px] leading-5 text-amber-200">{fa
          ? "ثبت یا انتشار سند به‌تنهایی وضعیت حقوقی جاری، پوشش ادعاها یا آزادی بهره‌برداری را ثابت نمی‌کند. خانواده، کشور، تمدیدها، اعتراض‌ها و ادعاهای معتبر باید در مرجع رسمی هر حوزه بررسی شوند."
          : "Publication or grant alone does not establish current legal status, claim coverage or freedom to operate. Verify family, jurisdiction, renewals, oppositions and live claims in the relevant official register."}</p>
      </div>
      <p className="text-[11px] leading-5 text-amber-200">{fa
        ? "مرز علمی: این ابزار برای تعریف محصول و مدیریت تصمیم است. از روی ساختار مولکولی به‌تنهایی نمی‌توان دوز انسانی، اثربخشی، ایمنی، آمادگی توسعه یا مجوزپذیری را نتیجه گرفت. تصمیم‌ها به داده‌های معتبر و بازبینی مسئولان تخصصی نیاز دارند."
        : "Scientific boundary: this tool structures product requirements and decisions. Human dose, efficacy, safety, development readiness or approval likelihood cannot be inferred from molecular structure alone. Decisions require valid evidence and qualified review."}</p>
    </section>
  );
}

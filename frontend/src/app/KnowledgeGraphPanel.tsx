"use client";

import { useEffect, useState } from "react";
import type { PharmaDrug, PharmaTarget } from "./types/pharma";
import { addToQueue } from "./dossierBridge";

type Props = {
  call: (path: string, init?: RequestInit) => Promise<any>;
  drug: PharmaDrug;
  lang?: string;
  orgId?: string;
  canWrite?: boolean;
};
type TargetGraph = {
  target: PharmaTarget;
  proteins: { id: string; source: string }[];
  pathways: { id: string; name: string; url?: string }[];
  retrievedAt: string;
  errors: string[];
};
type DossierOption = { id: string; title: string; latest_version: number };

const panel = "rounded-xl border border-slate-200 bg-white p-4";
const node = "rounded-xl border px-3 py-3 shadow-sm";

export default function KnowledgeGraphPanel({ call, drug, lang = "en", orgId, canWrite = false }: Props) {
  const fa = lang === "fa";
  const L = (en: string, f: string) => fa ? f : en;
  const [items, setItems] = useState<TargetGraph[]>([]);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [queueMessage, setQueueMessage] = useState("");
  const [dossiers, setDossiers] = useState<DossierOption[]>([]);
  const [selectedDossierId, setSelectedDossierId] = useState("");
  const [dossiersLoading, setDossiersLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState(false);
  const [savedDossierId, setSavedDossierId] = useState("");

  const loadDossiers = async () => {
    if (!orgId || !canWrite) return;
    setDossiersLoading(true);
    try {
      const result = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/dossiers`);
      setDossiers(Array.isArray(result.items) ? result.items : []);
    } catch (e: any) {
      setSaveError(true);
      setSaveMessage(L("Could not load the organization’s dossiers. You can still create a new dossier.", "دریافت پرونده‌های سازمان ممکن نشد؛ همچنان می‌توانید پرونده جدید بسازید."));
    } finally {
      setDossiersLoading(false);
    }
  };

  useEffect(() => {
    setDossiers([]);
    setSelectedDossierId("");
    setSavedDossierId("");
    setSaveMessage("");
    if (orgId && canWrite) void loadDossiers();
    // The organization is the scope for every dossier operation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, canWrite]);

  const build = async () => {
    setBusy(true); setError(""); setQueueMessage(""); setSaveMessage("");
    try {
      const targets = (drug.targets || []).slice(0, 6);
      const graph = await Promise.all(targets.map(async (target) => {
        const [proteinResult, pathwayResult] = await Promise.allSettled([
          call(`/pharma/targets/${encodeURIComponent(target.ensembl_id)}/proteins`),
          call(`/pharma/targets/${encodeURIComponent(target.ensembl_id)}/pathways`),
        ]);
        const errors: string[] = [];
        const proteins = proteinResult.status === "fulfilled" && Array.isArray(proteinResult.value.proteins) ? proteinResult.value.proteins : [];
        const pathways = pathwayResult.status === "fulfilled" && Array.isArray(pathwayResult.value.target?.pathways) ? pathwayResult.value.target.pathways : [];
        if (proteinResult.status === "rejected") errors.push("Protein identifiers unavailable");
        if (pathwayResult.status === "rejected") errors.push("Pathway data unavailable");
        const timestamps = [
          proteinResult.status === "fulfilled" ? proteinResult.value.retrieved_at : "",
          pathwayResult.status === "fulfilled" ? pathwayResult.value.retrieved_at : "",
        ].filter(Boolean).sort();
        return { target, proteins, pathways, retrievedAt: timestamps[timestamps.length - 1] || "", errors };
      }));
      setItems(graph); setLoaded(true);
      if (!graph.length) setError(L("No curated drug targets are available for this record.", "برای این رکورد هدف مولکولی ثبت‌شده‌ای در دسترس نیست."));
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally { setBusy(false); }
  };

  const graphSection = () => ({
    kind: "note",
    title: "Molecular knowledge graph — " + drug.name,
    text: "Source-linked drug–target, target–protein and target–pathway relationships. Edges represent source-reported records, not causal or clinical evidence.",
    added_at: new Date().toISOString(),
    data: {
      schema: "bioaiflow.knowledge-graph.v1",
      drug: { id: drug.id, name: drug.name, url: drug.url },
      targets: items.map((item) => ({
        ensembl_id: item.target.ensembl_id,
        symbol: item.target.symbol,
        target_url: item.target.url,
        proteins: item.proteins.slice(0, 100),
        pathways: item.pathways.slice(0, 60),
        omitted_proteins: Math.max(0, item.proteins.length - 100),
        omitted_pathways: Math.max(0, item.pathways.length - 60),
        retrieved_at: item.retrievedAt || null,
        source_errors: item.errors,
      })),
      retrieved_at: new Date().toISOString(),
      evidence_note: "Source-linked associations only; no causal, efficacy or experimental-validation claim.",
    },
  });

  const saveDirectly = async () => {
    if (!orgId || !canWrite || !items.length || saving) return;
    setSaving(true); setSaveMessage(""); setSaveError(false);
    try {
      const base = `/pharma/organizations/${encodeURIComponent(orgId)}/dossiers`;
      const section = graphSection();
      let dossierId = selectedDossierId;
      let version = 1;
      if (dossierId) {
        const current = await call(`${base}/${encodeURIComponent(dossierId)}`);
        if (!current.latest || current.latest.integrity_ok !== true) throw new Error("The selected dossier has no verified latest version. Open it in Dossiers and check its integrity before appending.");
        const previous = current.latest.content?.sections || [];
        const result = await call(`${base}/${encodeURIComponent(dossierId)}/versions`, {
          method: "POST",
          body: JSON.stringify({ sections: [...previous, section], note: `Added molecular knowledge graph for ${drug.name}` }),
        });
        version = result.version;
      } else {
        const result = await call(base, {
          method: "POST",
          body: JSON.stringify({ title: `Molecular knowledge graph — ${drug.name}`, sections: [section], note: "Created directly from the molecular knowledge graph." }),
        });
        dossierId = result.id;
        version = result.version || 1;
      }
      setSavedDossierId(dossierId);
      setSelectedDossierId(dossierId);
      await loadDossiers();
      setSaveError(false);
      setSaveMessage(L(`Saved to the versioned dossier (version ${version}).`, `در پرونده نسخه‌بندی‌شده ذخیره شد (نسخه ${version}).`));
    } catch (e: any) {
      setSaveError(true);
      setSaveMessage(`${L("Save failed", "ذخیره ناموفق بود")}: ${String(e?.message || e)}`);
    } finally {
      setSaving(false);
    }
  };

  const queueGraph = () => {
    const section = graphSection();
    const result = addToQueue({ kind: section.kind, title: section.title, text: section.text, data: section.data });
    setQueueMessage(result.ok
      ? L("Added to this browser’s local queue. It is not on the server until you save it in Dossiers.", "به صف محلی همین مرورگر اضافه شد؛ تا زمان ذخیره در پرونده‌ها، روی سرور نیست.")
      : result.reason === "queue-full"
        ? L("The local queue is full. Save directly to a dossier or remove older items.", "صف محلی پر است؛ مستقیم در پرونده ذخیره کنید یا موارد قدیمی را حذف کنید.")
        : L("Could not add this graph to local storage.", "افزودن گراف به حافظه محلی ممکن نشد."));
  };

  const graphRows = items.map((item, index) => ({
    item,
    y: 86 + index * 118,
    protein: item.proteins[0],
    pathway: item.pathways[0],
  }));
  const graphHeight = Math.max(260, 150 + graphRows.length * 118);
  const graphCenterY = graphHeight / 2;

  return (
    <section className="relative overflow-hidden rounded-[28px] border border-slate-800 bg-[#071426] p-4 text-slate-100 shadow-[0_24px_80px_rgba(2,12,27,0.35)] sm:p-6" aria-labelledby="knowledge-graph-title">
      <div className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: "radial-gradient(circle at 15% 10%, rgba(16,185,129,.22), transparent 32%), radial-gradient(circle at 88% 18%, rgba(34,211,238,.16), transparent 28%), linear-gradient(rgba(148,163,184,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.045) 1px, transparent 1px)", backgroundSize: "auto,auto,28px 28px,28px 28px" }} />
      <div className="relative space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[.2em] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_12px_#6ee7b7]" />
              Evidence-linked molecular intelligence
            </div>
            <h3 id="knowledge-graph-title" className="text-xl font-bold tracking-tight text-white sm:text-2xl">{L("Molecular Knowledge Graph", "گراف دانش مولکولی")}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">{L("Explore source-reported relationships from a drug to curated targets, protein identifiers and biological pathways.", "ارتباطات گزارش‌شده در منابع را از دارو تا اهداف مولکولی، شناسه‌های پروتئینی و مسیرهای زیستی بررسی کنید.")}</p>
          </div>
          <button type="button" onClick={build} disabled={busy || !(drug.targets || []).length} className="rounded-xl border border-emerald-300/30 bg-emerald-400 px-4 py-2.5 text-sm font-bold text-[#06251f] shadow-[0_0_28px_rgba(16,185,129,.18)] transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40">
            {busy ? L("Building graph…", "در حال ساخت گراف…") : loaded ? L("↻ Refresh graph", "↻ به‌روزرسانی گراف") : L("＋ Build knowledge graph", "＋ ساخت گراف دانش")}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-cyan-300/15 bg-cyan-300/[.06] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-cyan-200/70">{L("Drug entity", "موجودیت دارویی")}</p>
            <p className="mt-1 truncate text-base font-bold text-white">{drug.name}</p>
            <p className="mt-1 text-[11px] text-slate-400">{drug.id}</p>
          </div>
          <div className="rounded-2xl border border-emerald-300/15 bg-emerald-300/[.06] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-emerald-200/70">{L("Curated targets", "اهداف ثبت‌شده")}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-white">{loaded ? items.length : "—"}</p>
            <p className="mt-1 text-[11px] text-slate-400">{L("Retrieved target records", "رکوردهای هدف بازیابی‌شده")}</p>
          </div>
          <div className="rounded-2xl border border-violet-300/15 bg-violet-300/[.06] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-violet-200/70">{L("Mapped associations", "ارتباطات نگاشت‌شده")}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-white">{loaded ? items.reduce((n, x) => n + x.proteins.length + x.pathways.length, 0) : "—"}</p>
            <p className="mt-1 text-[11px] text-slate-400">{L("Protein + pathway records", "رکوردهای پروتئین و مسیر")}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0a1b30]/90 p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-white">{L("Interactive evidence topology", "نمای شبکه‌ای شواهد")}</p>
              <p className="mt-1 text-[11px] text-slate-400">{L("Nodes and edges are generated only from retrieved source records.", "گره‌ها و یال‌ها فقط از رکوردهای بازیابی‌شده منابع ساخته می‌شوند.")}</p>
            </div>
            <div className="flex flex-wrap gap-3 text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-cyan-300" />{L("Drug", "دارو")}</span>
              <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-emerald-300" />{L("Target", "هدف")}</span>
              <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-sky-300" />{L("Protein", "پروتئین")}</span>
              <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-violet-300" />{L("Pathway", "مسیر")}</span>
            </div>
          </div>

          {!loaded && <div className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/30 px-5 text-center">
            <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-emerald-300/20 bg-emerald-300/10 text-2xl text-emerald-200">⌘</div>
            <p className="text-sm font-semibold text-slate-200">{L("Your molecular network is ready to resolve", "شبکه مولکولی آماده بازیابی داده‌هاست")}</p>
            <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">{L("Build the graph to retrieve target–protein and target–pathway associations from connected scientific sources.", "برای دریافت ارتباطات هدف–پروتئین و هدف–مسیر از منابع علمی متصل، گراف را بسازید.")}</p>
          </div>}

          {loaded && items.length > 0 && <div className="overflow-x-auto">
            <svg viewBox={`0 0 980 ${graphHeight}`} role="img" aria-label={L("Source-linked drug target protein and pathway network", "شبکه منبع‌دار دارو، هدف، پروتئین و مسیر")} className="h-auto min-w-[760px] w-full">
              <defs>
                <linearGradient id="kg-edge" x1="0" x2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity=".7" /><stop offset="100%" stopColor="#34d399" stopOpacity=".55" /></linearGradient>
                <filter id="kg-glow"><feGaussianBlur stdDeviation="4" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
              </defs>
              {graphRows.map(({ item, y }) => <g key={item.target.ensembl_id}>
                <path d={`M 174 ${graphCenterY} C 245 ${graphCenterY}, 250 ${y}, 320 ${y}`} fill="none" stroke="url(#kg-edge)" strokeWidth="2" strokeOpacity=".8" />
                {item.proteins[0] && <path d={`M 490 ${y} C 550 ${y}, 565 ${y - 22}, 640 ${y - 22}`} fill="none" stroke="#38bdf8" strokeWidth="1.7" strokeOpacity=".7" />}
                {item.pathways[0] && <path d={`M 490 ${y} C 550 ${y}, 565 ${y + 22}, 640 ${y + 22}`} fill="none" stroke="#a78bfa" strokeWidth="1.7" strokeOpacity=".7" />}
              </g>)}
              <g filter="url(#kg-glow)">
                <rect x="24" y={graphCenterY - 34} width="150" height="68" rx="17" fill="#12364a" stroke="#22d3ee" strokeOpacity=".8" />
                <circle cx="45" cy={graphCenterY} r="5" fill="#67e8f9" />
                <text x="58" y={graphCenterY - 4} fill="#ecfeff" fontSize="13" fontWeight="700">{drug.name.slice(0, 17)}</text>
                <text x="58" y={graphCenterY + 15} fill="#a5f3fc" fontSize="9">{drug.id}</text>
              </g>
              {graphRows.map(({ item, y }) => <g key={item.target.ensembl_id}>
                <rect x="320" y={y - 27} width="170" height="54" rx="13" fill="#123a31" stroke="#34d399" strokeOpacity=".85" />
                <circle cx="339" cy={y} r="4" fill="#6ee7b7" />
                <text x="352" y={y - 3} fill="#ecfdf5" fontSize="13" fontWeight="700">{item.target.symbol.slice(0, 18)}</text>
                <text x="352" y={y + 13} fill="#a7f3d0" fontSize="9">{item.target.ensembl_id}</text>
                {item.proteins[0] && <g><rect x="640" y={y - 39} width="290" height="34" rx="10" fill="#102d45" stroke="#38bdf8" strokeOpacity=".65" /><circle cx="656" cy={y - 22} r="4" fill="#7dd3fc" /><text x="669" y={y - 18} fill="#e0f2fe" fontSize="11" fontWeight="600">{item.proteins[0].id.slice(0, 31)}</text></g>}
                {item.pathways[0] && <g><rect x="640" y={y + 5} width="290" height="34" rx="10" fill="#241d43" stroke="#a78bfa" strokeOpacity=".7" /><circle cx="656" cy={y + 22} r="4" fill="#c4b5fd" /><text x="669" y={y + 26} fill="#ede9fe" fontSize="11" fontWeight="600">{item.pathways[0].name.slice(0, 34)}</text></g>}
              </g>)}
            </svg>
          </div>}
          {loaded && items.length > 0 && <p className="mt-2 text-[10px] leading-5 text-slate-500">{L("For visual clarity, the topology shows the first returned protein and pathway association per target; the complete retrieved lists remain available below and are saved in the dossier.", "برای خوانایی، در نمای شبکه‌ای نخستین ارتباط پروتئینی و مسیر هر هدف نمایش داده می‌شود؛ فهرست کامل داده‌های بازیابی‌شده در ادامه موجود است و در پرونده ذخیره می‌شود.")}</p>}
        </div>

        {loaded && items.length > 0 && <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300/15 bg-emerald-300/[.06] p-4">
          <div>
            <p className="text-sm font-bold text-emerald-100">{L("Preserve this graph as research evidence", "حفظ گراف به‌عنوان مستند پژوهشی")}</p>
            <p className="mt-1 text-xs text-slate-400">{L("Versioned storage keeps the retrieved records and their provenance.", "ذخیره نسخه‌بندی‌شده، رکوردهای بازیابی‌شده و منشأ آن‌ها را حفظ می‌کند.")}</p>
          </div>
          <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs font-semibold text-emerald-200">{items.length} {L("targets", "هدف")}</span>
        </div>}

        {loaded && items.length > 0 && <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[.03] p-4">
          {orgId && canWrite ? <>
            <label className="block text-xs font-semibold text-slate-300">
              {L("Existing dossier (optional)", "پرونده موجود (اختیاری)")}
              <select className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#0b1b2d] px-3 py-2.5 text-sm text-white" value={selectedDossierId} onChange={(e) => { setSelectedDossierId(e.target.value); setSavedDossierId(""); setSaveMessage(""); }}>
                <option value="">{L("Create a new versioned dossier", "ساخت پرونده نسخه‌بندی‌شده جدید")}</option>
                {dossiers.map((d) => <option key={d.id} value={d.id}>{d.title} · v{d.latest_version}</option>)}
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={saveDirectly} disabled={saving || dossiersLoading || !items.length} className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-[#05251e] hover:bg-emerald-300 disabled:opacity-40">{saving ? L("Saving…", "در حال ذخیره…") : selectedDossierId ? L("Append new version", "افزودن نسخه جدید") : L("Create dossier & save", "ساخت پرونده و ذخیره")}</button>
              <button type="button" onClick={() => void loadDossiers()} disabled={dossiersLoading || saving} className="rounded-xl border border-slate-600 px-3 py-2.5 text-sm text-slate-200 disabled:opacity-40">{L("Refresh dossiers", "تازه‌سازی پرونده‌ها")}</button>
            </div>
            {dossiersLoading && <p className="text-xs text-slate-400">{L("Loading organization dossiers…", "در حال دریافت پرونده‌های سازمان…")}</p>}
            {saveMessage && <p role={saveError ? "alert" : "status"} className={`text-sm ${saveError ? "text-amber-300" : "text-emerald-300"}`}>{saveMessage}</p>}
            {savedDossierId && <a href="#pharma-workspace" className="text-xs font-semibold text-emerald-300 underline">{L("Open Dossiers workspace", "رفتن به فضای پرونده‌ها")}</a>}
          </> : <p className="text-xs leading-5 text-slate-400">{L("Direct dossier storage requires an authorized organization role. The graph can still be added to this browser’s local queue.", "ذخیره مستقیم به نقش مجاز در سازمان نیاز دارد؛ همچنان می‌توانید گراف را به صف محلی مرورگر اضافه کنید.")}</p>}
          <button type="button" onClick={queueGraph} className="rounded-xl border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-300/60">{L("＋ Add to local queue", "＋ افزودن به صف محلی")}</button>
          {queueMessage && <p role="status" className="text-xs text-slate-300">{queueMessage}</p>}
        </div>}

        {loaded && items.map((item) => <article key={item.target.ensembl_id} className="rounded-2xl border border-white/10 bg-[#0a1b30]/80 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-emerald-300">{L("Target gene", "ژن هدف")}</p>
              <h4 className="mt-1 text-lg font-bold text-white">{item.target.symbol}</h4>
              <a href={item.target.url} target="_blank" rel="noreferrer" className="text-xs text-emerald-300 underline">{item.target.ensembl_id} ↗</a>
            </div>
            <span className="rounded-full border border-slate-700 px-2.5 py-1 text-[10px] text-slate-400">{L("Source-linked association", "ارتباط منبع‌دار")}</span>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-sky-300/15 bg-sky-300/[.05] p-3">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[.16em] text-sky-200">{L("Protein identifiers", "شناسه‌های پروتئینی")}</p>
              <div className="flex flex-wrap gap-1.5">{item.proteins.length ? item.proteins.slice(0, 12).map((p) => <a key={p.id + p.source} href={`https://www.uniprot.org/uniprotkb/${encodeURIComponent(p.id)}/entry`} target="_blank" rel="noreferrer" className="rounded-lg border border-sky-300/20 bg-sky-300/[.08] px-2 py-1 text-xs text-sky-100 underline">{p.id} · {p.source.includes("swiss") ? "Swiss-Prot" : "TrEMBL"}</a>) : <span className="text-xs text-slate-500">—</span>}</div>
            </div>
            <div className="rounded-xl border border-violet-300/15 bg-violet-300/[.05] p-3">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[.16em] text-violet-200">{L("Biological pathways", "مسیرهای زیستی")}</p>
              <div className="flex flex-wrap gap-1.5">{item.pathways.length ? item.pathways.slice(0, 12).map((p) => <a key={p.id} href={p.url || `https://reactome.org/content/detail/${encodeURIComponent(p.id)}`} target="_blank" rel="noreferrer" className="rounded-lg border border-violet-300/20 bg-violet-300/[.08] px-2 py-1 text-xs text-violet-100 underline">{p.name}</a>) : <span className="text-xs text-slate-500">—</span>}</div>
            </div>
          </div>
          {item.errors.length > 0 && <p className="mt-3 text-xs text-amber-300">{item.errors.join(" · ")}</p>}
          <p className="mt-3 border-t border-white/10 pt-2 text-[10px] leading-5 text-slate-500">{L("Interpretation: the upstream drug profile reports the drug–target record; Open Targets supplies target–protein and target–pathway associations. These do not establish causality, efficacy or experimental validation.", "تفسیر: نمایه منبع، رکورد دارو–هدف را گزارش می‌کند و Open Targets ارتباطات هدف–پروتئین و هدف–مسیر را فراهم می‌کند. این داده‌ها اثبات‌کننده علیت، اثربخشی یا اعتبارسنجی آزمایشگاهی نیستند.")} {item.retrievedAt ? " · " + new Date(item.retrievedAt).toLocaleString() : ""}</p>
        </article>)}

        <div className="rounded-xl border border-amber-300/15 bg-amber-300/[.05] p-3 text-xs leading-5 text-amber-100/80">
          <b className="text-amber-200">{L("Scientific interpretation boundary", "مرز تفسیر علمی")}:</b> {L("Edges represent source-reported records or pathway membership, not proof of biological causality, clinical benefit or experimental validation. Up to six curated targets are retrieved per graph.", "یال‌ها نشان‌دهنده رکوردهای گزارش‌شده توسط منبع یا عضویت در مسیر هستند، نه اثبات علیت زیستی، منفعت بالینی یا اعتبارسنجی آزمایشگاهی. در هر گراف حداکثر شش هدف ثبت‌شده بازیابی می‌شود.")}
        </div>
        {error && <p role="status" className="rounded-xl border border-amber-300/20 bg-amber-300/[.06] p-3 text-sm text-amber-200">{error}</p>}
      </div>
    </section>
  );
}

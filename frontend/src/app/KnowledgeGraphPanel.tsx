"use client";

import { useState } from "react";
import type { PharmaDrug, PharmaTarget } from "./types/pharma";
import { addToQueue } from "./dossierBridge";

type Props = {
  call: (path: string, init?: RequestInit) => Promise<any>;
  drug: PharmaDrug;
  lang?: string;
};

type TargetGraph = {
  target: PharmaTarget;
  proteins: { id: string; source: string }[];
  pathways: { id: string; name: string; url?: string }[];
  retrievedAt: string;
  errors: string[];
};

const panel = "rounded-xl border border-slate-200 bg-white p-4";
const node = "rounded-xl border px-3 py-3 shadow-sm";

export default function KnowledgeGraphPanel({ call, drug, lang = "en" }: Props) {
  const fa = lang === "fa";
  const L = (en: string, f: string) => fa ? f : en;
  const [items, setItems] = useState<TargetGraph[]>([]);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [queueMessage, setQueueMessage] = useState("");

  const build = async () => {
    setBusy(true); setError("");
    try {
      const targets = (drug.targets || []).slice(0, 6);
      const graph = await Promise.all(targets.map(async (target) => {
        const [proteinResult, pathwayResult] = await Promise.allSettled([
          call(`/pharma/targets/${encodeURIComponent(target.ensembl_id)}/proteins`),
          call(`/pharma/targets/${encodeURIComponent(target.ensembl_id)}/pathways`),
        ]);
        const errors: string[] = [];
        const proteins = proteinResult.status === "fulfilled" ? (proteinResult.value.proteins || []) : [];
        const pathways = pathwayResult.status === "fulfilled" ? (pathwayResult.value.target?.pathways || []) : [];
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

  return (
    <section className={panel + " space-y-4"} aria-labelledby="knowledge-graph-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="knowledge-graph-title" className="text-lg font-bold text-[#16233f]">{L("Molecular Knowledge Graph", "گراف دانش مولکولی")}</h3>
          <p className="mt-1 text-sm text-slate-600">{L("Explore source-linked relationships from a drug to its curated targets, protein identifiers and biological pathways.", "ارتباطات منبع‌دار دارو با اهداف مولکولی، شناسه‌های پروتئینی و مسیرهای زیستی ثبت‌شده را بررسی کنید.")}</p>
        </div>
        <button type="button" onClick={build} disabled={busy || !(drug.targets || []).length} className="rounded-xl bg-[#16233f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? L("Building graph…", "در حال ساخت گراف…") : loaded ? L("Refresh graph", "به‌روزرسانی گراف") : L("Build knowledge graph", "ساخت گراف دانش")}
        </button>
      </div>
      {loaded && items.length > 0 && <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => {
          const result = addToQueue({
            kind: "note",
            title: "Molecular knowledge graph — " + drug.name,
            text: "Source-linked drug–target, target–protein and target–pathway relationships. Edges represent source-reported records, not causal or clinical evidence.",
            data: {
              schema: "bioaiflow.knowledge-graph.v1",
              drug: { id: drug.id, name: drug.name, url: drug.url },
              targets: items.map((item) => ({
                ensembl_id: item.target.ensembl_id, symbol: item.target.symbol, target_url: item.target.url,
                proteins: item.proteins, pathways: item.pathways, retrieved_at: item.retrievedAt || null, source_errors: item.errors,
              })),
              retrieved_at: new Date().toISOString(),
              evidence_note: "Source-linked associations only; no causal, efficacy or experimental-validation claim.",
            },
          });
          setQueueMessage(result.ok
            ? L("Added to the dossier queue. Open Workspace → Dossiers to save it in a versioned research dossier.", "به صف پرونده اضافه شد. برای ذخیره نسخه‌بندی‌شده، فضای کار ← پرونده‌ها را باز کنید.")
            : L("Could not add this graph. The local queue may be full or unavailable.", "افزودن گراف ممکن نشد؛ ممکن است صف محلی پر یا غیرفعال باشد."));
        }} className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-100">
          {L("Add graph to dossier queue", "افزودن گراف به صف پرونده")}
        </button>
        {queueMessage && <p role="status" className="text-xs text-emerald-800">{queueMessage}</p>}
      </div>}
      <div className="grid gap-3 md:grid-cols-[minmax(150px,0.8fr)_minmax(0,2fr)]">
        <div className={node + " border-indigo-200 bg-indigo-50"}>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">{L("Drug", "دارو")}</p>
          <p className="mt-1 font-bold text-[#16233f]">{drug.name}</p>
          <p className="mt-1 text-xs text-slate-600">{drug.id}</p>
          <a className="mt-2 inline-block text-xs text-indigo-700 underline" href={drug.url} target="_blank" rel="noreferrer">ChEMBL / Open Targets ↗</a>
        </div>
        <div className="space-y-3">
          {!loaded && <div className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">{L("Build the graph to retrieve current protein and pathway links for this drug’s targets.", "برای دریافت ارتباطات به‌روز پروتئین و مسیرهای زیستی اهداف این دارو، گراف را بسازید.")}</div>}
          {items.map((item) => (
            <article key={item.target.ensembl_id} className="rounded-xl border border-slate-200 p-3">
              <div className="grid gap-2 md:grid-cols-[minmax(130px,0.8fr)_auto_minmax(0,2fr)] md:items-center">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-[10px] font-semibold uppercase text-emerald-800">{L("Target gene", "ژن هدف")}</p>
                  <p className="font-bold text-[#16233f]">{item.target.symbol}</p>
                  <a href={item.target.url} target="_blank" rel="noreferrer" className="text-xs text-emerald-800 underline">{item.target.ensembl_id} ↗</a>
                </div>
                <div className="hidden text-center text-xs text-slate-400 md:block">→</div>
                <div className="space-y-2">
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{L("Encodes / protein identifiers", "شناسه‌های پروتئینی")}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.proteins.length ? item.proteins.map((p) => <a key={p.id + p.source} href={`https://www.uniprot.org/uniprotkb/${encodeURIComponent(p.id)}/entry`} target="_blank" rel="noreferrer" className="rounded-full border border-sky-200 bg-sky-50 px-2 py-1 text-xs text-sky-800 underline">{p.id} · {p.source.includes("swiss") ? "Swiss-Prot" : "TrEMBL"}</a>) : <span className="text-xs text-slate-400">—</span>}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{L("Participates in pathways", "مشارکت در مسیرهای زیستی")}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.pathways.length ? item.pathways.slice(0, 8).map((p) => <a key={p.id} href={p.url || `https://reactome.org/content/detail/${encodeURIComponent(p.id)}`} target="_blank" rel="noreferrer" className="rounded-full border border-violet-200 bg-violet-50 px-2 py-1 text-xs text-violet-800 underline">{p.name}</a>) : <span className="text-xs text-slate-400">—</span>}
                    </div>
                  </div>
                  {item.errors.length > 0 && <p className="text-xs text-amber-700">{item.errors.join(" · ")}</p>}
                </div>
              </div>
              <p className="mt-2 text-[10px] text-slate-400">{L("Relationship: drug–target record from the upstream drug profile; gene–protein and gene–pathway links from Open Targets. Not a causal or efficacy claim.", "نوع ارتباط: رکورد هدف دارو از نمایه منبع؛ ارتباط ژن–پروتئین و ژن–مسیر از Open Targets. این روابط به‌معنای علیت یا اثربخشی دارو نیستند.")} {item.retrievedAt ? `· ${new Date(item.retrievedAt).toLocaleString()}` : ""}</p>
            </article>
          ))}
        </div>
      </div>
      <p className="text-xs leading-relaxed text-slate-500">{L("Evidence-aware view. Edges represent source-reported records or pathway membership, not proof of biological causality, clinical benefit or experimental validation. Up to six targets are shown per graph.", "نمایش مبتنی بر شواهد: یال‌ها نشان‌دهنده رکوردهای گزارش‌شده توسط منبع یا عضویت در مسیر هستند، نه اثبات علیت زیستی، فایده بالینی یا اعتبارسنجی آزمایشگاهی. در هر گراف حداکثر شش هدف نمایش داده می‌شود.")}</p>
      {error && <p role="status" className="text-sm text-amber-700">{error}</p>}
    </section>
  );
}

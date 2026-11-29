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

      {loaded && items.length > 0 && <div className="space-y-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-emerald-950">{L("Save this graph as research evidence", "ذخیره گراف به‌عنوان مستند پژوهشی")}</p>
          <span className="text-xs text-emerald-900">{items.length} {L("targets", "هدف")}</span>
        </div>
        {orgId && canWrite ? <>
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-56 flex-1 text-xs font-medium text-slate-700">
              {L("Save into an existing dossier (optional)", "ذخیره در پرونده موجود (اختیاری)")}
              <select className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" value={selectedDossierId} onChange={(e) => { setSelectedDossierId(e.target.value); setSavedDossierId(""); setSaveMessage(""); }}>
                <option value="">{L("Create a new versioned dossier", "ساخت پرونده نسخه‌بندی‌شده جدید")}</option>
                {dossiers.map((d) => <option key={d.id} value={d.id}>{d.title} · v{d.latest_version}</option>)}
              </select>
            </label>
            <button type="button" onClick={saveDirectly} disabled={saving || dossiersLoading || !items.length} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">
              {saving ? L("Saving to server…", "در حال ذخیره روی سرور…") : selectedDossierId ? L("Append as new version", "افزودن به‌عنوان نسخه جدید") : L("Create dossier & save", "ساخت پرونده و ذخیره")}
            </button>
            <button type="button" onClick={() => void loadDossiers()} disabled={dossiersLoading || saving} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50">{L("Refresh list", "تازه‌سازی فهرست")}</button>
          </div>
          {dossiersLoading && <p className="text-xs text-slate-600">{L("Loading organization dossiers…", "در حال دریافت پرونده‌های سازمان…")}</p>}
          {saveMessage && <p role={saveError ? "alert" : "status"} className={`text-sm ${saveError ? "text-amber-900" : "text-emerald-900"}`}>{saveMessage}</p>}
          {savedDossierId && <a href="#pharma-workspace" className="inline-block text-xs font-semibold text-emerald-900 underline">{L("Open Dossiers workspace", "رفتن به فضای پرونده‌ها")}</a>}
        </> : <p className="text-xs text-slate-700">{L("Select an organization and use a researcher, admin or owner account to save directly. You can still add this graph to the local queue.", "برای ذخیره مستقیم، سازمان انتخاب کنید و با نقش پژوهشگر، مدیر یا مالک وارد شوید. همچنان می‌توانید گراف را به صف محلی اضافه کنید.")}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={queueGraph} className="rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100">{L("Add to local queue instead", "افزودن به صف محلی")}</button>
          {queueMessage && <p role="status" className="text-xs text-emerald-900">{queueMessage}</p>}
        </div>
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

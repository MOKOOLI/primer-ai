"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import PharmaRnDBrief from "./PharmaRnDBrief";

type Profile = {
  id: string; name: string; formula: string | null; molecular_weight: string | null;
  alogp: string | null; polar_surface_area: string | null; hba: number | null; hbd: number | null;
  rotatable_bonds: number | null; canonical_smiles: string | null; standard_inchi_key: string | null;
  source_url: string; molecule_url: string; retrieved_at: string;
};
type Structure = {
  provider: string; cid: number; formula: string | null; molecular_weight: number | null;
  canonical_smiles: string | null; isomeric_smiles: string | null; inchikey: string | null;
  xlogp: number | null; tpsa: number | null; hbd: number | null; hba: number | null; rotatable_bonds: number | null;
  image_url: string; sdf_3d: string | null; conformer_3d_available: boolean;
  compound_url: string; source_url: string; properties_url: string; retrieved_at: string;
  structure_note: string;
};
type Props = { drugId: string; call: (path: string, init?: RequestInit) => Promise<any>; lang?: string; orgId?: string; canWrite?: boolean };

const value = (x: unknown) => x == null || x === "" ? "—" : String(x);

function downloadSdf(cid: number, sdf: string) {
  const url = URL.createObjectURL(new Blob([sdf], { type: "chemical/x-mdl-sdfile" }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = `PubChem-${cid}-3D.sdf`;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DrugDesignStudio({ drugId, call, lang, orgId, canWrite }: Props) {
  const fa = lang === "fa";
  const [profile, setProfile] = useState<Profile | null>(null);
  const [structure, setStructure] = useState<Structure | null>(null);
  const [smilesInput, setSmilesInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copyState, setCopyState] = useState("");
  const [viewerReady, setViewerReady] = useState(false);
  const [viewerError, setViewerError] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const viewer = useRef<any>(null);
  const request = useRef(0);

  const load = async () => {
    const n = ++request.current;
    setBusy(true); setError(""); setProfile(null); setStructure(null); setViewerError("");
    try {
      const compound = await call(`/pharma/drugs/${encodeURIComponent(drugId)}/compound-profile`) as Profile;
      if (n !== request.current) return;
      setProfile(compound);
      setSmilesInput(compound.canonical_smiles || "");
      if (!compound.canonical_smiles) {
        setError(fa ? "برای این رکورد SMILES در ChEMBL ثبت نشده است." : "ChEMBL has no canonical SMILES for this record.");
        return;
      }
      const result = await call(`/pharma/compounds/structure?smiles=${encodeURIComponent(compound.canonical_smiles)}`) as Structure;
      if (n === request.current) setStructure(result);
    } catch (err: any) {
      if (n === request.current) {
        const status = Number(err?.status || err?.code || 0);
        setError(status === 404
          ? (fa ? "ساختار متناظر در PubChem پیدا نشد." : "No matching PubChem structure was found.")
          : (fa ? "دریافت ساختار مولکولی ناموفق بود؛ اتصال منابع را بررسی و دوباره تلاش کنید." : "Could not retrieve the molecular structure. Check source connectivity and retry."));
      }
    } finally {
      if (n === request.current) setBusy(false);
    }
  };

  useEffect(() => {
    void load();
    return () => { request.current += 1; };
    // The selected ChEMBL record is the lifecycle key for this workspace.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drugId]);

  useEffect(() => {
    if ((window as any).$3Dmol) setViewerReady(true);
  }, []);

  useEffect(() => {
    const lib = (window as any).$3Dmol;
    if (!structure?.sdf_3d || !viewerReady || !box.current || !lib) return;
    let instance: any;
    try {
      box.current.innerHTML = "";
      instance = lib.createViewer(box.current, { backgroundColor: "#0c182a" });
      if (!instance) throw new Error("WebGL unavailable");
      instance.addModel(structure.sdf_3d, "sdf");
      instance.setStyle({}, { stick: { radius: 0.18, colorscheme: "Jmol" }, sphere: { scale: 0.22 } });
      instance.zoomTo(); instance.render();
      viewer.current = instance; setViewerError("");
    } catch {
      setViewerError(fa ? "نمایشگر سه‌بعدی در این مرورگر اجرا نشد؛ فایل SDF را دریافت کنید." : "The 3D viewer could not render in this browser; download the SDF file.");
    }
    const resize = () => { try { instance?.resize(); instance?.render(); } catch { /* no-op */ } };
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      try { instance?.clear(); } catch { /* no-op */ }
      viewer.current = null;
    };
  }, [structure, viewerReady, fa]);

  const analyzeSmiles = async () => {
    const candidate = smilesInput.trim();
    if (!candidate) {
      setError(fa ? "یک SMILES وارد کنید." : "Enter a SMILES string.");
      return;
    }
    const n = ++request.current;
    setBusy(true); setError(""); setStructure(null); setViewerError("");
    try {
      const result = await call(`/pharma/compounds/structure?smiles=${encodeURIComponent(candidate)}`) as Structure;
      if (n === request.current) setStructure(result);
    } catch (err: any) {
      if (n === request.current) {
        const status = Number(err?.status || err?.code || 0);
        setError(status === 404
          ? (fa ? "ساختار متناظر در PubChem پیدا نشد." : "No matching PubChem structure was found.")
          : (fa ? "ساختار این SMILES دریافت نشد؛ ورودی و اتصال را بررسی کنید." : "Could not resolve this SMILES. Check the input and source connection."));
      }
    } finally {
      if (n === request.current) setBusy(false);
    }
  };

  const copySmiles = async () => {
    if (!smilesInput.trim()) return;
    try {
      await navigator.clipboard.writeText(smilesInput.trim());
      setCopyState(fa ? "کپی شد" : "Copied");
    } catch {
      setCopyState(fa ? "کپی خودکار در دسترس نیست" : "Clipboard unavailable");
    }
  };

  const mw = Number(structure?.molecular_weight ?? profile?.molecular_weight);
  const logP = Number(structure?.xlogp ?? profile?.alogp);
  const hbd = Number(structure?.hbd ?? profile?.hbd);
  const hba = Number(structure?.hba ?? profile?.hba);
  const violations = [
    Number.isFinite(mw) && mw > 500,
    Number.isFinite(logP) && logP > 5,
    Number.isFinite(hbd) && hbd > 5,
    Number.isFinite(hba) && hba > 10,
  ].filter(Boolean).length;
  const hasRuleData = [mw, logP, hbd, hba].every(Number.isFinite);
  const metric = "rounded-xl border border-slate-600 bg-[#172743] p-3";
  const action = "rounded-lg border border-slate-500 px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-50";

  return <section id="pharma-drug-design-studio" aria-labelledby="drug-design-title"
    className="space-y-4 rounded-2xl border border-emerald-500/30 bg-[#101b31] p-4 text-slate-100">
    <Script id="bioaiflow-3dmol" src="https://3dmol.org/build/3Dmol-min.js" strategy="afterInteractive"
      onReady={() => setViewerReady(true)} />
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">BioAIFlow · Molecular Design</p>
        <h3 id="drug-design-title" className="mt-1 text-xl font-bold">{fa ? "استودیوی طراحی مولکولی" : "Molecular Design Studio"}</h3>
        <p className="mt-1 max-w-3xl text-sm text-slate-300">{fa
          ? "ساختار دوبعدی و کانفورمر سه‌بعدی، شاخص‌های داروپذیری و مسیر اتصال به ابزارهای ADMET؛ بر پایه رکورد انتخاب‌شده."
          : "2D depiction, computed 3D conformer, drug-likeness descriptors and ADMET hand-off for the selected compound."}</p>
      </div>
      <button type="button" onClick={() => void load()} disabled={busy}
        className="rounded-lg bg-emerald-300 px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50">
        {busy ? (fa ? "در حال دریافت…" : "Loading…") : (fa ? "بازیابی دوباره" : "Refresh structure")}
      </button>
    </header>

    {error && <p role="alert" className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-sm text-amber-100">{error}</p>}
    {busy && <p role="status" className="text-sm text-slate-300">{fa ? "در حال اتصال به ChEMBL و PubChem…" : "Connecting to ChEMBL and PubChem…"}</p>}

    {profile && <PharmaRnDBrief profile={profile} structure={structure} smiles={smilesInput} lang={lang} call={call} orgId={orgId} canWrite={canWrite} />}

    {profile && <div className="rounded-xl border border-slate-600 bg-[#172743] p-3">
      <label htmlFor="drug-design-smiles" className="block text-sm font-semibold text-emerald-200">
        {fa ? "ویرایش یا واردکردن SMILES برای تحلیل یک کاندید جدید" : "Edit or enter SMILES to analyze a new candidate"}
      </label>
      <textarea id="drug-design-smiles" dir="ltr" rows={3} value={smilesInput}
        onChange={(event) => setSmilesInput(event.target.value)}
        className="mt-2 w-full rounded-lg border border-slate-500 bg-[#0c182a] p-3 font-mono text-xs text-white"
        placeholder="CC(=O)Oc1ccccc1C(=O)O" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className={action} disabled={busy || !smilesInput.trim()} onClick={() => void analyzeSmiles()}>
          {busy ? (fa ? "در حال تحلیل…" : "Analyzing…") : (fa ? "تحلیل ساختار SMILES" : "Analyze SMILES")}
        </button>
        <span className="text-xs text-slate-400">{fa
          ? "ورودی به PubChem ارسال می‌شود؛ رکورد مرجع ChEMBL تغییر نمی‌کند."
          : "The input is resolved through PubChem; the ChEMBL reference record is not modified."}</span>
      </div>
    </div>}

    {profile && <div className="grid gap-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="space-y-3">
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold text-emerald-200">{fa ? "ساختار دوبعدی" : "2D molecular structure"}</h4>
            {structure && <a className="text-xs text-emerald-200 underline" href={structure.compound_url} target="_blank" rel="noreferrer">PubChem CID {structure.cid} ↗</a>}
          </div>
          {structure && <div className="mt-2 flex min-h-56 items-center justify-center rounded-lg bg-white p-3">
            {/* PubChem serves the official 2D depiction for this resolved CID. */}
            <img src={structure.image_url} alt={fa ? "ساختار دوبعدی مولکول" : "2D molecular structure"}
              className="max-h-64 max-w-full object-contain" />
          </div>}
        </div>
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold text-emerald-200">{fa ? "ساختار سه‌بعدی" : "3D molecular conformer"}</h4>
            {structure?.conformer_3d_available && structure.sdf_3d &&
              <button type="button" className={action} onClick={() => downloadSdf(structure.cid, structure.sdf_3d!)}>{fa ? "دریافت فایل SDF" : "Download SDF"}</button>}
          </div>
          {structure?.conformer_3d_available && structure.sdf_3d
            ? <div ref={box} className="mt-2 h-[300px] w-full overflow-hidden rounded-lg border border-slate-600 bg-[#0c182a]"
                aria-label={fa ? "نمایش سه‌بعدی مولکول" : "3D molecule viewer"} />
            : structure && <p className="mt-3 text-sm text-amber-100">{fa
              ? "برای این ترکیب کانفورمر سه‌بعدی در PubChem در دسترس نبود؛ ساختار دوبعدی و داده‌های شیمیایی همچنان موجودند."
              : "PubChem has no 3D conformer for this compound. The 2D depiction and chemical data are still available."}</p>}
          {viewerError && <p role="alert" className="mt-2 text-xs text-amber-200">{viewerError}</p>}
          {structure?.conformer_3d_available && !viewerReady && <p className="mt-2 text-xs text-slate-300">{fa ? "در حال آماده‌سازی نمایشگر…" : "Preparing 3D viewer…"}</p>}
          <p className="mt-2 text-xs text-slate-400">{fa
            ? "این کانفورمر محاسباتی PubChem است؛ ساختار تجربی، حالت اتصال به پروتئین یا نتیجه Docking محسوب نمی‌شود."
            : "This is a computed PubChem conformer, not an experimental structure, protein-bound pose or docking result."}</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3">
          <h4 className="font-semibold text-emerald-200">{fa ? "ویژگی‌های فیزیکوشیمیایی" : "Physicochemical profile"}</h4>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              ["Formula", value(structure?.formula || profile.formula)],
              ["MW (g/mol)", value(structure?.molecular_weight ?? profile.molecular_weight)],
              ["ALogP / XLogP", value(structure?.xlogp ?? profile.alogp)],
              ["TPSA (Å²)", value(structure?.tpsa ?? profile.polar_surface_area)],
              ["HBD", value(structure?.hbd ?? profile.hbd)],
              ["HBA", value(structure?.hba ?? profile.hba)],
              [fa ? "پیوند چرخشی" : "Rotatable bonds", value(structure?.rotatable_bonds ?? profile.rotatable_bonds)],
              ["InChIKey", value(structure?.inchikey || profile.standard_inchi_key)],
            ].map(([label, val]) => <div key={label} className={metric}>
              <p className="text-[11px] text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-semibold">{val}</p>
            </div>)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold text-emerald-200">{fa ? "غربالگری قاعده پنج‌گانه Lipinski" : "Lipinski Rule-of-Five screen"}</h4>
            {hasRuleData && <span className={`rounded-full px-2 py-1 text-xs font-semibold ${violations <= 1 ? "bg-emerald-900 text-emerald-200" : "bg-amber-900 text-amber-100"}`}>
              {fa ? `${violations} تخطی` : `${violations} violation(s)`}
            </span>}
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-300">{!hasRuleData
            ? (fa ? "برای محاسبه غربالگری، داده‌های MW، ALogP، HBD و HBA باید موجود باشند." : "MW, ALogP, HBD and HBA are required for this screen.")
            : (fa
              ? "غربالگری محاسبه‌شده از شاخص‌های گزارش‌شده ChEMBL است؛ پیش‌بینی جذب، ایمنی یا اثربخشی نیست."
              : "Calculated from ChEMBL-reported descriptors; this is not a prediction of absorption, safety or efficacy.")}</p>
        </div>

        <div className="rounded-xl border border-slate-600 bg-[#172743] p-3">
          <h4 className="font-semibold text-emerald-200">{fa ? "اتصال به ابزارهای ADMET" : "ADMET tool hand-off"}</h4>
          <p className="mt-2 text-xs leading-5 text-slate-300">{fa
            ? "SMILES را کپی و در سرویس انتخابی وارد کنید. این سرویس‌ها مستقل‌اند و نتیجه‌شان هنوز از داخل BioAIFlow اجرا یا ذخیره نمی‌شود."
            : "Copy the SMILES into the selected service. These are independent tools; results are not run or stored inside BioAIFlow."}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={action} onClick={() => void copySmiles()} disabled={!profile.canonical_smiles}>
              {fa ? "کپی SMILES" : "Copy SMILES"}
            </button>
            <a className={action} href="https://www.swissadme.ch/" target="_blank" rel="noreferrer">SwissADME ↗</a>
            <a className={action} href="https://biosig.lab.uq.edu.au/pkcsm/" target="_blank" rel="noreferrer">pkCSM ↗</a>
          </div>
          {copyState && <p role="status" className="mt-2 text-xs text-emerald-200">{copyState}</p>}
        </div>

        {smilesInput && <div className="rounded-xl border border-slate-600 bg-[#172743] p-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-semibold text-emerald-200">Canonical SMILES</h4>
            <button type="button" className={action} onClick={() => void copySmiles()}>{fa ? "کپی" : "Copy"}</button>
          </div>
          <p dir="ltr" className="mt-2 break-all font-mono text-xs text-slate-200">{smilesInput}</p>
        </div>}
      </div>
    </div>}

    {structure && <footer className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-700 pt-3 text-xs text-slate-400">
      <a href={profile?.molecule_url} target="_blank" rel="noreferrer" className="underline">ChEMBL source ↗</a>
      <a href={structure.compound_url} target="_blank" rel="noreferrer" className="underline">PubChem record ↗</a>
      <a href={structure.properties_url} target="_blank" rel="noreferrer" className="underline">PubChem properties API ↗</a>
      <span>{fa ? "زمان دریافت" : "Retrieved"}: {new Date(structure.retrieved_at).toLocaleString()}</span>
    </footer>}
  </section>;
}

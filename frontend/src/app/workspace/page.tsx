"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ResearchPageShell, SectionHeading, GlassCard, Metric } from "../components/ResearchPageShell";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type Primer = { id: number | null; name: string; gene?: string; left_seq?: string; right_seq?: string; created_at?: string; legacy?: boolean };
type Classroom = { id: number; name: string; role: string; created_at?: string };

export default function Page() {
  const [token, setToken] = useState<string | null>(null);
  const [primers, setPrimers] = useState<Primer[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  const load = useCallback(async () => {
    await Promise.resolve();
    const access = sessionStorage.getItem("token");
    setToken(access);
    if (!access) { setLoading(false); return; }
    setLoading(true);
    setError("");
    try {
      const headers = { Authorization: `Bearer ${access}` };
      const [primerResponse, classroomResponse] = await Promise.all([
        fetch(API + "/my-primers", { headers }),
        fetch(API + "/classrooms", { headers }),
      ]);
      if (primerResponse.status === 401 || classroomResponse.status === 401) throw new Error("نشست ورود منقضی شده است؛ دوباره وارد حساب شوید.");
      if (!primerResponse.ok || !classroomResponse.ok) throw new Error("دریافت اطلاعات فضای کار از سرور با خطا روبه‌رو شد.");
      const primerData = await primerResponse.json() as { primers?: Primer[] };
      const classroomData = await classroomResponse.json() as { classrooms?: Classroom[] };
      setPrimers(Array.isArray(primerData.primers) ? primerData.primers : []);
      setClassrooms(Array.isArray(classroomData.classrooms) ? classroomData.classrooms : []);
      setLastUpdated(new Date().toLocaleString());
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطای ارتباط با سرور.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <ResearchPageShell
      eyebrow="Authenticated research workspace"
      title="Your saved research assets, in one place."
      description="A live account dashboard for the BioAIFlow records that are already persisted by the platform: saved primer designs and your classroom spaces."
      action={{ label: "Open research tools", href: "/?tool=design" }}
    >
      <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/[.06] p-4 text-sm leading-6 text-cyan-50/80">
        <strong className="text-cyan-200">Connected workspace:</strong> data below is loaded from authenticated BioAIFlow account endpoints. This version does not claim cloud file uploads or a general-purpose project dossier; those require a separate storage and project API.
      </div>
      {!token && <GlassCard><h2 className="text-xl font-black text-white">Sign in to load your workspace</h2><p className="mt-2 text-sm leading-6 text-slate-400">Your saved items are private to your BioAIFlow account. Sign in through the main platform, then return here.</p><Link href="/?tool=design#account-tools" className="mt-5 inline-flex rounded-xl bg-gradient-to-r from-cyan-300 to-emerald-300 px-5 py-3 text-sm font-black text-slate-950">Open sign-in ↗</Link></GlassCard>}
      {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[.06] p-4 text-sm text-rose-200">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-slate-500">{lastUpdated ? `Last synced: ${lastUpdated}` : "Account data sync"}</p><button type="button" onClick={() => void load()} disabled={!token || loading} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-bold text-slate-200 disabled:opacity-40">↻ Refresh</button></div>
      <div className="grid gap-3 sm:grid-cols-3"><Metric value={loading ? "…" : String(primers.length)} label="Saved primer records" note="Loaded from your account library"/><Metric value={loading ? "…" : String(classrooms.length)} label="Classroom spaces" note="Your teacher/student memberships"/><Metric value="0" label="Cloud files" note="File storage is not enabled in this workspace view"/></div>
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

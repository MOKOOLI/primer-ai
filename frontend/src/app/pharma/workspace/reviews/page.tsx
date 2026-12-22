"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type Org = { id: string; name: string };
type Member = { user_id: number; role: string; email: string };
type Dossier = { id: string; title: string; latest_version: number };
type Review = { id: string; dossier_id: string; version: number; sha256: string; reviewer_id: number; requested_by: number; status: string; comment: string; mine: boolean; created_at: string };
type Version = { version: number; sha256: string; note: string; created_by: number; created_at: string };
type Audit = { actor_id: number; action: string; detail: string; at: string };

export default function PharmaReviewsPage() {
  const [fa, setFa] = useState(true);
  const [token, setToken] = useState("");
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [orgId, setOrgId] = useState("");
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [dossierId, setDossierId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [versions, setVersions] = useState<Version[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [audit, setAudit] = useState<Audit[]>([]);
  const [version, setVersion] = useState("1");
  const [reviewer, setReviewer] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const t = useCallback((faText: string, enText: string) => fa ? faText : enText, [fa]);

  const loadOrg = useCallback(async (id: string, auth: string) => {
    const h = { Authorization: `Bearer ${auth}` };
    const [dr, mr, pr] = await Promise.all([
      fetch(`${API}/pharma/organizations/${id}/dossiers`, { headers: h, cache: "no-store" }),
      fetch(`${API}/pharma/organizations/${id}/members`, { headers: h, cache: "no-store" }),
      fetch(`${API}/pharma/organizations/${id}/reviews/pending`, { headers: h, cache: "no-store" })
    ]);
    const [d, m, p] = await Promise.all([dr.json(), mr.json(), pr.json()]);
    for (const [res, data] of [[dr,d],[mr,m],[pr,p]] as const) if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Could not load review workspace.");
    setDossiers(Array.isArray(d.items) ? d.items : []);
    setMembers(Array.isArray(m.items) ? m.items : []);
    setReviews(Array.isArray(p.items) ? p.items : []);
    setDossierId(current => (d.items || []).some((x: Dossier) => x.id === current) ? current : (d.items?.[0]?.id || ""));
    setReviewer(current => (m.items || []).some((x: Member) => String(x.user_id) === current && x.role !== "viewer") ? current : String((m.items || []).find((x: Member) => ["owner","admin","researcher"].includes(x.role))?.user_id || ""));
  }, []);

  const loadDossier = useCallback(async (org: string, did: string, auth: string) => {
    if (!did) { setVersions([]); setAudit([]); setReviews([]); return; }
    const h = { Authorization: `Bearer ${auth}` };
    const [dr, ar] = await Promise.all([
      fetch(`${API}/pharma/organizations/${org}/dossiers/${did}`, { headers: h, cache: "no-store" }),
      fetch(`${API}/pharma/organizations/${org}/dossiers/${did}/audit`, { headers: h, cache: "no-store" })
    ]);
    const [d, a] = await Promise.all([dr.json(), ar.json()]);
    for (const [res, data] of [[dr,d],[ar,a]] as const) if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Could not load dossier history.");
    setVersions(Array.isArray(d.versions) ? d.versions : []);
    setReviews(Array.isArray(d.reviews) ? d.reviews : []);
    setAudit(Array.isArray(a.items) ? a.items : []);
    if (d.latest_version) setVersion(String(d.latest_version));
  }, []);

  useEffect(() => {
    const sync = () => { try { setFa(window.location.pathname === "/fa" || window.location.pathname.startsWith("/fa/")); } catch { setFa(true); } };
    sync(); window.addEventListener("bioaiflow:language-change", sync);
    const auth = window.sessionStorage.getItem("token") || ""; setToken(auth);
    if (!auth) { setLoading(false); return () => window.removeEventListener("bioaiflow:language-change", sync); }
    fetch(`${API}/pharma/organizations`, { headers: { Authorization: `Bearer ${auth}` }, cache: "no-store" })
      .then(async r => { const data = await r.json(); if (!r.ok) throw new Error(data.detail || "Could not load organizations."); const items = Array.isArray(data.items) ? data.items : []; setOrgs(items); if (items[0]) setOrgId(items[0].id); else setLoading(false); })
      .catch(e => { setError(e instanceof Error ? e.message : "Error"); setLoading(false); });
    return () => window.removeEventListener("bioaiflow:language-change", sync);
  }, []);

  useEffect(() => {
    if (!token || !orgId) return;
    let active = true; setLoading(true); setError("");
    loadOrg(orgId, token).catch(e => { if (active) setError(e instanceof Error ? e.message : "Error"); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, orgId, loadOrg]);

  useEffect(() => {
    if (!token || !orgId || !dossierId) return;
    loadDossier(orgId, dossierId, token).catch(e => setError(e instanceof Error ? e.message : "Error"));
  }, [token, orgId, dossierId, loadDossier]);

  async function refresh() {
    if (!orgId || !token) return;
    await loadOrg(orgId, token);
    if (dossierId) await loadDossier(orgId, dossierId, token);
  }

  async function requestReview(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!orgId || !dossierId || !reviewer || !version) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const r = await fetch(`${API}/pharma/organizations/${orgId}/dossiers/${dossierId}/reviews`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ version: Number(version), reviewer_user_id: Number(reviewer) }) });
      const data = await r.json(); if (!r.ok) throw new Error(data.detail || "Could not request review.");
      setNotice(t("درخواست بازبینی برای نسخه انتخاب‌شده ثبت شد.", "Review request created for the selected version."));
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Error"); } finally { setBusy(false); }
  }

  async function decide(item: Review, status: "approved" | "changes_requested") {
    setBusy(true); setError(""); setNotice("");
    try {
      const r = await fetch(`${API}/pharma/organizations/${orgId}/reviews/${item.id}/decision`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ status, comment }) });
      const data = await r.json(); if (!r.ok) throw new Error(data.detail || "Could not submit review decision.");
      setComment(""); setNotice(t("نتیجه بازبینی ثبت شد.", "Review decision submitted."));
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Error"); } finally { setBusy(false); }
  }

  const statusText = (s: string) => ({ requested: t("در انتظار بازبینی", "Requested"), approved: t("تأییدشده", "Approved"), changes_requested: t("نیازمند اصلاح", "Changes requested") }[s] || s);
  const actionText = (s: string) => ({ created: t("ایجاد پرونده", "Dossier created"), version_added: t("افزودن نسخه", "Version added"), review_requested: t("درخواست بازبینی", "Review requested"), review_approved: t("تأیید بازبینی", "Review approved"), review_changes_requested: t("درخواست اصلاح", "Changes requested") }[s] || s);

  if (!token && !loading) return <main className="min-h-screen bg-[#f5f8f7] p-8" dir={fa ? "rtl" : "ltr"}><div className="mx-auto max-w-3xl rounded-3xl bg-white p-8"><h1 className="text-2xl font-black">{t("ابتدا وارد BioAIFlow شوید","Sign in to BioAIFlow first")}</h1><Link className="mt-5 inline-block rounded-xl bg-[#102b3b] px-5 py-3 text-white" href="/login">{t("ورود / ثبت‌نام","Sign in / Register")}</Link></div></main>;

  return <main dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-[#f5f8f7] px-4 py-8 text-slate-800 md:px-8">
    <div className="mx-auto max-w-6xl space-y-6">
      <nav className="text-xs text-slate-500"><Link href="/pharma/workspace">{t("فضای سازمانی","Organization workspace")}</Link> / <Link href="/pharma/workspace/operations">{t("عملیات","Operations")}</Link> / {t("بازبینی و تاریخچه","Reviews & history")}</nav>
      <header className="rounded-3xl bg-[#102b3b] p-7 text-white md:p-9">
        <p className="text-xs font-bold tracking-[.2em] text-teal-300">SCIENTIFIC REVIEW & AUDIT</p>
        <h1 className="mt-3 text-3xl font-black">{t("بازبینی علمی و ردپای تغییرات","Scientific review & change history")}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-200">{t("درخواست بازبینی به یک نسخه مشخص متصل می‌شود؛ تاریخچه نسخه‌ها و رویدادهای ثبت‌شده را در کنار آن ببینید.","Reviews are bound to an exact dossier version; inspect version history and recorded events alongside them.")}</p>
      </header>
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <label className="text-sm font-bold">{t("سازمان","Organization")}<select value={orgId} onChange={e=>setOrgId(e.target.value)} className="ms-2 rounded-xl border border-slate-200 px-3 py-2">{orgs.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
        <label className="text-sm font-bold">{t("پرونده","Dossier")}<select value={dossierId} onChange={e=>setDossierId(e.target.value)} className="ms-2 max-w-64 rounded-xl border border-slate-200 px-3 py-2">{dossiers.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select></label>
      </section>
      {loading ? <p className="rounded-2xl bg-white p-6">{t("در حال بارگذاری…","Loading…")}</p> : <>
        <section className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={requestReview} className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">{t("درخواست بازبینی همکار","Request peer review")}</h2>
            <p className="mt-2 text-xs leading-6 text-slate-500">{t("بازبین باید عضو دارای نقش مالک، مدیر یا پژوهشگر باشد و نمی‌تواند درخواست‌دهنده باشد. هر بازبینی به هش همان نسخه متصل است.","The reviewer must be an owner, admin or researcher, cannot be the requester, and is bound to the selected version hash.")}</p>
            <label className="mt-4 block text-sm font-semibold">{t("نسخه مورد بازبینی","Version")}<select value={version} onChange={e=>setVersion(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3">{versions.map(v=><option key={v.version} value={v.version}>v{v.version} · {v.sha256.slice(0,12)}</option>)}</select></label>
            <label className="mt-3 block text-sm font-semibold">{t("بازبین","Reviewer")}<select required value={reviewer} onChange={e=>setReviewer(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3"><option value="">{t("انتخاب عضو","Select member")}</option>{members.filter(m=>["owner","admin","researcher"].includes(m.role)).map(m=><option key={m.user_id} value={m.user_id}>{m.email} · {m.role}</option>)}</select></label>
            <button disabled={busy || !dossierId || !reviewer || !versions.length} className="mt-4 w-full rounded-xl bg-teal-700 px-4 py-3 font-bold text-white disabled:opacity-50">{t("ارسال درخواست بازبینی","Request review")}</button>
          </form>
          <section className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">{t("درخواست‌های بازبینی من","Reviews assigned to me")}</h2>
            {reviews.filter(r=>r.mine && r.status==="requested").length ? <div className="mt-4 space-y-3">{reviews.filter(r=>r.mine && r.status==="requested").map(r=><article key={r.id} className="rounded-2xl border border-slate-200 p-4"><p className="font-bold">{dossiers.find(d=>d.id===r.dossier_id)?.title || t("پرونده پژوهشی","Research dossier")} · v{r.version}</p><p className="mt-1 text-xs text-slate-500">{statusText(r.status)} · {r.sha256.slice(0,16)}</p><textarea value={comment} onChange={e=>setComment(e.target.value)} maxLength={2000} rows={2} placeholder={t("یادداشت بازبینی (اختیاری)","Review comment (optional)")} className="mt-3 w-full rounded-xl border border-slate-200 p-3"/><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={()=>decide(r,"approved")} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white">{t("تأیید نسخه","Approve version")}</button><button type="button" disabled={busy} onClick={()=>decide(r,"changes_requested")} className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900">{t("درخواست اصلاح","Request changes")}</button></div></article>)}</div> : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{t("در حال حاضر درخواست معوقی برای حساب شما وجود ندارد.","No pending reviews are assigned to your account.")}</p>}
          </section>
        </section>
        <section className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">{t("تاریخچه نسخه‌ها","Version history")}</h2>
            {versions.length ? <div className="mt-4 space-y-3">{versions.map(v=><article key={v.version} className="rounded-xl border border-slate-100 p-4"><div className="flex items-center justify-between gap-2"><strong>Version {v.version}</strong><span className="text-xs text-slate-500">{v.created_at ? new Date(v.created_at).toLocaleString(fa?"fa-IR":"en-US") : ""}</span></div><p className="mt-2 break-all font-mono text-xs text-slate-500">SHA-256: {v.sha256}</p><p className="mt-1 text-xs text-slate-500">{v.note || t("بدون یادداشت نسخه","No version note")} · {t("ثبت‌کننده شناسه","Author ID")} {v.created_by}</p></article>)}</div> : <p className="mt-4 text-sm text-slate-500">{t("نسخه‌ای برای نمایش نیست.","No versions to display.")}</p>}
          </section>
          <section className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">{t("رویدادهای حسابرسی پرونده","Dossier audit events")}</h2>
            {audit.length ? <div className="mt-4 space-y-3">{audit.map((a,i)=><article key={`${a.at}-${i}`} className="border-s-2 border-teal-600 ps-4"><p className="font-semibold">{actionText(a.action)}</p><p className="mt-1 text-xs text-slate-500">{a.detail} · {t("کاربر","Actor")} #{a.actor_id}</p><p className="mt-1 text-xs text-slate-400">{a.at ? new Date(a.at).toLocaleString(fa?"fa-IR":"en-US") : ""}</p></article>)}</div> : <p className="mt-4 text-sm text-slate-500">{t("هنوز رویدادی ثبت نشده است.","No audit events recorded yet.")}</p>}
          </section>
        </section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-black">{t("سوابق بازبینی این پرونده","Dossier review records")}</h2>
          {reviews.length ? <div className="mt-4 grid gap-3 md:grid-cols-2">{reviews.map(r=><article key={r.id} className="rounded-xl border border-slate-100 p-4"><p className="font-bold">v{r.version} · {statusText(r.status)}</p><p className="mt-1 text-xs text-slate-500">{t("درخواست‌دهنده","Requester")} #{r.requested_by} · {t("بازبین","Reviewer")} #{r.reviewer_id}</p>{r.comment && <p className="mt-2 text-sm">{r.comment}</p>}<p className="mt-2 break-all font-mono text-[11px] text-slate-400">{r.sha256}</p></article>)}</div> : <p className="mt-4 text-sm text-slate-500">{t("بازبینی ثبت‌شده‌ای وجود ندارد.","No review records yet.")}</p>}
        </section>
      </>}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
      <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900">{t("این گردش‌کار برای مستندسازی و بازبینی داخلی است؛ جایگزین QMS اعتبارسنجی‌شده، امضای الکترونیکی قانونی یا تأیید رگولاتوری نیست.","This workflow supports internal documentation and peer review; it is not a validated QMS, legally binding e-signature or regulatory approval.")}</p>
    </div>
  </main>;
}

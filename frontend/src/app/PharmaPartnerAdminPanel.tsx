"use client";

import { useCallback, useEffect, useState } from "react";

type Props = { call: (path: string, init?: RequestInit) => Promise<any>; orgId: string; lang?: string };

const field = "w-full rounded-lg border border-slate-600 bg-[#0c182a] px-3 py-2 text-sm text-white";
const btn = "rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50";
const primary = btn + " bg-emerald-300 text-slate-950";
const secondary = btn + " border border-slate-500 text-slate-100";

export default function PharmaPartnerAdminPanel({ call, orgId, lang }: Props) {
  const fa = lang === "fa";
  const [dossiers, setDossiers] = useState<any[]>([]);
  const [dossierId, setDossierId] = useState("");
  const [files, setFiles] = useState<any[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [grants, setGrants] = useState<any[]>([]);
  const [email, setEmail] = useState("");
  const [days, setDays] = useState("7");
  const [selectedInvite, setSelectedInvite] = useState("");
  const [selectedFile, setSelectedFile] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    if (!orgId) return;
    setBusy(true); setError("");
    try {
      const [d, i] = await Promise.all([
        call(`/pharma/organizations/${encodeURIComponent(orgId)}/dossiers`),
        call(`/pharma/organizations/${encodeURIComponent(orgId)}/partner-invitations`),
      ]);
      const list = d.items || [];
      setDossiers(list);
      setInvitations(i.items || []);
      setDossierId((current: string) => current && list.some((x: any) => x.id === current) ? current : list[0]?.id || "");
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  }, [call, orgId]);

  const loadFiles = useCallback(async () => {
    if (!orgId || !dossierId) { setFiles([]); return; }
    try {
      const r = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/dossiers/${encodeURIComponent(dossierId)}/vault/files`);
      setFiles(r.items || []);
    } catch (e: any) { setFiles([]); setError(String(e?.message || e)); }
  }, [call, orgId, dossierId]);

  const loadGrants = useCallback(async () => {
    if (!orgId || !selectedInvite) { setGrants([]); return; }
    try {
      const result = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/partner-invitations/${encodeURIComponent(selectedInvite)}/grants`);
      setGrants(result.items || []);
    } catch (e: any) { setGrants([]); setError(String(e?.message || e)); }
  }, [call, orgId, selectedInvite]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { void loadFiles(); }, [loadFiles]);
  useEffect(() => { void loadGrants(); }, [loadGrants]);
  const create = async () => {
    setBusy(true); setError(""); setNotice("");
    try {
      const r = await call(`/pharma/organizations/${encodeURIComponent(orgId)}/partner-invitations`, {
        method: "POST", body: JSON.stringify({ email: email.trim().toLowerCase(), dossier_id: dossierId, expires_in_days: Number(days) }),
      });
      setEmail("");
      setNotice(fa ? `دعوت به ${r.email} ارسال شد.` : `Invitation sent to ${r.email}.`);
      await refresh();
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };

  const grant = async () => {
    if (!selectedInvite || !selectedFile) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await call(`/pharma/organizations/${encodeURIComponent(orgId)}/partner-invitations/${encodeURIComponent(selectedInvite)}/grants`, {
        method: "POST", body: JSON.stringify({ file_id: selectedFile }),
      });
      setNotice(fa ? "مجوز دسترسی به فایل ثبت شد." : "File access granted.");
      setSelectedFile("");
      await loadGrants();
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };

  const revokeGrant = async (grantId: string) => {
    if (!selectedInvite || !window.confirm(fa ? "مجوز این فایل لغو شود؟" : "Revoke access to this file?")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await call(`/pharma/organizations/${encodeURIComponent(orgId)}/partner-invitations/${encodeURIComponent(selectedInvite)}/grants/${encodeURIComponent(grantId)}`, { method: "DELETE" });
      setNotice(fa ? "مجوز این فایل لغو شد." : "File grant revoked.");
      await loadGrants();
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };
  const revoke = async (id: string) => {
    if (!window.confirm(fa ? "دعوت و تمام مجوزهای فایل آن لغو شود؟" : "Revoke this invitation and all its file grants?")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await call(`/pharma/organizations/${encodeURIComponent(orgId)}/partner-invitations/${encodeURIComponent(id)}/revoke`, { method: "POST" });
      setNotice(fa ? "دعوت و مجوزهای وابسته لغو شدند." : "Invitation and associated grants revoked.");
      await refresh();
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };

  const active = invitations.filter((x) => x.status === "accepted" && !x.revoked_at);
  const chosen = invitations.find((x) => x.id === selectedInvite);
  const filesForDossier = files.filter((x) => !x.is_deleted);

  return <section className="space-y-4">
    <div className="rounded-xl border border-cyan-500/25 bg-[#0c1a2c] p-4">
      <h4 className="font-bold text-cyan-200">{fa ? "دعوت شریک بیرونی" : "Invite an external partner"}</h4>
      <p className="mt-1 text-xs leading-5 text-slate-300">{fa ? "دعوت فقط به یک پرونده محدود می‌شود. پس از پذیرش دعوت، مدیر باید هر فایل را جداگانه مجاز کند. دعوت به‌تنهایی دسترسی به هیچ سندی ایجاد نمی‌کند." : "Each invitation is limited to one dossier. After acceptance, a manager must explicitly grant each file. An invitation alone does not expose any documents."}</p>
      <label className="mt-3 block text-sm">{fa ? "پرونده" : "Dossier"}
        <select className={field + " mt-1"} value={dossierId} onChange={(e) => setDossierId(e.target.value)}>
          <option value="">{fa ? "انتخاب پرونده" : "Select dossier"}</option>
          {dossiers.map((d: any) => <option key={d.id} value={d.id}>{d.title}</option>)}
        </select>
      </label>
      <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_120px_auto]">
        <input className={field} type="email" autoComplete="email" placeholder={fa ? "ایمیل شریک" : "Partner email"} value={email} onChange={(e) => setEmail(e.target.value)} />
        <select className={field} value={days} onChange={(e) => setDays(e.target.value)}>
          <option value="1">1 day</option><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option>
        </select>
        <button type="button" className={primary} disabled={busy || !dossierId || !email.includes("@")} onClick={() => void create()}>{fa ? "ارسال دعوت" : "Send invitation"}</button>
      </div>
    </div>

    <div className="rounded-xl border border-slate-600 bg-[#172743] p-4">
      <h4 className="font-bold text-emerald-200">{fa ? "اعطای مجوز فایل" : "Grant file access"}</h4>
      <p className="mt-1 text-xs text-slate-300">{fa ? "فقط دعوت پذیرفته‌شده قابل انتخاب است. اسناد محرمانه به تأیید مالک یا مدیر نیاز دارند." : "Only accepted invitations can receive grants. Confidential files require owner/admin approval."}</p>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <label className="text-sm">{fa ? "شریک پذیرفته‌شده" : "Accepted partner"}
          <select className={field + " mt-1"} value={selectedInvite} onChange={(e) => setSelectedInvite(e.target.value)}>
            <option value="">{fa ? "انتخاب شریک" : "Select partner"}</option>
            {active.map((x: any) => <option key={x.id} value={x.id}>{x.email} · {x.dossier_id.slice(0,8)}</option>)}
          </select>
        </label>
        <label className="text-sm">{fa ? "فایل پرونده انتخاب‌شده" : "File in selected dossier"}
          <select className={field + " mt-1"} value={selectedFile} onChange={(e) => setSelectedFile(e.target.value)}>
            <option value="">{fa ? "انتخاب فایل" : "Select file"}</option>
            {filesForDossier.map((x: any) => <option key={x.id} value={x.id}>{x.filename} · {x.confidentiality}</option>)}
          </select>
        </label>
      </div>
      {chosen && dossierId && chosen.dossier_id !== dossierId && <p className="mt-2 text-xs text-amber-200">{fa ? "پرونده دعوت با پرونده انتخاب‌شده مطابقت ندارد." : "Selected invitation belongs to a different dossier."}</p>}
      <button type="button" className={primary + " mt-3"} disabled={busy || !selectedInvite || !selectedFile || !chosen || chosen.dossier_id !== dossierId} onClick={() => void grant()}>{fa ? "اعطای مجوز فایل" : "Grant this file"}</button>
      {selectedInvite && <div className="mt-4 border-t border-slate-600 pt-3">
        <h5 className="text-sm font-semibold text-white">{fa ? "مجوزهای فایل این شریک" : "This partner's file grants"}</h5>
        {grants.length === 0 ? <p className="mt-2 text-xs text-slate-400">{fa ? "مجوزی ثبت نشده است." : "No file grants recorded."}</p> :
          <div className="mt-2 space-y-2">{grants.map((g: any) => <div key={g.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-600 p-2 text-xs">
            <div className="min-w-0"><p className="break-all font-medium text-white">{g.filename || g.file_id}</p><p className="text-slate-400">{g.confidentiality || "—"} · {g.status}</p></div>
            {g.status === "active" && <button type="button" className={secondary} disabled={busy} onClick={() => void revokeGrant(g.id)}>{fa ? "لغو مجوز فایل" : "Revoke file access"}</button>}
          </div>)}</div>}
      </div>}
      {filesForDossier.length === 0 && <p className="mt-2 text-xs text-slate-400">{fa ? "برای این پرونده فایلی در خزانه امن وجود ندارد." : "No files are currently uploaded to this dossier's private vault."}</p>}
    </div>

    <div className="rounded-xl border border-slate-600 bg-[#172743] p-4">
      <div className="flex items-center justify-between gap-2"><h4 className="font-bold text-white">{fa ? "فهرست دعوت‌ها" : "Invitation register"}</h4><button type="button" className={secondary} disabled={busy} onClick={() => void refresh()}>{fa ? "تازه‌سازی" : "Refresh"}</button></div>
      {invitations.length === 0 ? <p className="mt-3 text-xs text-slate-400">{fa ? "هنوز دعوتی ثبت نشده است." : "No invitations yet."}</p> :
        <div className="mt-3 space-y-2">{invitations.map((x: any) => <article key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-600 p-3 text-xs">
          <div className="min-w-0"><p className="break-all font-semibold text-white">{x.email}</p><p className="mt-1 text-slate-400">{x.status} · {fa ? "انقضا" : "Expires"}: {x.expires_at ? new Date(x.expires_at).toLocaleString() : "—"}</p></div>
          {x.status !== "revoked" && <button type="button" className={secondary} disabled={busy} onClick={() => void revoke(x.id)}>{fa ? "لغو دعوت" : "Revoke"}</button>}
        </article>)}</div>}
    </div>
    {notice && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-3 text-xs text-emerald-100">{notice}</p>}
    {error && <p role="alert" className="rounded-lg border border-amber-500/30 bg-amber-950/30 p-3 text-xs text-amber-100">{error}</p>}
  </section>;
}

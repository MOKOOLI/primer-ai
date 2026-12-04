"use client";

import { useCallback, useEffect, useState } from "react";

type Props = { call: (path: string, init?: RequestInit) => Promise<any>; lang?: string };

const card = "rounded-2xl border border-slate-700 bg-[#101f35] p-4 text-slate-100";
const button = "rounded-lg px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50";
const primary = button + " bg-emerald-300 text-slate-950 hover:bg-emerald-200";
const secondary = button + " border border-slate-600 text-slate-100 hover:bg-slate-800";

export default function PharmaPartnerPortal({ call, lang }: Props) {
  const fa = lang === "fa";
  const [items, setItems] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [inviteToken, setInviteToken] = useState("");

  const refresh = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const result = await call("/pharma/partner/vault/files");
      setItems(Array.isArray(result.items) ? result.items : []);
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally { setBusy(false); }
  }, [call]);

  useEffect(() => {
    const hash = window.location.hash;
    const match = hash.match(/(?:^#|&)partner-invite=([^&]+)/);
    if (!match) return;
    const token = decodeURIComponent(match[1]);
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    if (token.length < 32 || token.length > 256) { setError(fa ? "پیوند دعوت معتبر نیست." : "Invitation link is invalid."); return; }
    setInviteToken(token);
  }, [fa]);

  const accept = async () => {
    if (!inviteToken) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await call("/pharma/partner-invitations/accept", { method: "POST", body: JSON.stringify({ token: inviteToken }) });
      setInviteToken("");
      setNotice(fa ? "دعوت پذیرفته شد. فقط فایل‌هایی که صریحاً با شما به اشتراک گذاشته شده‌اند نمایش داده می‌شوند." : "Invitation accepted. Only files explicitly shared with you will appear.");
      await refresh();
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };

  const download = async (id: string) => {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await call(`/pharma/partner/vault/files/${encodeURIComponent(id)}/download`);
      if (!result?.url || typeof result.url !== "string" || !result.url.startsWith("https://")) throw new Error("A secure download URL was not returned.");
      window.open(result.url, "_blank", "noopener,noreferrer");
      setNotice(fa ? "پیوند دانلود امن با اعتبار ۱۲۰ ثانیه ایجاد شد." : "Secure download link created; it expires in 120 seconds.");
    } catch (e: any) { setError(String(e?.message || e)); }
    finally { setBusy(false); }
  };

  useEffect(() => { void refresh(); }, [refresh]);

  return <section className={card} aria-labelledby="pharma-partner-portal-title">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">BioAIFlow · Secure collaboration</p>
        <h2 id="pharma-partner-portal-title" className="mt-1 text-lg font-bold text-white">{fa ? "پورتال امن شرکای دارویی" : "Pharma Partner Portal"}</h2>
        <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-300">{fa ? "اسناد فقط در صورت دعوت معتبر و اعطای مجوز مشخص برای همان فایل قابل مشاهده‌اند. این حساب به فضای داخلی سازمان دسترسی عمومی ندارد." : "Documents appear only after a valid invitation and an explicit grant for that exact file. This account does not receive general access to the organization's workspace."}</p>
      </div>
      <button type="button" className={secondary} disabled={busy} onClick={() => void refresh()}>{fa ? "تازه‌سازی" : "Refresh"}</button>
    </div>

    {inviteToken && <div className="mt-4 rounded-xl border border-cyan-400/30 bg-cyan-950/30 p-3">
      <p className="text-sm font-semibold text-cyan-100">{fa ? "دعوت همکاری دریافت شد" : "Collaboration invitation received"}</p>
      <p className="mt-1 text-xs text-slate-300">{fa ? "برای پذیرش باید با همان ایمیل تأییدشده‌ای وارد شده باشید که دعوت به آن ارسال شده است." : "You must be signed in with the same verified email address that received the invitation."}</p>
      <button type="button" className={primary + " mt-3"} disabled={busy} onClick={() => void accept()}>{busy ? (fa ? "در حال بررسی…" : "Verifying…") : (fa ? "پذیرش دعوت" : "Accept invitation")}</button>
    </div>}

    {notice && <p role="status" className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-3 text-xs text-emerald-100">{notice}</p>}
    {error && <p role="alert" className="mt-3 rounded-lg border border-amber-500/30 bg-amber-950/30 p-3 text-xs text-amber-100">{error}</p>}

    <div className="mt-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{fa ? "اسناد به‌اشتراک‌گذاشته‌شده با من" : "Documents shared with me"}</h3>
        <span className="rounded-full border border-slate-600 px-2 py-1 text-xs tabular-nums">{items.length}</span>
      </div>
      {busy && !items.length && <p className="mt-3 text-xs text-slate-400">{fa ? "در حال دریافت فهرست مجاز…" : "Loading authorized documents…"}</p>}
      {!busy && !error && !items.length && <p className="mt-3 rounded-xl border border-dashed border-slate-600 p-4 text-xs leading-5 text-slate-400">{fa ? "هنوز سندی برای این حساب مجاز نشده است. پس از پذیرش دعوت و اشتراک‌گذاری فایل توسط مدیر سازمان، اسناد در این قسمت ظاهر می‌شوند." : "No documents have been granted to this account yet. Files will appear here after an invitation is accepted and an organization manager explicitly shares them."}</p>}
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {items.map((item: any) => <article key={item.id} className="rounded-xl border border-slate-700 bg-[#172943] p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-0 break-words text-sm font-semibold text-white">{item.filename}</p>
            <span className="shrink-0 rounded-full border border-cyan-500/30 px-2 py-0.5 text-[10px] text-cyan-200">{item.confidentiality}</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">{item.size_bytes ? (Number(item.size_bytes) / 1024 / 1024).toFixed(2) + " MB" : "—"} · SHA-256 <span className="font-mono">{String(item.sha256 || "").slice(0, 12)}…</span></p>
          <button type="button" className={primary + " mt-3 w-full"} disabled={busy} onClick={() => void download(item.id)}>{fa ? "دریافت امن سند" : "Secure download"}</button>
        </article>)}
      </div>
    </div>
    <p className="mt-4 border-t border-slate-700 pt-3 text-[10px] leading-5 text-slate-400">{fa ? "لینک دانلود موقت است. لغو مجوز، لینک‌هایی را که قبلاً صادر شده‌اند حداکثر پس از پایان اعتبار ۱۲۰ ثانیه‌ای بی‌اثر می‌کند. فایل‌های دریافت‌شده خارج از کنترل این سامانه‌اند." : "Download links are temporary. Revocation prevents new links immediately; previously issued links may remain usable until their 120-second expiry. Files already downloaded are outside this system's control."}</p>
  </section>;
}

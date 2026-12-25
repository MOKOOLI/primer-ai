"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { FormEvent } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";

export default function ResetPasswordPage() {
  const pathname = usePathname();
  const fa = pathname.startsWith("/fa/");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const value = params.get("token") || "";
    setToken(value);
    // Keep the one-time token in memory, not in the visible address bar/history.
    if (value) window.history.replaceState({}, "", window.location.pathname);
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setMessage(""); setError("");
    if (!token) { setError(fa ? "لینک بازیابی نامعتبر یا منقضی شده است." : "This reset link is invalid or expired."); return; }
    if (password !== confirm) { setError(fa ? "تکرار گذرواژه با گذرواژه جدید یکسان نیست." : "The passwords do not match."); return; }
    if (new TextEncoder().encode(password).length > 72) { setError(fa ? "گذرواژه نباید بیشتر از ۷۲ بایت باشد." : "Password must be no more than 72 bytes."); return; }
    setBusy(true);
    try {
      const response = await fetch(`${API}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, new_password: password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || (fa ? "تغییر گذرواژه انجام نشد." : "Password could not be changed."));
      setDone(true); setToken(""); setPassword(""); setConfirm("");
      setMessage(fa ? "گذرواژه با موفقیت تغییر کرد. اکنون می‌توانید وارد شوید." : "Your password has been changed. You can now sign in.");
    } catch (e: any) {
      setError(e?.message || (fa ? "خطای ارتباط با سرور." : "Could not reach the server."));
    } finally { setBusy(false); }
  };

  return (
    <main lang={fa ? "fa" : "en"} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900">
      <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-lg shadow-slate-900/5">
        <p className="text-sm font-bold tracking-wide text-emerald-700">BioAIFlow · Primer AI</p>
        <h1 className="mt-2 text-2xl font-extrabold">{fa ? "انتخاب گذرواژه جدید" : "Choose a new password"}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {fa ? "گذرواژه جدیدی با حداقل ۸ نویسه انتخاب کنید. لینک بازیابی فقط یک بار قابل استفاده است." : "Choose a new password with at least 8 characters. This reset link can only be used once."}
        </p>
        {!token && !done && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{fa ? "توکن بازیابی در دسترس نیست؛ لینک ایمیل را دوباره باز کنید یا درخواست جدید بدهید." : "The reset token is missing. Reopen the email link or request a new one."}</p>}
        {!done && <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block text-sm font-semibold">
            {fa ? "گذرواژه جدید" : "New password"}
            <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label className="block text-sm font-semibold">
            {fa ? "تکرار گذرواژه" : "Confirm password"}
            <input type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <button type="submit" disabled={busy || !token || password.length < 8 || !confirm}
            className="w-full rounded-xl bg-[#16233f] px-4 py-3 font-bold text-white transition hover:bg-[#22345c] disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? (fa ? "در حال ذخیره…" : "Saving…") : (fa ? "ثبت گذرواژه جدید" : "Save new password")}
          </button>
        </form>}
        {message && <p role="status" aria-live="polite" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm leading-6 text-emerald-800">{message}</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-700">{error}</p>}
        <Link href={fa ? "/fa/login" : "/login"} className="mt-6 inline-block text-sm font-semibold text-emerald-700 underline underline-offset-4">
          {fa ? "بازگشت به ورود" : "Back to sign in"}
        </Link>
      </section>
    </main>
  );
}

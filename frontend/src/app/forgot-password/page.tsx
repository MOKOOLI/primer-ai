"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";

export default function ForgotPasswordPage() {
  const [lang, setLang] = useState<"en" | "fa">("en");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("lang");
    if (saved === "fa") setLang("fa");
  }, []);

  const fa = lang === "fa";
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch(`${API}/auth/request-password-reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || (fa ? "ارسال ایمیل بازیابی انجام نشد." : "The recovery email could not be sent."));
      setMessage(fa
        ? "اگر این ایمیل در سامانه ثبت شده باشد، لینک بازیابی برای آن ارسال می‌شود. پوشه هرزنامه را هم بررسی کنید."
        : "If this email is registered, a password-reset link will be sent. Please also check your spam folder.");
    } catch (e: any) {
      setError(e?.message || (fa ? "خطای ارتباط با سرور." : "Could not reach the server."));
    } finally { setBusy(false); }
  };

  return (
    <main dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900">
      <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-lg shadow-slate-900/5">
        <div className="mb-6">
          <p className="text-sm font-bold tracking-wide text-emerald-700">BioAIFlow · Primer AI</p>
          <h1 className="mt-2 text-2xl font-extrabold">{fa ? "بازیابی گذرواژه" : "Reset your password"}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {fa ? "ایمیل حساب خود را وارد کنید تا لینک امن و یک‌بارمصرف بازیابی برایتان ارسال شود." : "Enter your account email and we’ll send you a secure, one-time password-reset link."}
          </p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold">
            {fa ? "آدرس ایمیل" : "Email address"}
            <input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              placeholder="name@example.com" />
          </label>
          <button type="submit" disabled={busy || !email.trim()}
            className="w-full rounded-xl bg-[#16233f] px-4 py-3 font-bold text-white transition hover:bg-[#22345c] disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? (fa ? "در حال ارسال…" : "Sending…") : (fa ? "ارسال لینک بازیابی" : "Send reset link")}
          </button>
        </form>
        {message && <p role="status" aria-live="polite" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm leading-6 text-emerald-800">{message}</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-700">{error}</p>}
        <Link href="/" className="mt-6 inline-block text-sm font-semibold text-emerald-700 underline underline-offset-4">
          {fa ? "بازگشت به صفحه ورود" : "Back to sign in"}
        </Link>
      </section>
    </main>
  );
}

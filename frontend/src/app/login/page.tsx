"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const handleGoogleCredential = useCallback(async (response: any) => {
    if (!response?.credential) { setError("پاسخ معتبر از Google دریافت نشد."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const res = await fetch(`${API}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "ورود با Google انجام نشد.");
      sessionStorage.setItem("token", data.access_token);
      if (data.refresh_token) sessionStorage.setItem("refresh_token", data.refresh_token);
      router.push("/");
    } catch (e: any) {
      setError(e?.message || "خطا در اتصال به Google.");
    } finally { setBusy(false); }
  }, [router]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleButtonRef.current) return;
    let active = true;
    const renderButton = () => {
      const google = (window as any).google;
      if (!active || !google?.accounts?.id || !googleButtonRef.current) return;
      google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleGoogleCredential, auto_select: false });
      google.accounts.id.renderButton(googleButtonRef.current, {
        theme: "outline", size: "large", shape: "rectangular",
        text: isLogin ? "signin_with" : "signup_with",
        logo_alignment: "left", width: 320, locale: "fa",
      });
    };
    const src = "https://accounts.google.com/gsi/client";
    const existing = document.querySelector('script[src="' + src + '"]') as HTMLScriptElement | null;
    if ((window as any).google?.accounts?.id) renderButton();
    else if (existing) existing.addEventListener("load", renderButton, { once: true });
    else {
      const script = document.createElement("script");
      script.src = src; script.async = true; script.defer = true; script.onload = renderButton;
      document.head.appendChild(script);
    }
    return () => { active = false; };
  }, [handleGoogleCredential, isLogin]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(""); setNotice(""); setBusy(true);
    try {
      if (isLogin) {
        const formData = new URLSearchParams();
        formData.append("username", email);
        formData.append("password", password);
        const res = await fetch(`${API}/login`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formData.toString(),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.detail || "ایمیل یا رمز عبور اشتباه است.");
        sessionStorage.setItem("token", data.access_token);
        if (data.refresh_token) sessionStorage.setItem("refresh_token", data.refresh_token);
        router.push("/");
      } else {
        const res = await fetch(`${API}/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.detail || "ثبت‌نام انجام نشد.");
        setNotice(data.message || "ثبت‌نام انجام شد. ایمیل خود را بررسی کنید.");
        setIsLogin(true);
      }
    } catch (e: any) {
      setError(e?.message || "خطا در ارتباط با سرور.");
    } finally { setBusy(false); }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans text-slate-800" dir="rtl">
      <div className="bg-white p-8 rounded-2xl shadow-xl shadow-slate-900/5 ring-1 ring-slate-200 w-full max-w-md">
        <p className="text-center text-sm font-bold text-emerald-700">BioAIFlow · Primer AI</p>
        <h1 className="text-2xl font-bold text-[#16233f] text-center mt-2 mb-6">
          {isLogin ? "ورود به پرایمر AI" : "ساخت حساب جدید"}
        </h1>

        <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-center text-xs text-slate-500 mb-3">ورود یا ثبت‌نام سریع با حساب Google</p>
          {GOOGLE_CLIENT_ID
            ? <div className="flex justify-center" ref={googleButtonRef} />
            : <p className="text-center text-xs text-amber-700">ورود با Google پس از تنظیم شناسه OAuth فعال می‌شود.</p>}
        </div>

        {error && <div role="alert" className="bg-red-50 text-red-700 p-3 rounded-xl mb-4 text-sm">{error}</div>}
        {notice && <div role="status" className="bg-emerald-50 text-emerald-800 p-3 rounded-xl mb-4 text-sm">{notice}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">ایمیل</label>
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none dir-ltr" required />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">رمز عبور</label>
            <input type="password" autoComplete={isLogin ? "current-password" : "new-password"} minLength={8}
              value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none dir-ltr" required />
          </div>
          {isLogin && <div className="text-left"><Link href="/forgot-password" className="text-sm font-semibold text-emerald-700 hover:underline">رمز عبور را فراموش کرده‌اید؟</Link></div>}
          <button type="submit" disabled={busy} className="w-full bg-[#16233f] hover:bg-[#22345c] disabled:opacity-50 text-white font-bold py-3 rounded-lg transition">
            {busy ? "لطفاً صبر کنید…" : isLogin ? "ورود" : "ثبت‌نام"}
          </button>
        </form>

        <p className="text-center mt-5 text-sm text-slate-600">
          {isLogin ? "حساب ندارید؟" : "قبلاً ثبت‌نام کرده‌اید؟"}
          <button type="button" onClick={() => { setIsLogin(!isLogin); setError(""); setNotice(""); }}
            className="text-emerald-700 font-bold mr-1 hover:underline">
            {isLogin ? "ثبت‌نام کنید" : "وارد شوید"}
          </button>
        </p>
        <Link href="/" className="block text-center mt-5 text-xs text-slate-500 hover:text-slate-800">بازگشت به سایت</Link>
      </div>
    </main>
  );
}

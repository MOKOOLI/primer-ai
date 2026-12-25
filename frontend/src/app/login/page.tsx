"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export default function Login() {
  const pathname = usePathname();
  const fa = pathname.startsWith("/fa/");
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const handleGoogleCredential = useCallback(async (response: any) => {
    if (!response?.credential) {
      setError(fa ? "پاسخ معتبر از Google دریافت نشد." : "Google did not return a valid credential.");
      return;
    }
    setBusy(true); setError(""); setNotice("");
    try {
      const res = await fetch(`${API}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || (fa ? "ورود با Google انجام نشد." : "Google sign-in failed."));
      sessionStorage.setItem("token", data.access_token);
      if (data.refresh_token) sessionStorage.setItem("refresh_token", data.refresh_token);
      router.push("/");
    } catch (e: any) {
      setError(e?.message || (fa ? "خطا در اتصال به Google." : "Could not connect to Google."));
    } finally { setBusy(false); }
  }, [fa, router]);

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
        logo_alignment: "left", width: 320, locale: fa ? "fa" : "en",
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
  }, [fa, handleGoogleCredential, isLogin]);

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
        if (!res.ok) throw new Error(data.detail || (fa ? "ایمیل یا رمز عبور اشتباه است." : "The email or password is incorrect."));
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
        if (!res.ok) throw new Error(data.detail || (fa ? "ثبت‌نام انجام نشد." : "Registration failed."));
        setNotice(data.message || (fa ? "ثبت‌نام انجام شد. ایمیل خود را بررسی کنید." : "Registration complete. Please check your email."));
        setIsLogin(true);
      }
    } catch (e: any) {
      setError(e?.message || (fa ? "خطا در ارتباط با سرور." : "Could not connect to the server."));
    } finally { setBusy(false); }
  };

  return (
    <main lang={fa ? "fa" : "en"} dir={fa ? "rtl" : "ltr"} className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans text-slate-800">
      <div className="bg-white p-8 rounded-2xl shadow-xl shadow-slate-900/5 ring-1 ring-slate-200 w-full max-w-md">
        <p className="text-center text-sm font-bold text-emerald-700">BioAIFlow</p>
        <h1 className="text-2xl font-bold text-[#16233f] text-center mt-2 mb-6">
          {isLogin ? (fa ? "ورود به BioAIFlow" : "Sign in to BioAIFlow") : (fa ? "ساخت حساب جدید" : "Create an account")}
        </h1>

        <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-center text-xs text-slate-500 mb-3">
            {fa ? "ورود یا ثبت‌نام سریع با حساب Google" : "Sign in or register quickly with Google"}
          </p>
          {GOOGLE_CLIENT_ID
            ? <div className="flex justify-center" ref={googleButtonRef} />
            : <p className="text-center text-xs text-amber-700">
                {fa ? "ورود با Google پس از تنظیم شناسه OAuth فعال می‌شود." : "Google sign-in will be available after the OAuth client ID is configured."}
              </p>}
        </div>

        {error && <div role="alert" className="bg-red-50 text-red-700 p-3 rounded-xl mb-4 text-sm">{error}</div>}
        {notice && <div role="status" className="bg-emerald-50 text-emerald-800 p-3 rounded-xl mb-4 text-sm">{notice}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold mb-1">{fa ? "ایمیل" : "Email"}</label>
            <input id="login-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" dir="ltr" required />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold mb-1">{fa ? "رمز عبور" : "Password"}</label>
            <input id="login-password" type="password" autoComplete={isLogin ? "current-password" : "new-password"} minLength={8}
              value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" dir="ltr" required />
          </div>
          {isLogin && <div className={fa ? "text-left" : "text-right"}>
            <Link href={fa ? "/fa/forgot-password" : "/forgot-password"} className="text-sm font-semibold text-emerald-700 hover:underline">
              {fa ? "گذرواژه را فراموش کرده‌اید؟" : "Forgot your password?"}
            </Link>
          </div>}
          <button type="submit" disabled={busy} className="w-full bg-[#16233f] hover:bg-[#22345c] disabled:opacity-50 text-white font-bold py-3 rounded-lg transition">
            {busy ? (fa ? "لطفاً صبر کنید…" : "Please wait…") : isLogin ? (fa ? "ورود" : "Sign in") : (fa ? "ثبت‌نام" : "Create account")}
          </button>
        </form>

        <p className="text-center mt-5 text-sm text-slate-600">
          {isLogin ? (fa ? "حساب ندارید؟" : "New to BioAIFlow?") : (fa ? "قبلاً ثبت‌نام کرده‌اید؟" : "Already have an account?")}
          <button type="button" onClick={() => { setIsLogin(!isLogin); setError(""); setNotice(""); }}
            className="text-emerald-700 font-bold ms-1 hover:underline">
            {isLogin ? (fa ? "ثبت‌نام کنید" : "Create an account") : (fa ? "وارد شوید" : "Sign in")}
          </button>
        </p>
        <Link href="/" className="block text-center mt-5 text-xs text-slate-500 hover:text-slate-800">
          {fa ? "بازگشت به سایت" : "Back to BioAIFlow"}
        </Link>
      </div>
    </main>
  );
}

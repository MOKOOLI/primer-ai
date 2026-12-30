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
  const [orcidBusy, setOrcidBusy] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const orcidExchangeStarted = useRef(false);
  const [busy, setBusy] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => { setHasSession(Boolean(sessionStorage.getItem("token"))); }, []);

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
        logo_alignment: "left", width: 140, locale: fa ? "fa" : "en",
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

  const startOrcidLogin = () => {
    if (!isLogin) {
      setNotice(fa
        ? "برای ساخت حساب جدید، ابتدا ثبت‌نام ایمیلی را انجام دهید و سپس ORCID را به حساب خود متصل کنید."
        : "For a new account, register with email first, then link your ORCID iD. ORCID sign-in works for already linked accounts.");
      return;
    }
    window.location.assign(`${API}/auth/orcid/login?lang=${fa ? "fa" : "en"}`);
  };

  const connectOrcid = async () => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      setNotice(fa ? "برای اتصال ORCID ابتدا با ایمیل یا Google وارد شوید." : "Sign in with email or Google first to link ORCID.");
      return;
    }
    setOrcidBusy(true); setError(""); setNotice("");
    try {
      const res = await fetch(`${API}/auth/orcid/start`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.authorization_url) throw new Error(data.detail || "ORCID linking is not configured.");
      window.location.assign(data.authorization_url);
    } catch (e: any) {
      setError(e?.message || (fa ? "اتصال ORCID انجام نشد." : "Could not start ORCID linking."));
      setOrcidBusy(false);
    }
  };

  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get("orcid");
    const messages: Record<string, string> = fa ? {
      linked: "شناسه ORCID با موفقیت به حساب شما متصل شد.",
      not_linked: "این شناسه هنوز به حسابی متصل نیست. ابتدا با ایمیل ثبت‌نام کنید و سپس ORCID را متصل کنید.",
      already_linked: "این شناسه ORCID به حساب دیگری متصل است.",
      account_has_other_orcid: "حساب شما از قبل به یک شناسه ORCID دیگر متصل است.",
      state_error: "درخواست ORCID منقضی یا نامعتبر است؛ دوباره تلاش کنید.",
      cancelled: "اتصال ORCID لغو شد.",
      not_configured: "اتصال ORCID هنوز پیکربندی نشده است.",
      invalid_identity: "شناسه دریافتی از ORCID معتبر نیست.",
      unavailable: "اتصال ORCID موقتاً در دسترس نیست."
    } : {
      linked: "Your ORCID iD was successfully linked.",
      not_linked: "This ORCID iD is not linked to an account yet. Register by email, then link it from your account.",
      already_linked: "This ORCID iD is already linked to another account.",
      account_has_other_orcid: "Your account is already linked to a different ORCID iD.",
      state_error: "The ORCID request expired or could not be verified. Try again.",
      cancelled: "ORCID linking was cancelled.",
      not_configured: "ORCID linking is not configured yet.",
      invalid_identity: "ORCID returned an invalid identifier.",
      unavailable: "ORCID linking is temporarily unavailable."
    };
    if (status && messages[status]) {
      setNotice(messages[status]);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [fa]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("orcid_login");
    if (!code || orcidExchangeStarted.current) return;
    orcidExchangeStarted.current = true;
    params.delete("orcid_login");
    const cleanUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : "");
    window.history.replaceState({}, "", cleanUrl);
    let active = true;
    setBusy(true);
    fetch(`${API}/auth/orcid/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
      cache: "no-store",
    }).then(async (res) => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "ORCID sign-in failed.");
      if (!active) return;
      sessionStorage.setItem("token", data.access_token);
      if (data.refresh_token) sessionStorage.setItem("refresh_token", data.refresh_token);
      router.push("/");
    }).catch((error: any) => {
      if (active) setError(error?.message || (fa ? "ورود با ORCID انجام نشد." : "ORCID sign-in failed."));
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [fa, router]);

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
            {fa ? "روش ورود یا ثبت‌نام دلخواهتان را انتخاب کنید" : "Choose your preferred sign-in or sign-up method"}
          </p>
          <div className="grid grid-cols-2 gap-2 items-stretch">
            <div className="min-w-0 flex items-center justify-center rounded-lg bg-white border border-slate-200 p-1">
              {GOOGLE_CLIENT_ID
                ? <div className="flex justify-center w-full" ref={googleButtonRef} />
                : <p className="text-center text-xs text-amber-700 p-2">
                    {fa ? "Google هنوز پیکربندی نشده" : "Google not configured"}
                  </p>}
            </div>
            <button type="button" onClick={startOrcidLogin} disabled={busy || orcidBusy}
              className="min-w-0 flex flex-col items-center justify-center gap-1 rounded-lg border border-[#a6ce39] bg-white px-2 py-2 text-sm font-semibold text-slate-700 hover:bg-[#f6faed] disabled:opacity-60">
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="inline-grid place-items-center w-6 h-6 rounded-full bg-[#a6ce39] text-white text-[10px] font-black">iD</span>
                <span>ORCID</span>
              </span>
              <span className="text-[10px] font-normal text-slate-500">{fa ? (isLogin ? "ورود با ORCID" : "ثبت‌نام با ایمیل، سپس اتصال") : (isLogin ? "Sign in with ORCID" : "Register by email, then link")}</span>
            </button>
          </div>
          <p className="text-center text-[11px] text-slate-500 mt-3">
            {fa ? "ورود مستقل برای شناسه‌های ORCID متصل‌شده فعال است. برای حساب جدید، ابتدا با ایمیل ثبت‌نام کنید." : "Standalone sign-in is available for already linked ORCID iDs. New users should register with email first."}
          </p>
        </div>

        {hasSession && <button type="button" onClick={connectOrcid} disabled={orcidBusy || busy}
          className="w-full border border-[#a6ce39] text-[#315b25] hover:bg-[#f4f9e9] disabled:opacity-50 font-semibold py-2.5 rounded-lg transition mt-3">
          {orcidBusy ? (fa ? "در حال اتصال به ORCID…" : "Connecting to ORCID…") : (fa ? "اتصال ORCID به حساب فعلی" : "Link ORCID to current account")}
        </button>}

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

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ResearchPageShell, SectionHeading, GlassCard } from "../components/ResearchPageShell";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type Message = { role: "user" | "assistant"; content: string };

export default function ResearchCopilotPage() {
  const pathname = usePathname();
  const fa = pathname.startsWith("/fa/");
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [context, setContext] = useState("");
  const [consent, setConsent] = useState(false);
  const [shareContext, setShareContext] = useState(false);
  const [languageChoice, setLanguageChoice] = useState<{ path: string; value: "fa" | "en" }>(() => ({ path: pathname, value: fa ? "fa" : "en" }));
  const language = languageChoice.path === pathname ? languageChoice.value : (fa ? "fa" : "en");
  const setLanguage = (value: string) => setLanguageChoice({ path: pathname, value: value === "fa" ? "fa" : "en" });
  const [token, setToken] = useState<string | null>(null);
  const [llmEnabled, setLlmEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [model, setModel] = useState("");

  useEffect(() => {
    Promise.resolve().then(() => setToken(sessionStorage.getItem("token")));
    fetch(API + "/config")
      .then(async response => {
        if (!response.ok) throw new Error("Could not read service configuration.");
        return response.json();
      })
      .then((config: { llm?: boolean }) => setLlmEnabled(Boolean(config.llm)))
      .catch(() => setLlmEnabled(false));
  }, []);

  async function send(text?: string) {
    const prompt = (text ?? question).trim();
    if (!prompt || busy) return;
    if (!token) { setError(fa ? "برای استفاده از دستیار ابتدا وارد حساب BioAIFlow شوید." : "Please sign in to your BioAIFlow account first."); return; }
    if (!consent) { setError(fa ? "برای ارسال پرسش به ارائه‌دهنده هوش مصنوعی باید رضایت خود را فعال کنید." : "Please consent before sending a question to the AI provider."); return; }
    if (llmEnabled === false) { setError(fa ? "اتصال مدل هوش مصنوعی روی سرور فعال نیست." : "The AI model provider is not enabled on the server."); return; }

    const next: Message[] = [...messages, { role: "user", content: prompt.slice(0, 2000) }];
    setMessages(next); setQuestion(""); setError(""); setBusy(true);
    try {
      const response = await fetch(API + "/ask-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages: next.slice(-12), lang: language, context: shareContext ? context.slice(0, 6000) : "", consent_ai: true, share_context: shareContext }),
      });
      const payload = await response.json().catch(() => ({})) as { reply?: string; model?: string; detail?: string };
      if (!response.ok) {
        if (response.status === 401) throw new Error(fa ? "نشست ورود معتبر نیست یا منقضی شده است. دوباره وارد شوید." : "Your session is invalid or expired. Please sign in again.");
        if (response.status === 429) throw new Error(fa ? "تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کنید." : "Too many requests. Please try again shortly.");
        throw new Error(payload.detail || (fa ? "پاسخ‌گویی دستیار موقتاً با خطا روبه‌رو شد." : "The assistant could not complete the request."));
      }
      setMessages(current => [...current, { role: "assistant", content: payload.reply || (fa ? "پاسخی دریافت نشد." : "No response was returned.") }]);
      setModel(payload.model || "");
    } catch (caught) {
      setMessages(current => current.slice(0, -1));
      setQuestion(prompt);
      setError(caught instanceof Error ? caught.message : (fa ? "خطای ناشناخته در ارتباط با دستیار." : "An unexpected assistant connection error occurred."));
    } finally { setBusy(false); }
  }

  return (
    <ResearchPageShell
      lang={fa ? "fa" : "en"}
      eyebrow={fa ? "دستیار هوشمند پژوهش دارویی" : "Pharmaceutical research copilot"}
      title={fa ? "دستیار پژوهش، متصل به BioAIFlow." : "A research copilot connected to BioAIFlow."}
      description={fa
        ? "برای بررسی هدف‌های دارویی، مکانیسم اثر، شواهد بالینی، داده‌های اُمیکس و طراحی پژوهش پرسش مطرح کنید. پاسخ‌گویی زنده فقط پس از فعال‌شدن ارائه‌دهنده هوش مصنوعی روی سرور ممکن است."
        : "Explore drug targets, mechanisms of action, clinical evidence, omics findings and research design. Live answers are available only when the AI provider is enabled on the server."}
      action={{ label: fa ? "باز کردن داده‌بانک دارویی" : "Open Pharma Data Bank", href: fa ? "/fa/research/pharma-data-bank" : "/research/pharma-data-bank" }}
    >
      <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/[.06] p-4 text-sm leading-6 text-cyan-50/80">
        <strong className="text-cyan-200">{fa ? "اتصال سرویس:" : "Service integration:"}</strong>{" "}
        {fa
          ? "پرسش‌ها از مسیر احراز هویت‌شده /ask-ai ارسال می‌شوند و پیش از ارسال، ورود به حساب و رضایت صریح لازم است. تاریخچه گفتگو فقط در نشست همین مرورگر نگهداری می‌شود."
          : "Questions use the authenticated /ask-ai endpoint and require an account session plus explicit consent before being sent to the AI provider. Conversation history is held in this browser session only."}
      </div>
      {llmEnabled === false && <div role="status" className="rounded-xl border border-amber-300/20 bg-amber-300/[.06] p-4 text-sm text-amber-100">
        {fa ? "ارائه‌دهنده هوش مصنوعی در پیکربندی فعلی سرور فعال نیست. رابط کاربری متصل است، اما تا زمان تکمیل تنظیمات سرور، پاسخ زنده در دسترس نیست." : "The server currently reports that its AI provider is not enabled. The interface is connected, but live answers are unavailable until server configuration is completed."}
      </div>}
      <section className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
        <div className="space-y-4">
          <SectionHeading kicker={fa ? "پیش از طرح پرسش" : "Before you ask"} title={fa ? "مبتنی بر شواهد، نه جایگزین اعتبارسنجی" : "Evidence-aware, not a substitute for validation"} />
          <GlassCard>
            <ul className="space-y-3 text-sm leading-6 text-slate-300">
              {[
                fa ? "موضوعات شامل هدف‌های دارویی، مکانیسم اثر، مسیرهای زیستی، اُمیکس، نشانگرهای زیستی و شواهد کارآزمایی بالینی است." : "Topics include drug targets, mechanisms of action, biological pathways, omics, biomarkers and clinical-trial evidence.",
                fa ? "دستیار باید عدم قطعیت را اعلام کند و نباید منبع، PMID یا داده ساختگی تولید کند." : "The assistant must state uncertainty and must not invent references, PMIDs or datasets.",
                fa ? "پیشنهادهای محاسباتی به بازبینی مستقل و اعتبارسنجی آزمایشگاهی یا بالینی نیاز دارند." : "Computational suggestions require independent and appropriate experimental or clinical validation.",
                fa ? "داده قابل شناسایی، محرمانه یا منتشرنشده را بدون مجوز ارسال نکنید." : "Do not submit identifiable, confidential or unpublished data unless you are authorized to share it.",
              ].map(item => <li key={item}>• {item}</li>)}
            </ul>
          </GlassCard>
          <GlassCard>
            <label htmlFor="copilot-language" className="text-xs font-bold text-slate-400">{fa ? "زبان پاسخ" : "Response language"}</label>
            <select id="copilot-language" value={language} onChange={event => setLanguage(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#06111d] px-4 py-3 text-sm text-white">
              <option value="fa">فارسی</option><option value="en">English</option>
            </select>
            <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-slate-300"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} className="mt-1 accent-cyan-300" />{fa ? "می‌دانم پرسش من برای پردازش به ارائه‌دهنده هوش مصنوعی ارسال می‌شود." : "I understand that my question will be sent to the AI provider for processing."}</label>
            <label className="mt-3 flex items-start gap-3 text-sm leading-6 text-slate-300"><input type="checkbox" checked={shareContext} onChange={event => setShareContext(event.target.checked)} className="mt-1 accent-cyan-300" />{fa ? "زمینه پژوهشی تکمیلی زیر نیز ارسال شود (اختیاری)." : "Also send the additional research context below (optional)."}</label>
            <textarea value={context} onChange={event => setContext(event.target.value)} maxLength={6000} rows={5} placeholder={fa ? "زمینه اختیاری: هدف، ترکیب، آزمون، نوع داده، گروه‌های کنترل..." : "Optional context: target, compound, assay, data type, controls..."} className="mt-3 w-full rounded-xl border border-white/10 bg-[#06111d] p-3 text-sm leading-6 text-white placeholder:text-slate-600" />
          </GlassCard>
        </div>
        <GlassCard className="flex min-h-[560px] flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div><p className="text-xs font-black uppercase tracking-[.18em] text-emerald-200">BioAIFlow Copilot</p><p className="mt-1 text-xs text-slate-500">{model ? `${fa ? "مدل" : "Model"}: ${model}` : (fa ? "دستیار پژوهش احراز هویت‌شده" : "Authenticated research endpoint")}</p></div>
            <button type="button" onClick={() => { setMessages([]); setError(""); setModel(""); }} className="rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/5">{fa ? "گفتگوی جدید" : "New conversation"}</button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto py-5" aria-live="polite">
            {messages.length === 0 && <div className="rounded-xl border border-white/10 bg-white/[.035] p-5 text-sm leading-7 text-slate-300">{fa ? "سلام! پرسش خود را درباره هدف دارویی، مکانیسم اثر، شواهد بالینی یا داده‌های اُمیکس مطرح کنید." : "Hello! Ask about a drug target, mechanism of action, clinical evidence or omics data."}</div>}
            {messages.map((message, index) => <div key={index} className={message.role === "user" ? "ms-8 rounded-2xl bg-cyan-300/10 p-4 text-sm leading-7 text-cyan-50" : "me-8 rounded-2xl border border-white/10 bg-white/[.04] p-4 text-sm leading-7 text-slate-200"}><p className="mb-1 text-[10px] font-black uppercase tracking-widest text-slate-500">{message.role === "user" ? (fa ? "شما" : "You") : "Copilot"}</p><p className="whitespace-pre-wrap">{message.content}</p></div>)}
            {busy && <p className="text-sm text-slate-400">{fa ? "در حال دریافت پاسخ..." : "Waiting for the assistant…"}</p>}
          </div>
          {error && <p role="alert" className="mb-3 rounded-lg border border-rose-300/20 bg-rose-300/[.06] p-3 text-sm text-rose-200">{error}</p>}
          {!token && <p className="mb-3 text-sm text-amber-200">{fa ? "برای ادامه ابتدا " : "Please "}<Link href={fa ? "/fa/login" : "/login"} className="underline underline-offset-4">{fa ? "وارد حساب کاربری" : "sign in"}</Link>{fa ? " شوید." : " to continue."}</p>}
          <div className="border-t border-white/10 pt-4">
            <textarea value={question} onChange={event => setQuestion(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} maxLength={2000} rows={3} placeholder={fa ? "پرسش پژوهشی خود را بنویسید..." : "Write your research question..."} className="w-full rounded-xl border border-white/10 bg-[#06111d] p-4 text-sm leading-7 text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/40" />
            <div className="mt-3 flex items-center justify-between gap-3"><span className="text-[11px] text-slate-500">{question.length}/2000 · {fa ? "Enter برای ارسال" : "Enter to send"}</span><button type="button" onClick={() => void send()} disabled={busy || !question.trim() || !consent || !token || llmEnabled === false} className="rounded-xl bg-gradient-to-r from-cyan-300 to-emerald-300 px-5 py-3 text-sm font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">{busy ? (fa ? "در حال ارسال..." : "Sending…") : (fa ? "ارسال پرسش ↗" : "Send question ↗")}</button></div>
          </div>
        </GlassCard>
      </section>
      <div className="flex flex-wrap gap-3"><Link href={fa ? "/fa/pharma/workspace" : "/workspace"} className="rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-300">{fa ? "فضای کاری دارویی" : "Open Workspace"}</Link><Link href={fa ? "/fa/orders" : "/orders"} className="rounded-xl bg-white px-5 py-3 text-sm font-black text-slate-950">{fa ? "درخواست بررسی تخصصی" : "Request expert review"}</Link></div>
    </ResearchPageShell>
  );
}

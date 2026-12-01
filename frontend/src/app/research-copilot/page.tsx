"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ResearchPageShell, SectionHeading, GlassCard } from "../components/ResearchPageShell";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
type Message = { role: "user" | "assistant"; content: string };

export default function Page() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [context, setContext] = useState("");
  const [consent, setConsent] = useState(false);
  const [shareContext, setShareContext] = useState(false);
  const [language, setLanguage] = useState("fa");
  const [token, setToken] = useState<string | null>(null);
  const [llmEnabled, setLlmEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [model, setModel] = useState("");

  useEffect(() => {
    Promise.resolve().then(() => setToken(sessionStorage.getItem("token")));
    fetch(API + "/config")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not read service configuration.");
        return response.json();
      })
      .then((config: { llm?: boolean }) => setLlmEnabled(Boolean(config.llm)))
      .catch(() => setLlmEnabled(false));
  }, []);

  async function send(text?: string) {
    const prompt = (text ?? question).trim();
    if (!prompt || busy) return;
    if (!token) { setError("برای استفاده از دستیار، ابتدا در حساب BioAIFlow وارد شوید."); return; }
    if (!consent) { setError("برای ارسال پرسش به Anthropic باید رضایت خود را فعال کنید."); return; }
    if (llmEnabled === false) { setError("اتصال مدل هوش مصنوعی روی سرور فعال نیست."); return; }

    const next: Message[] = [...messages, { role: "user", content: prompt.slice(0, 2000) }];
    setMessages(next);
    setQuestion("");
    setError("");
    setBusy(true);
    try {
      const response = await fetch(API + "/ask-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          messages: next.slice(-12),
          lang: language,
          context: shareContext ? context.slice(0, 6000) : "",
          consent_ai: true,
          share_context: shareContext,
        }),
      });
      const payload = await response.json().catch(() => ({})) as { reply?: string; model?: string; detail?: string };
      if (!response.ok) {
        if (response.status === 401) throw new Error("نشست ورود معتبر نیست یا منقضی شده است. دوباره وارد حساب شوید.");
        if (response.status === 429) throw new Error("تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کنید.");
        throw new Error(payload.detail || "پاسخ‌گویی دستیار موقتاً با خطا روبه‌رو شد.");
      }
      setMessages((current) => [...current, { role: "assistant", content: payload.reply || "پاسخی دریافت نشد." }]);
      setModel(payload.model || "");
    } catch (e) {
      setMessages((current) => current.slice(0, -1));
      setQuestion(prompt);
      setError(e instanceof Error ? e.message : "خطای ناشناخته در ارتباط با دستیار.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ResearchPageShell
      eyebrow="Evidence-aware research copilot"
      title="A real research assistant, connected to BioAIFlow."
      description="Ask molecular-biology and bioinformatics questions through the platform's authenticated AI endpoint. The assistant explains methods, interprets platform outputs and flags what needs experimental verification."
      action={{ label: "Open research tools", href: "/?tool=design" }}
    >
      <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/[.06] p-4 text-sm leading-6 text-cyan-50/80">
        <strong className="text-cyan-200">Live service integration:</strong> requests use the BioAIFlow /ask-ai endpoint and require an account session plus explicit consent before questions are sent to Anthropic. Conversation history is held in this browser session only; it is not saved as a cloud project.
      </div>
      {llmEnabled === false && <div role="status" className="rounded-xl border border-amber-300/20 bg-amber-300/[.06] p-4 text-sm text-amber-100">The server currently reports that its AI provider is not enabled. The interface is connected, but live answers are unavailable until the server configuration is completed.</div>}
      <section className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
        <div className="space-y-4">
          <SectionHeading kicker="Before you ask" title="Research-aware, not a substitute for validation" />
          <GlassCard>
            <ul className="space-y-3 text-sm leading-6 text-slate-300">
              <li>• Topics include PCR, primer design, RT-qPCR, MIQE, cloning, Gibson and CRISPR interpretation.</li>
              <li>• The assistant must state uncertainty and must not invent references, PMIDs or sequences.</li>
              <li>• Computational suggestions require independent and experimental validation.</li>
              <li>• Do not submit identifiable, confidential or unpublished data unless you are authorized to share it.</li>
            </ul>
          </GlassCard>
          <GlassCard>
            <label htmlFor="copilot-language" className="text-xs font-bold text-slate-400">Response language</label>
            <select id="copilot-language" value={language} onChange={(e) => setLanguage(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#06111d] px-4 py-3 text-sm text-white">
              <option value="fa">فارسی</option><option value="en">English</option>
            </select>
            <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-slate-300">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 accent-cyan-300" />
              I understand that my question will be sent to Anthropic for processing.
            </label>
            <label className="mt-3 flex items-start gap-3 text-sm leading-6 text-slate-300">
              <input type="checkbox" checked={shareContext} onChange={(e) => setShareContext(e.target.checked)} className="mt-1 accent-cyan-300" />
              Also send the additional research context below (optional).
            </label>
            <textarea value={context} onChange={(e) => setContext(e.target.value)} maxLength={6000} rows={5} placeholder="Optional context: organism, target, assay, data type, controls..." className="mt-3 w-full rounded-xl border border-white/10 bg-[#06111d] p-3 text-sm leading-6 text-white placeholder:text-slate-600" />
          </GlassCard>
        </div>
        <GlassCard className="flex min-h-[560px] flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div><p className="text-xs font-black uppercase tracking-[.18em] text-emerald-200">BioAIFlow Copilot</p><p className="mt-1 text-xs text-slate-500">{model ? `Model: ${model}` : "Authenticated AI endpoint"}</p></div>
            <button type="button" onClick={() => { setMessages([]); setError(""); setModel(""); }} className="rounded-lg border border-white/10 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/5">New conversation</button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto py-5" aria-live="polite">
            {messages.length === 0 && <div className="rounded-xl border border-white/10 bg-white/[.035] p-5 text-sm leading-7 text-slate-300">سلام! سؤال پژوهشی خود را مطرح کنید. برای شروع می‌توانید درباره کنترل‌های RT-qPCR، طراحی پرایمر یا ارزیابی اختصاصیت CRISPR بپرسید.</div>}
            {messages.map((message, index) => <div key={index} className={message.role === "user" ? "ms-8 rounded-2xl bg-cyan-300/10 p-4 text-sm leading-7 text-cyan-50" : "me-8 rounded-2xl border border-white/10 bg-white/[.04] p-4 text-sm leading-7 text-slate-200"}><p className="mb-1 text-[10px] font-black uppercase tracking-widest text-slate-500">{message.role === "user" ? "You" : "Copilot"}</p><p className="whitespace-pre-wrap">{message.content}</p></div>)}
            {busy && <p className="text-sm text-slate-400">در حال دریافت پاسخ از دستیار…</p>}
          </div>
          {error && <p role="alert" className="mb-3 rounded-lg border border-rose-300/20 bg-rose-300/[.06] p-3 text-sm text-rose-200">{error}</p>}
          {!token && <p className="mb-3 text-sm text-amber-200">برای ادامه ابتدا <Link href="/?tool=design" className="underline underline-offset-4">وارد حساب کاربری</Link> شوید.</p>}
          <div className="border-t border-white/10 pt-4">
            <textarea value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} maxLength={2000} rows={3} placeholder="سؤال علمی خود را بنویسید…" className="w-full rounded-xl border border-white/10 bg-[#06111d] p-4 text-sm leading-7 text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/40" />
            <div className="mt-3 flex items-center justify-between gap-3"><span className="text-[11px] text-slate-500">{question.length}/2000 · Enter to send</span><button type="button" onClick={() => void send()} disabled={busy || !question.trim() || !consent || !token || llmEnabled === false} className="rounded-xl bg-gradient-to-r from-cyan-300 to-emerald-300 px-5 py-3 text-sm font-black text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "در حال ارسال…" : "ارسال پرسش ↗"}</button></div>
          </div>
        </GlassCard>
      </section>
      <div className="flex flex-wrap gap-3"><Link href="/workspace" className="rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-slate-300">Open Workspace</Link><Link href="/orders" className="rounded-xl bg-white px-5 py-3 text-sm font-black text-slate-950">Request expert review</Link></div>
    </ResearchPageShell>
  );
}

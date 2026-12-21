"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { buildPeerReviewMarkdown, buildPeerReviewCsv } from "./peer-review-export.mjs";

type Language = "en" | "fa";
type Review = { id: string; title: string; scope: string; status: string; created_at: string; updated_at: string };
type ReviewEvent = { id: string; event_type: string; content: string; section_ref: string; severity: string; status_after: string; created_at: string };

function downloadReviewExport(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType + ";charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const copy = {
  en: {
    title: "Peer review tracker", subtitle: "Keep review comments, author responses and decisions together in one project record.",
    project: "Research project", choose: "Choose a project", noToken: "Sign in to use persistent review records.",
    create: "New review cycle", reviewTitle: "Review title", scope: "Review scope", createButton: "Create review",
    cycles: "Review cycles", noCycles: "No review cycles yet.", history: "Review history", noEvents: "No events yet.",
    type: "Entry type", comment: "Reviewer comment", response: "Author response", decision: "Decision",
    content: "Comment or response", section: "Section reference (optional)", severity: "Severity",
    low: "Low", medium: "Medium", high: "High", decisionValue: "Decision outcome",
    revision: "Revision required", accepted: "Accepted", closed: "Closed", add: "Add to history",
    loading: "Loading…", saving: "Saving…", failed: "Could not load or save review data.", loadMore: "Load more history", showing: "Showing", of: "of",
    status: "Status", open: "Open", responded: "Author responded", revision_required: "Revision required",
    acceptedStatus: "Accepted", closedStatus: "Closed", created: "Review cycle created.", exportMarkdown: "Export loaded review report", exportCsv: "Export loaded CSV",
    note: "Single-account project log only. This does not invite external reviewers, enforce reviewer/author roles, provide blind review or certify scientific quality. Do not enter patient identifiers or confidential material."
  },
  fa: {
    title: "مدیریت داوری و بازبینی علمی", subtitle: "دیدگاه‌های داور، پاسخ نویسنده و تصمیم‌ها را در یک پرونده پژوهشی نگهداری کنید.",
    project: "پروژه پژوهشی", choose: "انتخاب پروژه", noToken: "برای ذخیره پایدار سوابق، وارد حساب شوید.",
    create: "چرخه بازبینی جدید", reviewTitle: "عنوان بازبینی", scope: "دامنه بازبینی", createButton: "ایجاد چرخه",
    cycles: "چرخه‌های بازبینی", noCycles: "هنوز چرخه‌ای ثبت نشده است.", history: "تاریخچه بازبینی", noEvents: "هنوز رویدادی ثبت نشده است.",
    type: "نوع رویداد", comment: "نظر داور", response: "پاسخ نویسنده", decision: "تصمیم نهایی",
    content: "متن نظر یا پاسخ", section: "بخش مرتبط (اختیاری)", severity: "شدت",
    low: "کم", medium: "متوسط", high: "زیاد", decisionValue: "نتیجه تصمیم",
    revision: "نیازمند اصلاح", accepted: "پذیرفته شد", closed: "بسته شد", add: "ثبت در تاریخچه",
    loading: "در حال بارگذاری…", saving: "در حال ذخیره…", failed: "دریافت یا ذخیره اطلاعات بازبینی ناموفق بود.", loadMore: "نمایش ادامه تاریخچه", showing: "نمایش", of: "از",
    status: "وضعیت", open: "باز", responded: "پاسخ نویسنده", revision_required: "نیازمند اصلاح",
    acceptedStatus: "پذیرفته‌شده", closedStatus: "بسته‌شده", created: "چرخه بازبینی ایجاد شد.", exportMarkdown: "خروجی گزارش بارگذاری‌شده", exportCsv: "خروجی CSV بارگذاری‌شده",
    note: "این ابزار فقط دفتر ثبت بازبینی در پروژه یک حساب کاربری است؛ داور خارجی دعوت نمی‌کند، نقش‌های داور و نویسنده را اعمال نمی‌کند، داوری دوسوکور یا تأیید علمی رسمی نیست. اطلاعات بیمار یا محرمانه وارد نکنید."
  }
} as const;

export function PeerReviewTracker({ language = "en" }: { language?: Language }) {
  const fa = language === "fa";
  const t = copy[language];
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
  const [token, setToken] = useState("");
  const [projects, setProjects] = useState<Array<{ id: number; title: string }>>([]);
  const [projectId, setProjectId] = useState("");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selected, setSelected] = useState("");
  const [events, setEvents] = useState<ReviewEvent[]>([]);
  const [totalEvents, setTotalEvents] = useState(0);
  const [hasMoreEvents, setHasMoreEvents] = useState(false);
  const [loadingMoreEvents, setLoadingMoreEvents] = useState(false);
  const detailRequestId = useRef(0);
  const projectRequestId = useRef(0);
  const [title, setTitle] = useState("");
  const [scope, setScope] = useState("");
  const [eventType, setEventType] = useState<"reviewer_comment" | "author_response" | "decision">("reviewer_comment");
  const [content, setContent] = useState("");
  const [section, setSection] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [decision, setDecision] = useState("revision_required");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const base = projectId ? apiBase + "/bio/projects/" + Number(projectId) + "/research-core" : "";
  const headers = useCallback(() => ({ Authorization: "Bearer " + token, "Content-Type": "application/json" }), [token]);

  useEffect(() => {
    let cancelled = false;
    const initialize = async () => {
      await Promise.resolve();
      if (cancelled) return;
      const saved = window.sessionStorage.getItem("token") || "";
      setToken(saved);
      if (!saved) return;
      fetch(apiBase + "/bio/projects", { headers: { Authorization: "Bearer " + saved } })
      .then(async (response) => {
        if (!response.ok) throw new Error("projects");
        return response.json() as Promise<{ projects?: Array<{ id: number; title: string }> }>;
      })
      .then((data) => { if (!cancelled) setProjects(Array.isArray(data.projects) ? data.projects : []); })
        .catch(() => { if (!cancelled) setMessage(t.failed); });
    };
    void initialize();
    return () => { cancelled = true; };
  }, [apiBase, t.failed]);

  const loadReviews = useCallback(async (targetProjectId: string) => {
    const requestId = ++projectRequestId.current;
    if (!token || !targetProjectId) return;
    await Promise.resolve();
    setLoading(true);
    try {
      const projectBase = apiBase + "/bio/projects/" + Number(targetProjectId) + "/research-core";
      const response = await fetch(projectBase + "/reviews?limit=100&offset=0", { headers: headers() });
      if (!response.ok) throw new Error("reviews");
      const data = await response.json() as { items?: Review[] };
      if (requestId !== projectRequestId.current) return;
      setReviews(data.items || []);
      if (selected && !(data.items || []).some((item) => item.id === selected)) {
        setSelected("");
        setEvents([]);
        setTotalEvents(0);
        setHasMoreEvents(false);
      }
    } catch {
      if (requestId === projectRequestId.current) setMessage(t.failed);
    } finally {
      if (requestId === projectRequestId.current) setLoading(false);
    }
  }, [token, apiBase, headers, selected, t.failed]);

  const loadDetail = async (id: string) => {
    const requestId = ++detailRequestId.current;
    setSelected(id);
    setEvents([]);
    setTotalEvents(0);
    setHasMoreEvents(false);
    setLoadingMoreEvents(false);
    if (!id) return;
    setLoading(true);
    try {
      const response = await fetch(base + "/reviews/" + encodeURIComponent(id) + "?limit=200&offset=0", { headers: headers() });
      if (!response.ok) throw new Error("detail");
      const data = await response.json() as { events?: ReviewEvent[]; total_events?: number; has_more?: boolean };
      if (requestId !== detailRequestId.current) return;
      const loaded = data.events || [];
      setEvents(loaded);
      setTotalEvents(Number(data.total_events ?? loaded.length));
      setHasMoreEvents(Boolean(data.has_more));
    } catch {
      if (requestId === detailRequestId.current) setMessage(t.failed);
    } finally {
      if (requestId === detailRequestId.current) setLoading(false);
    }
  };

  const loadMoreEvents = async () => {
    const reviewId = selected;
    const requestId = detailRequestId.current;
    if (!reviewId || !hasMoreEvents || loadingMoreEvents) return;
    setLoadingMoreEvents(true);
    try {
      const response = await fetch(base + "/reviews/" + encodeURIComponent(reviewId) + "?limit=200&offset=" + events.length, { headers: headers() });
      if (!response.ok) throw new Error("more-events");
      const data = await response.json() as { events?: ReviewEvent[]; total_events?: number; has_more?: boolean };
      if (requestId !== detailRequestId.current) return;
      const next = data.events || [];
      setEvents((current) => current.concat(next.filter((item) => !current.some((existing) => existing.id === item.id))));
      setTotalEvents(Number(data.total_events ?? events.length + next.length));
      setHasMoreEvents(Boolean(data.has_more));
    } catch {
      if (requestId === detailRequestId.current) setMessage(t.failed);
    } finally {
      if (requestId === detailRequestId.current) setLoadingMoreEvents(false);
    }
  };

  const createReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim() || !projectId) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(base + "/reviews", { method: "POST", headers: headers(), body: JSON.stringify({ title: title.trim(), scope: scope.trim() }) });
      if (!response.ok) throw new Error("create");
      const data = await response.json() as { id: string };
      setTitle(""); setScope(""); setMessage(t.created);
      await loadReviews(projectId);
      await loadDetail(data.id);
    } catch {
      setMessage(t.failed);
    } finally {
      setBusy(false);
    }
  };

  const appendEvent = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !content.trim()) return;
    setBusy(true); setMessage("");
    try {
      const payload: Record<string, string> = { event_type: eventType, content: content.trim() };
      if (eventType === "reviewer_comment") {
        if (section.trim()) payload.section_ref = section.trim();
        payload.severity = severity;
      }
      if (eventType === "decision") payload.decision = decision;
      const response = await fetch(base + "/reviews/" + encodeURIComponent(selected) + "/events", { method: "POST", headers: headers(), body: JSON.stringify(payload) });
      if (!response.ok) throw new Error("append");
      setContent(""); setSection("");
      await loadReviews(projectId);
      await loadDetail(selected);
    } catch {
      setMessage(t.failed);
    } finally {
      setBusy(false);
    }
  };

  const statusLabel = (status: string) => status === "responded" ? t.responded : status === "revision_required" ? t.revision_required : status === "accepted" ? t.acceptedStatus : status === "closed" ? t.closedStatus : t.open;
  const selectedReview = reviews.find((item) => item.id === selected);
  const exportReview = (format: "markdown" | "csv") => {
    if (!selectedReview) return;
    const stamp = new Date().toISOString().slice(0, 10);
    const safeTitle = selectedReview.title.trim().replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "review";
    if (format === "markdown") {
      downloadReviewExport(`${safeTitle}-review-${stamp}.md`, buildPeerReviewMarkdown(selectedReview, events, language), "text/markdown");
    } else {
      downloadReviewExport(`${safeTitle}-review-${stamp}.csv`, buildPeerReviewCsv(selectedReview, events), "text/csv");
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-7" dir={fa ? "rtl" : "ltr"}>
      <div className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-700">RESEARCH QUALITY WORKFLOW</p>
        <h2 className="mt-2 text-2xl font-extrabold text-slate-900">{t.title}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{t.subtitle}</p>
      </div>
      {!token ? <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{t.noToken}</p> : (
        <div className="space-y-5">
          <label className="block text-sm font-semibold text-slate-700">{t.project}
            <select value={projectId} onChange={(e) => { const nextProjectId = e.target.value; projectRequestId.current += 1; detailRequestId.current += 1; setLoadingMoreEvents(false); setProjectId(nextProjectId); setSelected(""); setEvents([]); setTotalEvents(0); setHasMoreEvents(false); setReviews([]); if (nextProjectId) void loadReviews(nextProjectId); }} className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm">
              <option value="">{t.choose}</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
            </select>
          </label>
          {projectId && <>
            <form onSubmit={createReview} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
              <h3 className="font-bold text-slate-900 md:col-span-2">{t.create}</h3>
              <input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.reviewTitle} className="rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm" />
              <textarea maxLength={4000} value={scope} onChange={(e) => setScope(e.target.value)} placeholder={t.scope} className="min-h-12 rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm" />
              <button disabled={busy} className="rounded-xl bg-[#102b3b] px-4 py-3 text-sm font-bold text-white disabled:opacity-50 md:col-span-2">{busy ? t.saving : t.createButton}</button>
            </form>
            <div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
              <div className="rounded-2xl border border-slate-200 p-4">
                <h3 className="mb-3 font-bold text-slate-900">{t.cycles}</h3>
                {loading && <p className="text-xs text-slate-500">{t.loading}</p>}
                {!reviews.length && !loading && <p className="text-sm text-slate-500">{t.noCycles}</p>}
                <div className="space-y-2">
                  {reviews.map((review) => <button type="button" key={review.id} onClick={() => void loadDetail(review.id)} className={"w-full rounded-xl border p-3 text-start transition " + (selected === review.id ? "border-emerald-400 bg-emerald-50" : "border-slate-200 hover:bg-slate-50")}>
                    <span className="block text-sm font-bold text-slate-900">{review.title}</span>
                    <span className="mt-1 block text-xs text-slate-500">{t.status}: {statusLabel(review.status)}</span>
                  </button>)}
                </div>
              </div>
              <div className="space-y-4 rounded-2xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-bold text-slate-900">{t.history}</h3>{selectedReview && <div className="flex flex-wrap gap-2"><button type="button" onClick={() => exportReview("markdown")} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">{t.exportMarkdown}</button><button type="button" onClick={() => exportReview("csv")} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">{t.exportCsv}</button></div>}</div>
                {!selected && <p className="text-sm text-slate-500">{t.noEvents}</p>}
                {selected && <>
                  <div className="space-y-3">
                    {events.map((item) => <article key={item.id} className="rounded-xl bg-slate-50 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-emerald-800">{item.event_type.replaceAll("_", " ")}</span>
                        <span className="text-[11px] text-slate-500">{new Date(item.created_at).toLocaleString(fa ? "fa-IR" : "en-US")}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">{item.content}</p>
                      {(item.section_ref || item.severity) && <p className="mt-2 text-xs text-slate-500">{[item.section_ref, item.severity].filter(Boolean).join(" · ")}</p>}
                      <p className="mt-2 text-xs text-slate-500">{t.status}: {statusLabel(item.status_after)}</p>
                    </article>)}
                    {!events.length && <p className="text-sm text-slate-500">{t.noEvents}</p>}
                    {totalEvents > 0 && <p className="text-xs text-slate-500">{t.showing} {events.length} {t.of} {totalEvents}</p>}
                    {hasMoreEvents && <button type="button" onClick={() => void loadMoreEvents()} disabled={loadingMoreEvents || loading} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{loadingMoreEvents ? t.loading : t.loadMore}</button>}
                  </div>
                  <form onSubmit={appendEvent} className="space-y-3 border-t border-slate-200 pt-4">
                    <h4 className="font-semibold text-slate-900">{t.add}</h4>
                    <select value={eventType} onChange={(e) => setEventType(e.target.value as typeof eventType)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm">
                      <option value="reviewer_comment">{t.comment}</option><option value="author_response">{t.response}</option><option value="decision">{t.decision}</option>
                    </select>
                    <textarea required maxLength={8000} value={content} onChange={(e) => setContent(e.target.value)} placeholder={t.content} className="min-h-24 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm" />
                    {eventType === "reviewer_comment" && <div className="grid gap-3 sm:grid-cols-2">
                      <input maxLength={200} value={section} onChange={(e) => setSection(e.target.value)} placeholder={t.section} className="rounded-xl border border-slate-300 px-3 py-3 text-sm" />
                      <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm"><option value="low">{t.low}</option><option value="medium">{t.medium}</option><option value="high">{t.high}</option></select>
                    </div>}
                    {eventType === "decision" && <label className="block text-sm font-semibold text-slate-700">{t.decisionValue}
                      <select value={decision} onChange={(e) => setDecision(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm"><option value="revision_required">{t.revision}</option><option value="accepted">{t.accepted}</option><option value="closed">{t.closed}</option></select>
                    </label>}
                    <button disabled={busy || ["accepted","closed"].includes(reviews.find((item) => item.id === selected)?.status || "")} className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? t.saving : t.add}</button>
                  </form>
                </>}
              </div>
            </div>
          </>}
        </div>
      )}
      {message && <p role="status" className="mt-4 rounded-xl bg-slate-100 p-3 text-sm text-slate-700">{message}</p>}
      <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">{t.note}</p>
    </section>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { serializeCsv } from "./order-csv.mjs";

const API = process.env.NEXT_PUBLIC_API_URL || "https://primer-ai.onrender.com";
const statuses = [
  ["received", "دریافت‌شده"], ["under_review", "در حال بررسی"], ["needs_information", "نیازمند اطلاعات"],
  ["quoted", "قیمت اعلام‌شده"], ["awaiting_payment", "در انتظار پرداخت"], ["paid", "پرداخت‌شده"],
  ["in_progress", "در حال انجام"], ["quality_review", "کنترل کیفیت"], ["delivered", "تحویل‌شده"],
  ["completed", "تکمیل‌شده"], ["cancelled", "لغوشده"],
] as const;

type Order = {
  id: number; order_code: string; full_name: string; email: string; phone: string;
  institution: string; project_title: string; discipline: string; service_groups: string[];
  services: string[]; project_summary: string; data_type: string; sample_size: string;
  methods_software: string; deliverables: string[]; deadline: string; budget_range: string;
  target_journal: string; file_link: string; additional_notes: string; status: string;
  created_at: string; quote?: { amount_toman: number; note: string; expires_at: string } | null;
  payment?: { status: string; ref_id: string } | null;
};

const label = (s: string) => statuses.find(([key]) => key === s)?.[1] || s;
const toman = (n: number) => new Intl.NumberFormat("fa-IR").format(n) + " تومان";
const deadlineLabel = (v: string) => ({
  flexible: "شناور / قابل مذاکره", "1_week": "حداکثر یک هفته",
  "2_weeks": "حداکثر دو هفته", "1_month": "حداکثر یک ماه", urgent: "فوری؛ نیازمند بررسی",
}[v] || "—");
const subscribeToToken = (callback: () => void) => {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
};
const getTokenSnapshot = () => localStorage.getItem("token") || "";
const getServerTokenSnapshot = () => "";

const budgetLabel = (v: string) => ({
  to_be_discussed: "پس از بررسی اعلام شود", under_5m: "کمتر از ۵ میلیون تومان",
  "5m_15m": "۵ تا ۱۵ میلیون تومان", "15m_40m": "۱۵ تا ۴۰ میلیون تومان",
  over_40m: "بیش از ۴۰ میلیون تومان",
}[v] || "—");


export default function AdminOrdersPage() {
  const token = useSyncExternalStore(subscribeToToken, getTokenSnapshot, getServerTokenSnapshot);
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [page, setPage] = useState(0);
  const pageSize = 50;
  const [selected, setSelected] = useState<Order | null>(null);
  const [status, setStatus] = useState("");
  const [discipline, setDiscipline] = useState("");
  const [search, setSearch] = useState("");
  const [amount, setAmount] = useState("");
  const [quoteNote, setQuoteNote] = useState("");
  const [paymentUrl, setPaymentUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const request = useCallback(async (path: string, init: RequestInit = {}) => {
    const res = await fetch(API + path, {
      ...init,
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", ...(init.headers || {}) },
      cache: "no-store",
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.detail || "خطا در ارتباط با سرور");
    return body;
  }, [token]);

  const load = useCallback(async () => {
    if (!token) { setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (discipline) params.set("discipline", discipline);
      if (search) params.set("q", search);
      params.set("limit", String(pageSize));
      params.set("offset", String(page * pageSize));
      const data = await request("/admin/orders?" + params.toString());
      setOrders(data.items || []);
      const nextTotal = Number(data.total ?? data.count ?? 0);
      setTotalOrders(nextTotal);
      if (page > 0 && page * pageSize >= nextTotal) {
        setPage(Math.max(0, Math.ceil(nextTotal / pageSize) - 1));
      }
      setSelected((old) => old ? (data.items || []).find((x: Order) => x.order_code === old.order_code) || null : null);
    } catch (e) { setError(e instanceof Error ? e.message : "خطا"); }
    finally { setLoading(false); }
  }, [token, status, discipline, search, page, request]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    const refresh = async () => {
      await Promise.resolve();
      if (active) await load();
    };
    void refresh();
    return () => { active = false; };
  }, [token, load]);

  const stats = useMemo(() => ({
    total: orders.length,
    pending: orders.filter(x => ["received", "under_review", "needs_information"].includes(x.status)).length,
    payment: orders.filter(x => ["quoted", "awaiting_payment"].includes(x.status)).length,
    active: orders.filter(x => ["paid", "in_progress", "quality_review"].includes(x.status)).length,
  }), [orders]);

  function exportVisibleOrders() {
    const columns = [
      { label: "کد سفارش", value: (o: Order) => o.order_code },
      { label: "عنوان پروژه", value: (o: Order) => o.project_title },
      { label: "نام متقاضی", value: (o: Order) => o.full_name },
      { label: "ایمیل", value: (o: Order) => o.email },
      { label: "تلفن", value: (o: Order) => o.phone || "" },
      { label: "سازمان", value: (o: Order) => o.institution || "" },
      { label: "تخصص", value: (o: Order) => o.discipline || "" },
      { label: "وضعیت", value: (o: Order) => label(o.status) },
      { label: "خدمات", value: (o: Order) => (o.services || []).join(" | ") },
      { label: "خلاصه پروژه", value: (o: Order) => o.project_summary || "" },
      { label: "بودجه", value: (o: Order) => budgetLabel(o.budget_range) },
      { label: "زمان‌بندی", value: (o: Order) => deadlineLabel(o.deadline) },
      { label: "مبلغ پیشنهادی (تومان)", value: (o: Order) => o.quote ? String(o.quote.amount_toman) : "" },
      { label: "تاریخ ثبت", value: (o: Order) => o.created_at || "" },
    ];
    const csv = serializeCsv(columns, orders);
    const blob = new Blob(["\\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "bioaiflow-orders-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function changeStatus(order: Order, next: string) {
    setBusy(true); setError("");
    try { await request("/admin/orders/" + order.order_code + "/status", { method: "PATCH", body: JSON.stringify({ status: next }) }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "خطا"); }
    finally { setBusy(false); }
  }

  async function createQuote() {
    if (!selected || !amount || Number(amount) <= 0) return;
    setBusy(true); setError(""); setPaymentUrl("");
    try {
      const result = await request("/admin/orders/" + selected.order_code + "/quote", {
        method: "POST", body: JSON.stringify({ amount_toman: Number(amount), note: quoteNote, valid_days: 7 }),
      });
      setPaymentUrl(result.payment_url);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "خطا"); }
    finally { setBusy(false); }
  }

  if (!token && !loading) return <main dir="rtl" className="min-h-screen bg-slate-950 p-6 text-white"><div className="mx-auto mt-24 max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 text-center"><div className="text-sm font-black tracking-widest text-teal-300">BIOAIFLOW / ADMIN</div><h1 className="mt-4 text-2xl font-black">ورود مدیر سامانه</h1><p className="mt-3 text-sm leading-7 text-slate-300">ابتدا با حساب کاربری خود وارد شوید. دسترسی این صفحه فقط برای ایمیل‌های مجازشده در تنظیمات سرور فعال است.</p><Link className="mt-6 inline-flex rounded-xl bg-teal-600 px-6 py-3 font-bold" href="/login">رفتن به صفحه ورود</Link></div></main>;

  return <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-900">
    <header className="border-b border-slate-200 bg-slate-950 text-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5"><div><div className="text-[10px] font-black tracking-[.22em] text-teal-300">BIOAIFLOW · OPERATIONS</div><h1 className="mt-1 text-xl font-black sm:text-2xl">مرکز مدیریت سفارش‌های پژوهشی</h1></div><Link href="/" className="rounded-xl border border-white/20 px-4 py-2 text-xs font-bold hover:bg-white/10">مشاهده وب‌سایت</Link></div></header>
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
      {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[["سفارش‌های این صفحه", stats.total], ["نیازمند بررسی در این صفحه", stats.pending], ["اعلام قیمت / پرداخت", stats.payment], ["در حال اجرا", stats.active]].map(([t,v]) => <div key={String(t)} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="text-xs text-slate-500">{t}</div><div className="mt-2 text-3xl font-black tabular-nums">{v}</div></div>)}
      </section>
      <section className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(380px,.9fr)]">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-black">صف سفارش‌ها</h2><div className="flex flex-wrap gap-2"><button onClick={exportVisibleOrders} disabled={orders.length === 0} className="rounded-lg border border-teal-200 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-50 disabled:opacity-40">خروجی CSV همین صفحه</button><button onClick={() => void load()} className="rounded-lg border px-3 py-2 text-xs font-bold hover:bg-slate-50">به‌روزرسانی</button></div></div>
          <p className="mt-2 text-[11px] leading-5 text-slate-500">خروجی CSV فقط شامل سفارش‌های بارگذاری‌شده در همین صفحه و مطابق فیلترهاست؛ این فایل حاوی اطلاعات محرمانه مشتریان است.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <input value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} placeholder="کد، نام، ایمیل یا عنوان..." className="min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"/>
            <input value={discipline} onChange={e=>{setDiscipline(e.target.value);setPage(0);}} placeholder="فیلتر تخصص..." className="min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"/>
            <select value={status} onChange={e=>{setStatus(e.target.value);setPage(0);}} className="rounded-xl border border-slate-200 px-3 py-2 text-sm"><option value="">همه وضعیت‌ها</option>{statuses.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
          </div>
          <div className="mt-4 space-y-2">
            {loading ? <div className="p-10 text-center text-sm text-slate-400">در حال دریافت سفارش‌ها...</div> : orders.length === 0 ? <div className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">سفارشی مطابق فیلترها پیدا نشد.</div> : orders.map(order => <button key={order.order_code} onClick={()=>{setSelected(order);setAmount(order.quote?.amount_toman ? String(order.quote.amount_toman) : "");setQuoteNote(order.quote?.note || "");setPaymentUrl("");}} className={"w-full rounded-xl border p-4 text-right transition hover:border-teal-300 "+(selected?.order_code===order.order_code?"border-teal-500 bg-teal-50/60":"border-slate-200 bg-white")}>
              <div className="flex flex-wrap items-start justify-between gap-2"><div><div className="text-[10px] font-bold tracking-wide text-teal-700">{order.order_code}</div><div className="mt-1 font-black">{order.project_title}</div><div className="mt-1 text-xs text-slate-500">{order.full_name} · {order.discipline || "تخصص ثبت نشده"}</div></div><span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold">{label(order.status)}</span></div>
              <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-slate-500"><span>{order.services?.length || 0} خدمت</span><span>·</span><span>{new Date(order.created_at).toLocaleDateString("fa-IR")}</span>{order.quote && <><span>·</span><b className="text-teal-700">{toman(order.quote.amount_toman)}</b></>}</div>
            </button>)}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span>نمایش {totalOrders === 0 ? 0 : page * pageSize + 1} تا {page * pageSize + orders.length} از {totalOrders} سفارش · هر صفحه {pageSize} سفارش</span>
            <div className="flex items-center gap-2">
              <button disabled={loading || page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))} className="rounded-lg border px-3 py-2 font-bold disabled:opacity-40">قبلی</button>
              <span className="tabular-nums">صفحه {page + 1} از {Math.max(1, Math.ceil(totalOrders / pageSize))}</span>
              <button disabled={loading || (page + 1) * pageSize >= totalOrders} onClick={() => setPage((current) => current + 1)} className="rounded-lg border px-3 py-2 font-bold disabled:opacity-40">بعدی</button>
            </div>
          </div>
        </div>
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          {!selected ? <div className="flex min-h-80 flex-col items-center justify-center text-center"><div className="text-4xl">⌕</div><h2 className="mt-3 font-black">جزئیات سفارش</h2><p className="mt-2 text-xs leading-6 text-slate-500">برای مشاهده شرح پروژه، فایل‌ها، خدمات انتخابی و برآورد هزینه، یک سفارش را انتخاب کن.</p></div> :
          <div className="space-y-5">
            <div><div className="text-[10px] font-bold text-teal-700">{selected.order_code}</div><h2 className="mt-1 text-xl font-black">{selected.project_title}</h2><p className="mt-1 text-xs text-slate-500">{selected.full_name} · {selected.email} · {selected.phone}</p></div>
            <div className="grid grid-cols-2 gap-2 text-xs"><div className="rounded-xl bg-slate-50 p-3"><span className="text-slate-500">مؤسسه</span><div className="mt-1 font-bold">{selected.institution || "—"}</div></div><div className="rounded-xl bg-slate-50 p-3"><span className="text-slate-500">تخصص</span><div className="mt-1 font-bold">{selected.discipline || "—"}</div></div><div className="rounded-xl bg-slate-50 p-3"><span className="text-slate-500">نوع داده</span><div className="mt-1 font-bold">{selected.data_type || "—"}</div></div><div className="rounded-xl bg-slate-50 p-3"><span className="text-slate-500">تعداد نمونه</span><div className="mt-1 font-bold">{selected.sample_size || "—"}</div></div></div>
            <div><h3 className="text-xs font-black">خدمات درخواستی</h3><div className="mt-2 flex flex-wrap gap-2">{selected.services?.map(s=><span key={s} className="rounded-lg bg-teal-50 px-2 py-1 text-[10px] text-teal-900">{s}</span>)}</div></div>
            <div><h3 className="text-xs font-black">شرح پروژه</h3><p className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs leading-7 text-slate-700">{selected.project_summary}</p></div>
            <div className="grid gap-2 text-xs sm:grid-cols-2"><div className="rounded-xl border p-3"><b>روش / نرم‌افزار</b><p className="mt-1 text-slate-600">{selected.methods_software || "—"}</p></div><div className="rounded-xl border p-3"><b>مجله هدف</b><p className="mt-1 text-slate-600">{selected.target_journal || "—"}</p></div></div>
            <div className="grid gap-2 text-xs sm:grid-cols-2">
              <div className="rounded-xl border p-3"><b>زمان‌بندی درخواستی</b><p className="mt-1 text-slate-600">{deadlineLabel(selected.deadline)}</p></div>
              <div className="rounded-xl border p-3"><b>بازه بودجه اعلامی</b><p className="mt-1 text-slate-600">{budgetLabel(selected.budget_range)}</p></div>
            </div>
            <div><h3 className="text-xs font-black">خروجی‌های مورد انتظار</h3><div className="mt-2 flex flex-wrap gap-2">{selected.deliverables?.length ? selected.deliverables.map(item=><span key={item} className="rounded-lg bg-indigo-50 px-2 py-1 text-[10px] text-indigo-900">{item}</span>) : <span className="text-xs text-slate-400">خروجی مشخص نشده است.</span>}</div></div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs">
              <b className="text-amber-900">وضعیت مالی</b>
              <p className="mt-1 text-amber-800">{selected.payment?.status === "paid" ? "پرداخت ثبت‌شده" : selected.quote ? "پیش‌فاکتور صادر شده؛ پرداخت هنوز تأیید نشده" : "ثبت سفارش؛ بدون دریافت وجه"}</p>
            </div>
            <div><h3 className="text-xs font-black">فایل‌های مشتری</h3>{selected.file_link ? <a href={selected.file_link} target="_blank" rel="noreferrer" className="mt-2 block break-all rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs font-bold text-teal-800 underline">بازکردن لینک فایل‌های مشتری ↗</a> : <p className="mt-2 text-xs text-slate-400">لینکی ارائه نشده است.</p>}</div>
            {selected.additional_notes && <div><h3 className="text-xs font-black">یادداشت مشتری</h3><p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs leading-6">{selected.additional_notes}</p></div>}
            <div className="border-t pt-4"><label className="text-xs font-black">وضعیت سفارش</label><select disabled={busy} value={selected.status} onChange={e=>void changeStatus(selected,e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm">{statuses.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
            <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
              <div className="flex items-center justify-between gap-2"><h3 className="font-black">برآورد و اعلام قیمت</h3><span className="text-[10px] text-teal-800">تومان</span></div>
              <label className="mt-3 block text-xs font-bold">مبلغ نهایی پیشنهادی<input inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value.replace(/[^0-9]/g,""))} placeholder="مثلاً 12500000" className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm" /></label>
              <label className="mt-3 block text-xs font-bold">توضیحات دامنه کار / شرایط<textarea value={quoteNote} onChange={e=>setQuoteNote(e.target.value)} rows={3} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm" placeholder="موارد شامل، زمان تحویل، تعداد اصلاحات و شرایط..." /></label>
              <button disabled={busy || !amount || Number(amount)<=0} onClick={()=>void createQuote()} className="mt-3 w-full rounded-xl bg-teal-700 px-4 py-3 text-xs font-black text-white disabled:opacity-50">{busy?"در حال ذخیره...":"ثبت قیمت و ساخت لینک پرداخت امن"}</button>
              {paymentUrl && <div className="mt-3 rounded-xl border border-teal-200 bg-white p-3"><div className="text-xs font-bold text-teal-800">لینک اختصاصی پرداخت ساخته شد</div><div className="mt-2 break-all text-[10px] text-slate-600" dir="ltr">{paymentUrl}</div><button onClick={()=>void navigator.clipboard.writeText(paymentUrl)} className="mt-2 rounded-lg border px-3 py-2 text-xs font-bold">کپی لینک</button></div>}
              {selected.quote && <p className="mt-3 text-[10px] text-slate-500">آخرین قیمت: {toman(selected.quote.amount_toman)} · اعتبار تا {new Date(selected.quote.expires_at).toLocaleDateString("fa-IR")}</p>}
              {selected.payment && <p className="mt-2 text-[10px] font-bold text-teal-800">وضعیت آخرین پرداخت: {selected.payment.status} {selected.payment.ref_id ? "· کد مرجع "+selected.payment.ref_id : ""}</p>}
            </div>
          </div>}
        </div>
      </section>
      <p className="mt-6 text-center text-[10px] leading-6 text-slate-400">دسترسی مدیریتی با ADMIN_EMAILS در تنظیمات محیطی بک‌اند کنترل می‌شود. لینک پرداخت دارای توکن محرمانه و زمان‌دار است؛ آن را فقط برای مشتری همان سفارش ارسال کن.</p>
    </div>
  </main>;
}

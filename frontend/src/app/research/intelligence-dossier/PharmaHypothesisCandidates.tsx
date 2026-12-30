"use client";

type EvidenceRef = { node_id: string; label: string; provider: string; source_url: string; source_record_id: string };
export type HypothesisCandidate = {
  id: string;
  rule: string;
  title: string;
  research_question: string;
  rationale: string;
  evidence_level: string;
  review_required: boolean;
  evidence: EvidenceRef[];
  validation_requirements: string[];
  limitations: string[];
};

export default function PharmaHypothesisCandidates({ items, lang = "en" }: { items: HypothesisCandidate[]; lang?: "fa" | "en" }) {
  const fa = lang === "fa";
  return (
    <section aria-labelledby="hypothesis-candidates-title" className="rounded-3xl border border-violet-300/20 bg-gradient-to-br from-violet-300/[0.08] to-[#0d2030] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold tracking-[.18em] text-violet-200">{fa ? "شواهد ← پرسش قابل‌آزمون" : "EVIDENCE → TESTABLE QUESTIONS"}</p>
          <h3 id="hypothesis-candidates-title" className="mt-2 text-xl font-black text-violet-100">{fa ? "سرنخ‌های فرضیه‌سازی پژوهشی" : "Research hypothesis leads"}</h3>
        </div>
        <span className="rounded-full border border-violet-200/20 px-3 py-1 text-xs text-violet-100">{items.length} · {fa ? "نیازمند بررسی انسانی" : "Human review required"}</span>
      </div>
      <p className="mt-3 text-sm leading-7 text-slate-300">{fa ? "این موارد پرسش‌های پژوهشی اکتشافی هستند که فقط از روابط صریح و مستند گراف ساخته شده‌اند؛ نه فرضیه تأییدشده، امتیاز اعتبار هدف یا توصیه درمانی." : "These exploratory research leads are derived only from explicit, source-linked graph relationships. They are not validated hypotheses, target scores or treatment recommendations."}</p>
      {items.length ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {items.map((item) => (
            <article key={item.id} className="rounded-2xl border border-violet-200/15 bg-[#071522]/80 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] uppercase tracking-wide text-violet-200">{item.rule.replace(/_/g, " ")}</span>
                <span className="rounded-full bg-amber-300/10 px-2 py-1 text-[10px] font-bold text-amber-200">{fa ? "اکتشافی · تأییدنشده" : "Exploratory · unvalidated"}</span>
              </div>
              <h4 className="mt-3 font-bold leading-7 text-white">{item.title}</h4>
              <p className="mt-3 rounded-xl border border-violet-200/10 bg-violet-200/[0.05] p-3 text-sm font-semibold leading-7 text-violet-100">{item.research_question}</p>
              <p className="mt-3 text-xs leading-6 text-slate-300">{item.rationale}</p>
              <div className="mt-4">
                <h5 className="text-xs font-bold text-teal-200">{fa ? "شواهد پشتیبان" : "Supporting source records"}</h5>
                <ul className="mt-2 space-y-2">
                  {item.evidence.map((ref) => (
                    <li key={ref.node_id} className="text-xs text-slate-300">
                      <span className="font-semibold">{ref.label}</span> · {ref.provider}
                      {ref.source_url && <a href={ref.source_url} target="_blank" rel="noreferrer" className="ms-1 text-teal-300 underline">{fa ? "منبع" : "Source"}</a>}
                    </li>
                  ))}
                </ul>
              </div>
              <details className="mt-4 rounded-xl border border-white/10 p-3">
                <summary className="cursor-pointer text-xs font-bold text-slate-200">{fa ? "الزامات اعتبارسنجی و محدودیت‌ها" : "Validation requirements & limitations"}</summary>
                <ol className="mt-3 list-decimal space-y-2 ps-5 text-xs leading-6 text-slate-300">
                  {item.validation_requirements.map((step, index) => <li key={index}>{step}</li>)}
                </ol>
                <ul className="mt-3 list-disc space-y-2 ps-5 text-xs leading-6 text-amber-200">
                  {item.limitations.map((limitation, index) => <li key={index}>{limitation}</li>)}
                </ul>
              </details>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-white/10 p-4 text-sm leading-7 text-slate-400">{fa ? "با داده‌های فعلی، مسیر شواهد صریح و کافی برای ساخت سرنخ فرضیه وجود ندارد. این نتیجه به معنی رد فرضیه زیستی نیست؛ ابتدا رکوردهای هدف، ترکیب و آزمون را تکمیل کنید." : "The current dossier does not contain a complete explicit evidence path for a research lead. This does not disprove a biological hypothesis; add target, compound and assay records first."}</p>
      )}
    </section>
  );
}

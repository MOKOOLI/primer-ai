"use client";

import { useEffect, useState } from "react";

type Lang = "fa" | "en";

const CAMPAIGN_DURATION_MS = 48 * 60 * 60 * 1000;

export default function ReciprocalPromotion({ lang }: { lang: Lang }) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const configuredStart = process.env.NEXT_PUBLIC_CROSS_PROMO_START_AT;
    const startAt = configuredStart ? Date.parse(configuredStart) : Number.NaN;
    if (!Number.isFinite(startAt)) return;

    const endAt = startAt + CAMPAIGN_DURATION_MS;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const syncVisibility = () => {
      if (timer) clearTimeout(timer);
      const now = Date.now();
      setVisible(now >= startAt && now < endAt);

      const nextBoundary = now < startAt ? startAt : endAt;
      if (nextBoundary > now) {
        timer = setTimeout(syncVisibility, nextBoundary - now + 50);
      }
    };

    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  if (!visible || dismissed) return null;

  const fa = lang === "fa";
  const styles = {
    shell: {
      direction: fa ? "rtl" as const : "ltr" as const,
      width: "min(1152px, calc(100% - 32px))",
      margin: "14px auto",
      padding: "16px 20px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "16px",
      flexWrap: "wrap" as const,
      border: "1px solid rgba(45, 212, 191, .24)",
      borderRadius: "18px",
      background: "linear-gradient(115deg, #071a2a 0%, #103b52 58%, #0d5b55 100%)",
      color: "#ecfeff",
      boxShadow: "0 12px 34px rgba(3, 22, 35, .12)",
    },
    copy: { flex: "1 1 280px", minWidth: 0 },
    eyebrow: { display: "block", color: "#8ceee1", fontSize: "11px", fontWeight: 800, letterSpacing: ".08em", marginBottom: "4px" },
    heading: { display: "block", color: "#fff", fontSize: "clamp(15px, 2vw, 19px)", fontWeight: 850, lineHeight: 1.5 },
    description: { display: "block", color: "#c5dce5", fontSize: "13px", lineHeight: 1.8, marginTop: "3px" },
    actions: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" as const },
    link: { display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: "42px", padding: "0 17px", borderRadius: "999px", background: "#8ceee1", color: "#082a30", fontSize: "13px", fontWeight: 850, textDecoration: "none", whiteSpace: "nowrap" as const },
    close: { border: 0, background: "transparent", color: "#c5dce5", fontSize: "22px", cursor: "pointer", padding: "4px 8px" },
  };

  return (
    <aside role="region" aria-label={fa ? "معرفی ویژه BioAIFlow" : "Featured BioAIFlow introduction"} style={styles.shell}>
      <div style={styles.copy}>
        <span style={styles.eyebrow}>{fa ? "معرفی متقابل · کمپین ۴۸ ساعته" : "RECIPROCAL SPOTLIGHT · 48 HOURS"}</span>
        <strong style={styles.heading}>{fa ? "BioAIFlow | هوشمندی هوش مصنوعی برای پژوهش و توسعه دارو" : "BioAIFlow | AI Intelligence for Pharmaceutical R&D"}</strong>
        <span style={styles.description}>{fa ? "از کشف دارو و مرور شواهد تا بیوانفورماتیک، داده‌های پژوهشی و گردش‌کارهای علمی در یک پلتفرم تخصصی." : "Explore drug discovery, evidence review, bioinformatics and research workflows in one specialist platform."}</span>
      </div>
      <div style={styles.actions}>
        <a href="https://www.bioaiflow.ir/fa" target="_blank" rel="noopener noreferrer" style={styles.link}>{fa ? "ورود به BioAIFlow ↗" : "Explore BioAIFlow ↗"}</a>
        <button type="button" aria-label={fa ? "بستن آگهی" : "Dismiss promotion"} onClick={() => setDismissed(true)} style={styles.close}>×</button>
      </div>
    </aside>
  );
}

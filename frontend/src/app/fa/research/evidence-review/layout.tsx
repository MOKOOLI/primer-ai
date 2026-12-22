import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "بازبینی کیفیت شواهد | BioAIFlow",
  description: "بررسی شفاف کامل‌بودن متادیتای کارآزمایی‌های بالینی و داده‌های فعالیت ChEMBL همراه با منشأ و پرچم‌های بازبینی.",
  alternates: { canonical: "/fa/research/evidence-review" },
  robots: { index: false, follow: true },
  openGraph: { type: "website", url: "https://www.bioaiflow.ir/fa/research/evidence-review", siteName: "BioAIFlow", title: "بازبینی کیفیت شواهد | BioAIFlow", description: "ارزیابی متادیتا و منشأ رکوردهای بالینی و ChEMBL.", locale: "fa_IR" },
  twitter: { card: "summary_large_image", title: "بازبینی کیفیت شواهد | BioAIFlow", description: "ارزیابی متادیتا و منشأ رکوردهای بالینی و ChEMBL." },
};

export default function PersianEvidenceReviewLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

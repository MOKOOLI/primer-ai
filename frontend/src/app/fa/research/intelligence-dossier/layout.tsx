import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "پرونده یکپارچه هوشمندی دارویی | BioAIFlow",
  description: "اتصال رکوردهای هدف، ترکیب، آزمون، مقاله و کارآزمایی به گرافی با منشأ داده و محدودیت‌های علمی مشخص.",
  alternates: { canonical: "/fa/research/intelligence-dossier" },
  robots: { index: false, follow: true },
  openGraph: { type: "website", url: "https://www.bioaiflow.ir/fa/research/intelligence-dossier", siteName: "BioAIFlow", title: "پرونده یکپارچه هوشمندی دارویی | BioAIFlow", description: "گراف شواهد دارویی با منشأ داده و محدودیت‌های علمی مشخص.", locale: "fa_IR" },
  twitter: { card: "summary_large_image", title: "پرونده یکپارچه هوشمندی دارویی | BioAIFlow", description: "گراف شواهد دارویی با منشأ داده و محدودیت‌های علمی مشخص." },
};

export default function PersianIntelligenceDossierLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

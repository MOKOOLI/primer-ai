import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "بازبینی پرونده‌های پژوهشی | BioAIFlow",
  description: "درخواست و ثبت تصمیم بازبین‌ها برای نسخه‌های پرونده پژوهشی سازمان.",
  alternates: { canonical: "/fa/pharma/workspace/reviews" },
  robots: { index: false, follow: true },
};

export default function PersianPharmaReviewsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "عملیات و وظایف پژوهشی | BioAIFlow",
  description: "مدیریت اقدام‌ها، مسئولیت‌ها و پیشرفت پروژه‌های پژوهشی سازمان.",
  alternates: { canonical: "/fa/pharma/workspace/operations" },
  robots: { index: false, follow: true },
};

export default function PersianPharmaOperationsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

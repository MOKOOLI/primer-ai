import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "فضای کاری سازمانی دارویی | BioAIFlow",
  description: "مدیریت دسترسی سازمانی، اعضا و پروژه‌های پژوهشی شرکت‌های دارویی.",
  alternates: { canonical: "/fa/pharma/workspace" },
  robots: { index: false, follow: true },
};

export default function PersianPharmaWorkspaceLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

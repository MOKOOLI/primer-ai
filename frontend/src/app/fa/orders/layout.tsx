import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "ثبت درخواست خدمات پژوهشی | BioAIFlow",
  description: "شرح پروژه، انتخاب خدمات تخصصی و ثبت درخواست همکاری پژوهشی در BioAIFlow.",
  alternates: { canonical: "/fa/orders", languages: { en: "/orders", fa: "/fa/orders", "x-default": "/orders" } },
  openGraph: { type: "website", url: "https://www.bioaiflow.ir/fa/orders", title: "ثبت درخواست خدمات پژوهشی | BioAIFlow", description: "ثبت درخواست همکاری پژوهشی و خدمات تخصصی." },
};

export default function PersianOrdersLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

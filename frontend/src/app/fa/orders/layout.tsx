import type { Metadata } from "next";
import type { ReactNode } from "react";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://bioaiflow.ir").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "ثبت درخواست خدمات پژوهشی | BioAIFlow",
  description: "شرح پروژه، انتخاب خدمات تخصصی و ثبت درخواست همکاری پژوهشی در BioAIFlow.",
  alternates: { canonical: "/fa/orders", languages: { en: "/orders", fa: "/fa/orders", "x-default": "/orders" } },
  openGraph: { type: "website", url: `${SITE_URL}/fa/orders`, title: "ثبت درخواست خدمات پژوهشی | BioAIFlow", description: "ثبت درخواست همکاری پژوهشی و خدمات تخصصی." },
};

export default function PersianOrdersLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "ثبت درخواست خدمات پژوهش دارویی و تحلیل تخصصی | BioAIFlow",
  description: "ثبت درخواست خدمات هوشمندی پژوهش دارویی، مرور شواهد بالینی، تحلیل اُمیکس و همکاری تخصصی در BioAIFlow.",
  alternates: { canonical: "/fa/orders", languages: { en: "/orders", fa: "/fa/orders", "x-default": "/orders" } },
  openGraph: { type: "website", url: "https://www.bioaiflow.ir/fa/orders", title: "ثبت درخواست خدمات پژوهشی | BioAIFlow", description: "ثبت درخواست همکاری تخصصی و خدمات پژوهش دارویی." },
};

export default function PersianOrdersLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

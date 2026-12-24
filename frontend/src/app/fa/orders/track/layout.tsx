import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "پیگیری محرمانه درخواست | BioAIFlow",
  description: "پیگیری محرمانه وضعیت بررسی، پیشنهاد و پیشرفت درخواست خدمات پژوهشی در BioAIFlow.",
  alternates: {
    canonical: "/fa/orders/track",
    languages: { en: "/orders/track", fa: "/fa/orders/track", "x-default": "/orders/track" },
  },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PersianOrderTrackingLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

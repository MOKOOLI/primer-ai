import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "نتیجه پرداخت | BioAIFlow",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PersianPaymentResultLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

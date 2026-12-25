import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "نتیجه پرداخت | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function PersianPaymentResultLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

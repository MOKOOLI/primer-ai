import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "پرداخت امن | BioAIFlow",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PersianSecurePaymentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

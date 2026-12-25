import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Payment result | BioAIFlow",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PaymentResultLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

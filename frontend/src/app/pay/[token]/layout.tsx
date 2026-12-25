import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Secure payment | BioAIFlow",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function SecurePaymentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

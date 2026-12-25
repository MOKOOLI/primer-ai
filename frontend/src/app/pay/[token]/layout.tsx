import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Secure payment | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function SecurePaymentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

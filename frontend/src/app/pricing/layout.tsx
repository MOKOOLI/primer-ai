import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function PricingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

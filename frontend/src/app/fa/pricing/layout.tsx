import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "طرح‌ها و دسترسی | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function PersianPricingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

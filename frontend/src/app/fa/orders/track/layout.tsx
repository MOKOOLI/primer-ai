import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "پیگیری درخواست | BioAIFlow",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PersianOrderTrackingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

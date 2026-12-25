import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ورود | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function PersianLoginLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

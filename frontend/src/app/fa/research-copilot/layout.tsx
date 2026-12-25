import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "دستیار پژوهش | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function PersianResearchCopilotLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

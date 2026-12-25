import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Research Copilot | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function ResearchCopilotLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Research workspace | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function ResearchWorkspaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

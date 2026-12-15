import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Private Research Workspace | BioAIFlow",
  robots: { index: false, follow: false },
  alternates: { canonical: "/workspace" },
};

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return children;
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "فضای کاری پژوهش | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function PersianWorkspaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

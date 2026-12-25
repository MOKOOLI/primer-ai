import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Order administration | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function AdminOrdersLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Order tracking | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function OrderTrackingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Private Order Tracking | BioAIFlow",
  description: "Privately track the review, proposal and progress of your BioAIFlow research-service request.",
  alternates: {
    canonical: "/orders/track",
    languages: { en: "/orders/track", fa: "/fa/orders/track", "x-default": "/orders/track" },
  },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function OrderTrackingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

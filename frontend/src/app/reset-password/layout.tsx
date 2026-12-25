import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset password | BioAIFlow",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPasswordLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

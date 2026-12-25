import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "انتخاب گذرواژه جدید | BioAIFlow",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PersianResetPasswordLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

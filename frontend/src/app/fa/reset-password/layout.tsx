import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "انتخاب گذرواژه جدید | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function PersianResetPasswordLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

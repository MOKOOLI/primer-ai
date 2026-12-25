import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "بازیابی گذرواژه | BioAIFlow",
  robots: { index: false, follow: false },
};

export default function PersianForgotPasswordLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

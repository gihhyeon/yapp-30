import type { Metadata } from "next";
import { pretendard, syncopate } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Twodvent | 매칭 캘린더",
  description: "크리스마스까지, 매일 하나씩 알아가는 매칭 캘린더",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${pretendard.variable} ${syncopate.variable}`}>
      <body>{children}</body>
    </html>
  );
}

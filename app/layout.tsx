import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Twodvent | 매칭 캘린더",
  description: "크리스마스까지, 매일 하나씩 알아가는 매칭 캘린더",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}

import { Syncopate } from "next/font/google";
import localFont from "next/font/local";

export const syncopate = Syncopate({
  subsets: ["latin"],
  weight: "700",
  variable: "--font-syncopate",
});

export const pretendard = localFont({
  src: "./fonts/PretendardVariable.woff2",
  weight: "100 900",
  adjustFontFallback: false,
  variable: "--font-pretendard",
});

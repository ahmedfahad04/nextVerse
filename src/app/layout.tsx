import type { Metadata } from "next";
import { Amiri, Amiri_Quran, El_Messiri, Mulish, Noto_Serif_Bengali } from "next/font/google";
import "./globals.css";

const mulish = Mulish({ variable: "--font-mulish", subsets: ["latin"] });
const elMessiri = El_Messiri({ variable: "--font-el-messiri", subsets: ["latin"] });
const amiriQuran = Amiri_Quran({
  variable: "--font-amiri-quran",
  subsets: ["arabic"],
  weight: "400",
});
const amiri = Amiri({ variable: "--font-amiri-text", subsets: ["arabic"], weight: "400", preload: false });
const notoBengali = Noto_Serif_Bengali({ variable: "--font-noto-bengali", subsets: ["bengali"] });

export const metadata: Metadata = {
  title: "nextVerse: One ayah leads to the next",
  description: 
    "A Quran memorization app. Recall the next ayah from memory, work on the ones you struggle with, and keep what you have memorized.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "nextVerse",
    statusBarStyle: "black-translucent",
  },
};

export const viewport = {
  themeColor: "#1d6069",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${mulish.variable} ${elMessiri.variable} ${amiriQuran.variable} ${amiri.variable} ${notoBengali.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <link rel="icon" href="/logo.png" />
        <link rel="shortcut icon" href="/logo.png" />
        {/* Show website header logo */}
        <meta name="theme-color" content="#1d6069" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}

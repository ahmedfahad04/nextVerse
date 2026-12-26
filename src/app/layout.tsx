import type { Metadata } from "next";
import { Amiri, Amiri_Quran, Marcellus, Mulish, Noto_Serif_Bengali } from "next/font/google";
import "./globals.css";

const mulish = Mulish({ variable: "--font-mulish", subsets: ["latin"] });
const marcellus = Marcellus({ variable: "--font-marcellus", subsets: ["latin"], weight: "400" });
const amiriQuran = Amiri_Quran({
  variable: "--font-amiri-quran",
  subsets: ["arabic"],
  weight: "400",
});
const amiri = Amiri({ variable: "--font-amiri-text", subsets: ["arabic"], weight: "400", preload: false });
const notoBengali = Noto_Serif_Bengali({ variable: "--font-noto-bengali", subsets: ["bengali"] });

export const metadata: Metadata = {
  title: "nextVerse - Active Recall System for Quran",
  description: "A Quran memorization helper application",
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
      className={`${mulish.variable} ${marcellus.variable} ${amiriQuran.variable} ${amiri.variable} ${notoBengali.variable}`}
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

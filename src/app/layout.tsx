import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "eFootball Nepal — Official Tournament Registration",
  description:
    "Register for official eFootball Nepal tournaments, check live player lists, and track verified payment status.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/api/brand/icon?size=64",
    shortcut: "/api/brand/icon?size=64",
    apple: "/api/brand/icon?size=192",
  },
  openGraph: {
    title: "eFootball Nepal — Official Tournament Registration",
    description:
      "Official eFootball Nepal tournament registration portal and verified player roster.",
    images: ["/api/brand/og"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "eFootball Nepal — Official Tournament Registration",
    images: ["/api/brand/og"],
  },
};

export const viewport: Viewport = {
  themeColor: "#090A0F",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-obsidian text-slate-100 antialiased`}>
        {children}
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import "./globals.css";
import Hlavicka from "@/components/Header";
import Paticka from "@/components/Footer";
import ZobrazeniPriPosunu from "@/components/ScrollReveal";
import StrukturovanaData from "@/components/StructuredData";
import SpravaSouhlasuCookies from "@/components/CookieConsent";
import { seoNastaveni } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(seoNastaveni.url),
  applicationName: seoNastaveni.siteName,
  title: {
    default: "MS-rent | Technika, dovoz materiálu a výkopy",
    template: "%s | MS-rent"
  },
  description: seoNastaveni.description,
  keywords: [...seoNastaveni.keywords],
  openGraph: {
    type: "website",
    locale: seoNastaveni.locale,
    siteName: seoNastaveni.siteName,
    title: "MS-rent | Půjčení techniky a menší zemní práce",
    description: seoNastaveni.description,
    images: [
      {
        url: "/og-cover.webp",
        width: 1200,
        height: 630,
        alt: "MS-rent – technika, dovoz materiálu a menší výkopy"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "MS-rent | Půjčení techniky a menší zemní práce",
    description: seoNastaveni.description,
    images: ["/og-cover.webp"]
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1
    }
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icons/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icons/icon-512.png", type: "image/png", sizes: "512x512" }
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }]
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f3ef" },
    { media: "(prefers-color-scheme: dark)", color: "#151515" }
  ],
  colorScheme: "light dark"
};

export default function HlavniRozlozeni({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="cs" suppressHydrationWarning>
      <body>
        <StrukturovanaData />
        <ZobrazeniPriPosunu />
        <Hlavicka />
        <main>{children}</main>
        <Paticka />
        <SpravaSouhlasuCookies />
      </body>
    </html>
  );
}

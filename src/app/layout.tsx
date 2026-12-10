import type { Metadata } from "next";
import { Poppins, Plus_Jakarta_Sans, Cormorant_Garamond, Pinyon_Script } from "next/font/google";
import "./globals.css";
import AppLayout from "@/components/AppLayout";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const pinyonScript = Pinyon_Script({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-script",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Dua Carita Coffee - Ada Cerita di Setiap Seduhan",
  description:
    "Portofolio & profil resmi Dua Carita Coffee Bandung. Kopi susu gula aren murni, racikan signature segar, dan pop-up booth bazaar.",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon.png", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      className={`h-full ${poppins.variable} ${plusJakartaSans.variable} ${cormorantGaramond.variable} ${pinyonScript.variable}`}
    >
      <body className="min-h-full antialiased bg-[#EFECE8] dark:bg-[#110D0D] text-[#1B1412] dark:text-[#F5EFE6] font-sans">
        <AppLayout>{children}</AppLayout>
      </body>
    </html>
  );
}

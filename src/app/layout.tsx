import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import AuthGateModal from "@/components/AuthGateModal";
import "./globals.css";

// v2 type: Manrope for all text. lw.css reads it through --font-manrope.
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "LandWalaa",
  description:
    "Buy, sell and protect land with verified listings, legal verification and on ground inspections across Telangana.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Material Symbols Rounded: every v2 icon is <span className="ms">name</span>. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font, @next/next/google-font-display */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400..700,0..1,0&display=block"
        />
      </head>
      <body className={manrope.variable}>
        {children}
        <AuthGateModal />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import AuthGateModal from "@/components/AuthGateModal";
import "./globals.css";

// v2 type: Plus Jakarta Sans for all text (the approved homepage design font). lw.css reads it through --font-sans-app.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-app",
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
      <body className={jakarta.variable}>
        {children}
        <AuthGateModal />
      </body>
    </html>
  );
}

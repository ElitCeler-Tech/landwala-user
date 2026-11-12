import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SellPropertyFlow from "@/components/v2/sell/SellPropertyFlow";

export const metadata: Metadata = { title: "Sell Property | LandWalaa" };

export default function SellPropertyPage() {
  return (
    <>
      <Header />
      <SellPropertyFlow />
      <Footer />
    </>
  );
}

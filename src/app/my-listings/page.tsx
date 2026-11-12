import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MySubmissions from "@/components/v2/sell/MySubmissions";

export const metadata: Metadata = { title: "My Submissions | LandWalaa" };

export default function MyListingsPage() {
  return (
    <>
      <Header />
      <MySubmissions />
      <Footer />
    </>
  );
}

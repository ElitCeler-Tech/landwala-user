import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ListPropertyForm from "@/components/ListPropertyForm";

export const metadata: Metadata = { title: "Post for Free | LandWalaa" };

export default function ListPropertyPage() {
  return (
    <>
      <Header />
      <ListPropertyForm />
      <Footer />
    </>
  );
}

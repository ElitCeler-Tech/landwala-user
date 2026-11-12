"use client";

import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LegalVerificationForm from "@/components/LegalVerificationForm";
import LegalVerificationIntro from "@/components/v2/services2/LegalVerificationIntro";

export default function LegalVerificationPage() {
  const [started, setStarted] = useState(false);

  return (
    <>
      <Header />
      {started ? (
        <LegalVerificationForm
          onExit={() => {
            setStarted(false);
            window.scrollTo({ top: 0 });
          }}
        />
      ) : (
        <LegalVerificationIntro
          onStart={() => {
            setStarted(true);
            window.scrollTo({ top: 0 });
          }}
        />
      )}
      <Footer />
    </>
  );
}

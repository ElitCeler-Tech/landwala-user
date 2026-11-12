"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LegalVerificationForm from "@/components/LegalVerificationForm";
import LegalVerificationIntro from "@/components/v2/services2/LegalVerificationIntro";

export default function LegalVerificationPage() {
  const [started, setStarted] = useState(false);

  // Back from the login prompt with a saved draft: reopen the form.
  useEffect(() => {
    try {
      // Read after mount on purpose: the page is prerendered without storage.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (sessionStorage.getItem("lw:draft:legal-verification")) setStarted(true);
    } catch {
      /* storage blocked */
    }
  }, []);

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

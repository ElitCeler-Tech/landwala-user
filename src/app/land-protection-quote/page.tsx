"use client";

import { Suspense } from "react";
import ServiceShell, { Loading } from "@/components/v2/services/ServiceShell";
import LandProtectionForm from "@/components/LandProtectionForm";

export default function LandProtectionQuotePage() {
  return (
    <ServiceShell>
      <Suspense fallback={<Loading text="Loading..." />}>
        <LandProtectionForm />
      </Suspense>
    </ServiceShell>
  );
}

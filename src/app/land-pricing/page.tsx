"use client";

import { Suspense } from "react";
import ServiceShell, { Loading } from "@/components/v2/services/ServiceShell";
import LandPricing from "@/components/v2/services/LandPricing";

export default function LandPricingPage() {
  return (
    <ServiceShell>
      <Suspense fallback={<Loading text="Loading your properties..." />}>
        <LandPricing />
      </Suspense>
    </ServiceShell>
  );
}

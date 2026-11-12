"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { subscriptionPurchaseApi } from "@/lib/api";
import ServiceShell, { Loading, Ms } from "@/components/v2/services/ServiceShell";
import { PENDING_KEY } from "@/components/v2/services/landPricingSession";

function PaymentStatusContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id");
  const [status, setStatus] = useState<"loading" | "success" | "failed">(
    orderId ? "loading" : "failed",
  );
  const [message, setMessage] = useState(orderId ? "" : "Invalid order ID.");

  useEffect(() => {
    if (!orderId) return;

    // A Land Protection payment is settled on Land Pricing, which knows the
    // request being paid for. Cashfree returns every order to one URL.
    let pending: string | null = null;
    try {
      pending = sessionStorage.getItem(PENDING_KEY);
    } catch {
      pending = null;
    }
    if (pending) {
      router.replace(`/land-pricing?order_id=${encodeURIComponent(orderId)}`);
      return;
    }

    const verifyPayment = async () => {
      try {
        const response = await subscriptionPurchaseApi.verifyOrder(orderId);
        // The backend returns { orderId, orderStatus, isPaid, ... }.
        if (response.isPaid === true || response.orderStatus === "PAID") {
          setStatus("success");
          setMessage("Your subscription has been successfully activated.");
        } else {
          setStatus("failed");
          setMessage(response.message || "Payment verification failed.");
        }
      } catch (error) {
        console.error("Verification error:", error);
        setStatus("failed");
        setMessage("An error occurred while verifying the payment.");
      }
    };

    verifyPayment();
  }, [orderId, router]);

  if (status === "loading") return <Loading text="Verifying payment..." />;

  return (
    <main className="wrap">
      <div className="card result">
        {status === "success" ? (
          <>
            <div className="result-ic ok">
              <Ms n="check_circle" f />
            </div>
            <div className="h2">Payment Successful!</div>
            <p className="muted" style={{ marginTop: 8 }}>
              {message}
            </p>
            <div className="acts">
              <Link className="btn p l" href="/profile" replace>
                Go to Profile
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="result-ic fail">
              <Ms n="error" f />
            </div>
            <div className="h2">Payment Failed</div>
            <p className="muted" style={{ marginTop: 8 }}>
              {message}
            </p>
            <div className="acts">
              <Link className="btn p l" href="/test-payment" replace>
                Try Again
              </Link>
              <Link className="btn g l" href="/" replace>
                Back to Home
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default function PaymentStatusPage() {
  return (
    <ServiceShell>
      <Suspense fallback={<Loading text="Verifying payment..." />}>
        <PaymentStatusContent />
      </Suspense>
    </ServiceShell>
  );
}

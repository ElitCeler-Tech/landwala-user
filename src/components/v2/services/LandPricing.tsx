"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { load } from "@cashfreepayments/cashfree-js";
import { landProtectionApi, paymentsApi } from "@/lib/api";
import { SUBMIT_LOGIN_NOTE, useRequireAuth } from "@/hooks/useRequireAuth";
import { HelpCard, Loading, Modal, Ms, Toast } from "./ServiceShell";
import {
  CASHFREE_MODE,
  PENDING_KEY,
  LandPricingSession,
  clearLandPricingSession,
  discountPct,
  formatINR,
  loadLandPricingSession,
  planRange,
  saveLandPricingSession,
} from "./landPricingSession";
import { WhatsAppIcon } from "@/components/v2/BrandIcons";

type Result = "success" | "failed" | "verify" | null;

/**
 * Land Pricing, after the Land Protection form: one tab per property, the
 * plan its size falls in, and a Cashfree payment per eligible property.
 * Mirrors the app's land_pricing_screen.dart.
 */
export default function LandPricing() {
  const router = useRouter();
  const { requireAuth } = useRequireAuth();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id");

  const [session, setSession] = useState<LandPricingSession | null>(null);
  const [ready, setReady] = useState(false);
  const [verifying, setVerifying] = useState(Boolean(orderId));
  const [selected, setSelected] = useState(0);
  const [paying, setPaying] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [toast, setToast] = useState("");
  const handled = useRef(false);
  const wasReturn = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const s = loadLandPricingSession();
    setSession(s);
    setReady(true);

    if (!orderId) return;
    wasReturn.current = true;

    // Back from Cashfree checkout. confirm-payment checks the order with
    // Cashfree server side and settles the request (paid, accepted, plan
    // recorded, customer notified), as the app does.
    const settle = async () => {
      let pendingId: string | null = null;
      try {
        pendingId = sessionStorage.getItem(PENDING_KEY);
      } catch {
        pendingId = null;
      }
      const idx = s?.properties.findIndex((p) => p.requestId === pendingId) ?? -1;
      const prop = idx >= 0 && s ? s.properties[idx] : null;
      if (idx >= 0) setSelected(idx);

      const markPaid = () => {
        if (s && idx >= 0) {
          const properties = s.properties.map((p, i) => (i === idx ? { ...p, paid: true } : p));
          const next = { ...s, properties };
          setSession(next);
          saveLandPricingSession(next);
        }
        try {
          sessionStorage.removeItem(PENDING_KEY);
        } catch {
          /* ignore */
        }
        setResult("success");
      };

      try {
        if (pendingId) {
          await landProtectionApi.confirmPayment(pendingId, {
            orderId,
            planTitle: prop?.plan?.name,
            planAmount: prop?.plan?.offer,
          });
          markPaid();
        } else {
          const res = await paymentsApi.verifyPayment(orderId);
          if (res.orderStatus === "PAID") markPaid();
          else setResult("failed");
        }
      } catch (err) {
        console.error("Payment verification failed", err);
        // Tell an unpaid order apart from a paid one we could not settle.
        try {
          const res = await paymentsApi.verifyPayment(orderId);
          setResult(res.orderStatus === "PAID" ? "verify" : "failed");
        } catch {
          setResult("verify");
        }
      } finally {
        setVerifying(false);
        router.replace("/land-pricing");
      }
    };
    settle();
  }, [orderId, router]);

  // No properties to price: back to the form, or (after a session-less
  // payment return has been acknowledged) to My Requests.
  useEffect(() => {
    if (ready && !verifying && !session && !result) {
      router.replace(wasReturn.current ? "/profile" : "/land-protection-quote");
    }
  }, [ready, verifying, session, result, router]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const pay = async (index: number) => {
    const prop = session?.properties[index];
    if (!prop?.plan || prop.paid || !prop.requestId) return;
    if (!(prop.plan.offer > 0)) {
      setToast("This plan has no price yet. Please contact us.");
      return;
    }
    // The properties were saved before payment; paying still needs a live login.
    if (!requireAuth(SUBMIT_LOGIN_NOTE)) return;
    setPaying(true);
    try {
      const order = await paymentsApi.createOrder(
        prop.plan.offer,
        `Land Protection - ${prop.plan.name}`,
        prop.requestId,
      );
      if (!order?.paymentSessionId) throw new Error("No payment session");
      // Keep the request id across the redirect so the return can settle it.
      sessionStorage.setItem(PENDING_KEY, prop.requestId);
      const cashfree = await load({ mode: CASHFREE_MODE });
      await cashfree.checkout({
        paymentSessionId: order.paymentSessionId,
        redirectTarget: "_self",
      });
    } catch (err) {
      console.error("Payment initiation failed", err);
      setToast("Failed to create payment order");
      setPaying(false);
    }
  };

  const finish = () => {
    clearLandPricingSession();
    router.push("/profile");
  };

  const props = session?.properties ?? [];
  const sel = props[selected];
  const eligible = props.filter((p) => p.plan);
  const paidCount = eligible.filter((p) => p.paid).length;
  const allDone = eligible.length > 0 && paidCount === eligible.length;

  const band = (
    <div className="ph-band">
      <div className="wrap">
        <div className="crumb">
          <Link href="/">Home</Link>
          <Ms n="chevron_right" />
          <Link href="/profile">My Requests</Link>
          <Ms n="chevron_right" />
          <span style={{ color: "var(--ink)" }}>Land Protection</span>
        </div>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap" }}>
          <div>
            <h1 className="h1">Your Properties</h1>
            <p className="muted" style={{ marginTop: 4 }}>
              Pick a property to see its Land Protection plan.
            </p>
          </div>
          <span className="pill grey">
            <Ms n="verified_user" />
            Land Protection
          </span>
        </div>
      </div>
    </div>
  );

  const modals = (
    <>
      {result === "success" && (
        <Modal className="modal center xs" onClose={() => setResult(null)}>
          <div className="mb">
            <div className="result-ic ok">
              <Ms n="check_circle" f />
            </div>
            <div className="h3">Payment Successful!</div>
            <p className="muted" style={{ marginTop: 8 }}>
              Payment completed! Our team will start the process.
            </p>
          </div>
          <div className="mf full">
            <button
              type="button"
              className="btn p"
              onClick={() => {
                setResult(null);
                if (!session) router.push("/profile");
              }}
            >
              Continue
            </button>
          </div>
        </Modal>
      )}
      {result === "failed" && (
        <Modal className="modal center xs" onClose={() => setResult(null)}>
          <div className="mb">
            <div className="result-ic fail">
              <Ms n="error" f />
            </div>
            <div className="h3">Payment failed. Please retry.</div>
          </div>
          <div className="mf full">
            <button type="button" className="btn g" onClick={() => setResult(null)}>
              Close
            </button>
            <button
              type="button"
              className="btn p"
              onClick={() => {
                setResult(null);
                pay(selected);
              }}
            >
              Retry
            </button>
          </div>
        </Modal>
      )}
      {result === "verify" && (
        <Modal className="modal center xs" onClose={() => setResult(null)}>
          <div className="mb">
            <div className="result-ic wait">
              <Ms n="sync_problem" f />
            </div>
            <div className="h3">Payment succeeded but verification failed. Contact support.</div>
          </div>
          <div className="mf full">
            <button type="button" className="btn g" onClick={() => setResult(null)}>
              Close
            </button>
            <a className="btn wa" href="https://wa.me/919948764666" target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon size={18} />
              Contact support
            </a>
          </div>
        </Modal>
      )}
      {toast && <Toast text={toast} bad />}
    </>
  );

  if (!ready || verifying) {
    return (
      <>
        {band}
        <main className="wrap">
          <Loading text={verifying ? "Verifying your payment..." : "Loading your properties..."} />
        </main>
      </>
    );
  }

  if (!session || !sel) {
    return (
      <>
        {band}
        <main className="wrap">
          <Loading text="Loading your properties..." />
        </main>
        {modals}
      </>
    );
  }

  const plan = sel.plan;
  const pct = plan ? discountPct(plan) : 0;

  return (
    <>
      {band}
      <main className="wrap">
        <div className="split" style={{ marginTop: 28 }}>
          <div className="stack g16">
            <div className="props" role="tablist">
              {props.map((p, i) => {
                const on = i === selected;
                const cls = on ? "prop on" : p.paid ? "prop paid" : !p.plan ? "prop ne" : "prop ";
                const icon = p.paid ? "check_circle" : !p.plan && !on ? "info" : null;
                return (
                  <button
                    key={p.requestId}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    className={cls}
                    onClick={() => setSelected(i)}
                  >
                    {icon && <Ms n={icon} />}
                    Property {i + 1}
                  </button>
                );
              })}
            </div>

            <div className="card pad stack g12">
              <div className="row" style={{ alignItems: "flex-start" }}>
                <Ms n="location_on" />
                <span style={{ fontWeight: 600 }}>
                  {sel.location}
                  {sel.pincode && !sel.location.includes(sel.pincode) ? ` ${sel.pincode}` : ""}
                </span>
              </div>
              <div className="row">
                <Ms n="square_foot" />
                <span style={{ fontWeight: 600 }}>Area: {sel.area}</span>
              </div>
            </div>

            {plan ? (
              <div className="planc">
                <div className="top">
                  <div>
                    <div className="nm">{plan.name}</div>
                    <div className="rg">{planRange(plan)}</div>
                  </div>
                  {pct > 0 && (
                    <span className="pill orange" style={{ marginLeft: "auto" }}>
                      {pct}% OFF
                    </span>
                  )}
                </div>
                <div className="price">
                  <b className="num">{formatINR(plan.offer)}</b>
                  {plan.mrp > plan.offer && <s className="num">{formatINR(plan.mrp)}</s>}
                </div>
                <div className="ftr">
                  {plan.features.map((f) => (
                    <div key={f}>
                      <Ms n="check_circle" f />
                      {f}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="card">
                <div className="empty">
                  <span className="ibox" style={{ background: "var(--amber-soft)", color: "var(--amber)" }}>
                    <Ms n="support_agent" />
                  </span>
                  <div className="h3">Pricing not available for this property</div>
                  <p className="muted">Thanks! Our Landwalaa team will reach out to you shortly.</p>
                </div>
              </div>
            )}
          </div>

          <aside className="sticky stack g16">
            {plan && allDone ? (
              <div className="card pad stack g12">
                <div className="lbl">Payment summary</div>
                <div className="kv">
                  <span>Properties paid</span>
                  <b>
                    {paidCount} of {eligible.length} eligible
                  </b>
                </div>
                <button
                  type="button"
                  className="btn block l"
                  style={{ background: "var(--green)", color: "#fff" }}
                  onClick={finish}
                >
                  All Done ✓
                </button>
              </div>
            ) : plan && sel.paid ? (
              <div className="card pad">
                <div className="state-c">
                  <span className="result-ic ok" style={{ width: 52, height: 52, borderRadius: 16, margin: 0 }}>
                    <Ms n="check_circle" f />
                  </span>
                  <div>
                    <div className="h4">Payment completed!</div>
                    <div className="muted small">Our team will start the process.</div>
                  </div>
                </div>
              </div>
            ) : plan ? (
              <div className="card pad stack g12">
                <div className="lbl">Payment summary</div>
                <div>
                  <div className="kv">
                    <span>Property</span>
                    <b>Property {selected + 1}</b>
                  </div>
                  <div className="kv">
                    <span>Plan</span>
                    <b>Land Protection - {plan.name}</b>
                  </div>
                  <div className="kv">
                    <span>Price</span>
                    <b className="num">{formatINR(plan.mrp)}</b>
                  </div>
                  {pct > 0 && (
                    <div className="kv">
                      <span>Discount</span>
                      <b style={{ color: "var(--green)" }}>{pct}% OFF</b>
                    </div>
                  )}
                  <div className="kv">
                    <span style={{ color: "var(--ink)", fontWeight: 800 }}>To pay</span>
                    <b className="num" style={{ fontSize: 20, color: "var(--navy)" }}>
                      {formatINR(plan.offer)}
                    </b>
                  </div>
                </div>
                <button type="button" className="btn p block l" disabled={paying} onClick={() => pay(selected)}>
                  {paying ? (
                    <>
                      <Ms n="progress_activity" className="v2-spin" />
                      Processing...
                    </>
                  ) : (
                    `Pay ${formatINR(plan.offer)} for Property ${selected + 1}`
                  )}
                </button>
                <div className="row small muted" style={{ justifyContent: "center", gap: 6 }}>
                  <Ms n="lock" />
                  Secure payment via Cashfree
                </div>
              </div>
            ) : null}
            <HelpCard title="Questions about plans?" />
          </aside>
        </div>
      </main>
      {modals}
    </>
  );
}

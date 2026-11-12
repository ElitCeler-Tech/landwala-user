import { LandPricingPlan } from "@/lib/api";

/** The request id being paid for, kept across the Cashfree redirect. Same key
 *  the quote page has always used, so an older return still settles. */
export const PENDING_KEY = "landProtectionPendingRequest";
const SESSION_KEY = "landPricingSession";

// Must match the backend's CASHFREE_ENV. Defaults to sandbox.
export const CASHFREE_MODE: "sandbox" | "production" =
  process.env.NEXT_PUBLIC_CASHFREE_MODE === "production" ? "production" : "sandbox";

export interface PricedProperty {
  /** The land protection request created for this property. */
  requestId: string;
  location: string;
  /** Free text, e.g. "200 Sq. Yards". */
  area: string;
  pincode: string;
  /** Null when no plan covers it (outside area, too large or Acres). */
  plan: LandPricingPlan | null;
  paid: boolean;
}

export interface LandPricingSession {
  fullName: string;
  phone: string;
  properties: PricedProperty[];
}

export function saveLandPricingSession(s: LandPricingSession) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
  } catch {
    // Storage can be unavailable (private mode); the page still works until reload.
  }
}

export function loadLandPricingSession(): LandPricingSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LandPricingSession;
    return Array.isArray(parsed?.properties) ? parsed : null;
  } catch {
    return null;
  }
}

export function clearLandPricingSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export function formatINR(n: number) {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

/** Plan ranges read "100 to 300 Sq. Yards" in the v2 copy, whatever dash the source uses. */
export function planRange(plan: LandPricingPlan) {
  return plan.range.replace(/\s*[–—-]\s*/g, " to ");
}

export function discountPct(plan: LandPricingPlan) {
  if (!(plan.mrp > plan.offer) || plan.mrp <= 0) return 0;
  return Math.round(((plan.mrp - plan.offer) / plan.mrp) * 100);
}

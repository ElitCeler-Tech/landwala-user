"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { propertiesApi, Property } from "@/lib/api";
import { useWishlist } from "@/hooks/useWishlist";
import { HOME_BUDGETS, propertyTypeLabel, propertyTypeValue } from "@/lib/buyFilters";
import PropertyCard, { PropertyCardSkeleton } from "@/components/home/PropertyCard";
import { exploreHref } from "@/components/home/BuyMenu";

const SHOWN = 3;

/**
 * Find property in your budget: price tabs, real listings for the picked range
 * (GET /properties with minPrice and maxPrice) and a "View all" card. Many live
 * prices carry the wrong unit, so the only count shown is what was fetched.
 */
export default function BudgetSection() {
  const [pick, setPick] = useState(HOME_BUDGETS[1].key);
  const [byKey, setByKey] = useState<Record<string, Property[] | "failed">>({});
  const { isWishlisted, toggle } = useWishlist("PROPERTY");
  const budget = HOME_BUDGETS.find((b) => b.key === pick) ?? HOME_BUDGETS[1];
  const got = byKey[pick];

  useEffect(() => {
    if (byKey[pick] !== undefined) return;
    let cancelled = false;
    const b = HOME_BUDGETS.find((x) => x.key === pick);
    if (!b) return;
    const params: Parameters<typeof propertiesApi.getProperties>[0] = { page: 1, limit: 24 };
    if (b.minPrice != null) params.minPrice = b.minPrice;
    if (b.maxPrice != null) params.maxPrice = b.maxPrice;
    propertiesApi
      .getProperties(params)
      .then((r) => !cancelled && setByKey((m) => ({ ...m, [pick]: r.data ?? [] })))
      .catch(() => !cancelled && setByKey((m) => ({ ...m, [pick]: "failed" })));
    return () => {
      cancelled = true;
    };
  }, [pick, byKey]);

  const list = Array.isArray(got) ? got : [];
  const loading = got === undefined;
  const href = exploreHref({ minPrice: budget.minPrice, maxPrice: budget.maxPrice });

  // Chip for the most common type among the fetched listings.
  const typeCount = new Map<string, number>();
  for (const p of list) {
    if (p.category) {
      const v = propertyTypeValue(p.category);
      typeCount.set(v, (typeCount.get(v) ?? 0) + 1);
    }
  }
  const topType = [...typeCount.entries()].sort((a, b) => b[1] - a[1])[0];
  const thumbs = list.map((p) => p.images?.[0]).filter(Boolean).slice(0, 3) as string[];

  return (
    <section className="sec">
      <div className="sec-h">
        <div>
          <h2 className="h2">Find property in your budget</h2>
          <p className="sh">Pick a range to see what it buys today</p>
        </div>
        <Link className="more" href="/explore-plot">All price ranges<span className="ms">chevron_right</span></Link>
      </div>
      <div className="o1">
        <div className="pills" role="tablist" aria-label="Budget">
          {HOME_BUDGETS.map((b) => (
            <button
              key={b.key}
              type="button"
              role="tab"
              aria-selected={b.key === pick}
              className={b.key === pick ? "on" : ""}
              onClick={() => setPick(b.key)}
            >
              <small>{b.tag}</small>
              {b.label}
            </button>
          ))}
        </div>
        <div className="rail o1r">
          {loading
            ? [0, 1, 2].map((i) => <PropertyCardSkeleton key={i} />)
            : list.slice(0, SHOWN).map((p) => (
                <PropertyCard key={p.id} prop={p} isWishlisted={isWishlisted(p.id)} onToggleWishlist={toggle} />
              ))}
          {!loading && list.length === 0 && (
            <div className="none">
              <span className="ms">{got === "failed" ? "wifi_off" : "search_off"}</span>
              <b>{got === "failed" ? "Listings did not load" : "No listings in this range yet"}</b>
              <small>{got === "failed" ? "Check your connection and try again." : "Try another range, or see every listing."}</small>
            </div>
          )}
          {!loading && (
            <Link className="more" href={href}>
              {thumbs.length > 0 && (
                <div className="thm">
                  {thumbs.map((src) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={src} src={src} alt="" />
                  ))}
                </div>
              )}
              <b>{list.length} {list.length === 1 ? "property" : "properties"}</b>
              <small>in {budget.label}</small>
              <div className="mc">
                {topType && <span>{propertyTypeLabel(topType[0])} {topType[1]}</span>}
                <span>Hyderabad</span>
              </div>
              <span className="vb">View all<span className="ms">arrow_forward</span></span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

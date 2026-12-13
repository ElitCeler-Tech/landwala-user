"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Property } from "@/lib/api";
import { HOME_BUDGETS, propertyTypeLabel } from "@/lib/buyFilters";
import { prettyPriceRange } from "@/lib/priceRange";
import {
  loadFeaturedListing,
  loadLocalities,
  loadTypeCounts,
  LocalityStat,
  TypeCount,
} from "@/lib/homeStats";

/** Material icon per property type value. */
export const TYPE_ICONS: Record<string, string> = {
  "Open Plots": "landscape",
  "Residential House": "house",
  Villas: "villa",
  Apartments: "apartment",
  Farmhouse: "cottage",
  "Agriculture Land": "agriculture",
  Farmlands: "grass",
};

/** /explore-plot with filters picked. */
export function exploreHref(q: { type?: string; minPrice?: number | null; maxPrice?: number | null; q?: string }) {
  const sp = new URLSearchParams();
  if (q.type) sp.set("type", q.type);
  if (q.minPrice != null) sp.set("minPrice", String(q.minPrice));
  if (q.maxPrice != null) sp.set("maxPrice", String(q.maxPrice));
  if (q.q) sp.set("q", q.q);
  const s = sp.toString();
  return s ? `/explore-plot?${s}` : "/explore-plot";
}

/** Sort by count, most first; types with no listings go last. Stable for ties. */
export function byCount(a: TypeCount, b: TypeCount) {
  return b.count - a.count;
}

function badgeFor(p: Property): string {
  const field = (p.overviewFields ?? []).find((f) => /approv|rera/i.test(`${f.label} ${f.value}`));
  return (field?.value || (p.isFeatured ? "Featured" : "New listing")).toUpperCase();
}

function sizeFor(p: Property): string {
  const field = (p.overviewFields ?? []).find((f) => /size|area|sq|acre|gunta/i.test(`${f.label} ${f.value}`));
  return field?.value ?? "";
}

/** The header's Buy menu (design: "Header: the Buy menu when opened on desktop"). Loads on first open. */
export default function BuyMenu({ active }: { active: boolean }) {
  const [types, setTypes] = useState<TypeCount[] | null>(null);
  const [areas, setAreas] = useState<LocalityStat[] | null>(null);
  const [feat, setFeat] = useState<Property | null>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    loadTypeCounts().then((t) => !cancelled && setTypes([...t].sort(byCount))).catch(() => {});
    loadLocalities().then((a) => !cancelled && setAreas(a)).catch(() => {});
    loadFeaturedListing().then((p) => !cancelled && setFeat(p)).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [active]);

  const size = feat ? sizeFor(feat) : "";
  const price = feat ? prettyPriceRange(feat.priceRange) : "";

  return (
    <div className="dd-m mega" role="menu">
      <div>
        <h6>Property type</h6>
        <ul>
          {(types ?? []).map((t) => (
            <li key={t.value}>
              <Link href={exploreHref({ type: t.value })}>
                <span className="l"><span className="ms">{TYPE_ICONS[t.value] ?? "home_work"}</span>{propertyTypeLabel(t.value)}</span>
                <small>{t.count > 0 ? t.count : "Soon"}</small>
              </Link>
            </li>
          ))}
          {!types && [0, 1, 2, 3, 4].map((i) => <li key={i} className="skl" />)}
        </ul>
      </div>
      <div>
        <h6>Budget</h6>
        <ul>
          {HOME_BUDGETS.map((b) => (
            <li key={b.key}>
              <Link href={exploreHref({ minPrice: b.minPrice, maxPrice: b.maxPrice })}>{b.label}</Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h6>Popular areas</h6>
        <ul>
          {(areas ?? []).map((a) => (
            <li key={a.name}>
              <Link href={exploreHref({ q: a.name })}>{a.name}<small>{a.count}</small></Link>
            </li>
          ))}
          {!areas && [0, 1, 2, 3, 4].map((i) => <li key={i} className="skl" />)}
        </ul>
      </div>
      {feat ? (
        <Link className="feat" href={`/property-details/${feat.id}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={feat.images[0]} alt="" />
          <div>
            <small>{badgeFor(feat)}</small>
            <b>{feat.title.replace(/\s+-\s+/g, ", ")}</b>
            <span>{[size, price].filter(Boolean).join(" · ")}</span>
          </div>
        </Link>
      ) : (
        <div className="feat skl" />
      )}
    </div>
  );
}

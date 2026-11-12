"use client";

import Link from "next/link";
import type { Property } from "@/lib/api";
import { prettyPriceRange } from "@/lib/priceRange";

const FALLBACK_IMG = "https://placehold.co/900x620/E8EDF3/7B8899?text=LandWalaa";

/** Photo badge: an approval field (HMDA, DTCP, RERA) when the listing has one, else Featured. */
function badgeFor(p: Property): string | null {
  const field = (p.overviewFields ?? []).find((f) => /approv|rera/i.test(`${f.label} ${f.value}`));
  if (field?.value) return field.value;
  return p.isFeatured ? "Featured" : null;
}

/** Size and facing chips from the admin overview fields, in their display order. */
function tagsFor(p: Property): string[] {
  return [...(p.overviewFields ?? [])]
    .filter((f) => f.value && !/approv|rera/i.test(`${f.label} ${f.value}`))
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .slice(0, 2)
    .map((f) => (/facing/i.test(f.label) && !/facing/i.test(f.value) ? `${f.value} facing` : f.value));
}

/** v2 property card (.pc), the card every listing rail and grid uses. */
export default function PropertyCard({
  prop,
  isWishlisted,
  onToggleWishlist,
}: {
  prop: Property;
  isWishlisted?: boolean;
  onToggleWishlist?: (id: string) => void;
}) {
  const badge = badgeFor(prop);
  const tags = tagsFor(prop);
  const place = prop.locationAddress || [prop.city, prop.state].filter(Boolean).join(", ");

  return (
    <Link className="pc" href={`/property-details/${prop.id}`}>
      <div className="ph">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={prop.images?.[0] || FALLBACK_IMG} alt={prop.title} loading="lazy" />
        {badge && <span className="pill white">{badge}</span>}
        {onToggleWishlist && (
          <button
            type="button"
            className={`wish${isWishlisted ? " on" : ""}`}
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={!!isWishlisted}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleWishlist(prop.id);
            }}
          >
            <span className={isWishlisted ? "ms f" : "ms"}>favorite</span>
          </button>
        )}
      </div>
      <div className="bd">
        <div className="t">{prop.title}</div>
        {place && (
          <div className="loc">
            <span className="ms">location_on</span>
            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{place}</span>
          </div>
        )}
        {tags.length > 0 && (
          <div className="tags">
            {tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        )}
        <div className="pf">
          <span className="pr">{prettyPriceRange(prop.priceRange)}</span>
          <span className="go"><span className="ms">arrow_forward</span></span>
        </div>
      </div>
    </Link>
  );
}

/** Loading placeholder with the same footprint as a card. */
export function PropertyCardSkeleton() {
  return (
    <div className="pc sk" aria-hidden="true">
      <div className="ph" />
      <div className="bd" style={{ gap: 10 }}>
        <div className="bar" style={{ width: "80%" }} />
        <div className="bar" style={{ width: "55%" }} />
        <div className="bar" style={{ width: "40%", marginTop: 14 }} />
      </div>
    </div>
  );
}

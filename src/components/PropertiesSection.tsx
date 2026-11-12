"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { propertiesApi, Property, PropertiesResponse } from "@/lib/api";
import { useWishlist } from "@/hooks/useWishlist";
import { useAuthStore } from "@/store/authStore";
import { useMounted } from "@/components/Header";
import PropertyCard, { PropertyCardSkeleton } from "@/components/home/PropertyCard";
import { distanceKm, useHomeLocation, DEFAULT_PLACE } from "@/components/home/homeLocation";

export type PropertiesVariant =
  | "nearby"
  | "latest"
  | "featured"
  | "recently-viewed"
  | "trending"
  | "hot-sale"
  | "most-viewed";

const FETCHERS: Record<PropertiesVariant, (limit: number) => Promise<PropertiesResponse>> = {
  nearby: (limit) => propertiesApi.getProperties({ limit }),
  latest: (limit) => propertiesApi.getLatestListings({ limit, page: 1 }),
  featured: (limit) => propertiesApi.getFeaturedListings({ limit, page: 1 }),
  "recently-viewed": (limit) => propertiesApi.getRecentlyViewed(limit),
  trending: (limit) => propertiesApi.getTrending({ limit, page: 1 }),
  "hot-sale": (limit) => propertiesApi.getHotSale({ limit, page: 1 }),
  "most-viewed": (limit) => propertiesApi.getMostViewed(limit),
};

/** Small pill over the heading, as the design's activity rails carry. */
export interface RailPill {
  icon: string;
  label: string;
  tone: "orange" | "soft" | "grey";
  filled?: boolean;
}

/**
 * A home listing rail (design: .sec > .sec-h + .rail of .pc cards).
 * Rails hide themselves when the backend returns nothing, as the app does.
 */
export default function PropertiesSection({
  title,
  subtitle,
  pill,
  variant = "nearby",
  viewAllHref = "/latest-listings",
  showViewAll = true,
  limit = 10,
  id,
}: {
  title: string;
  subtitle?: string;
  pill?: RailPill;
  variant?: PropertiesVariant;
  viewAllHref?: string;
  showViewAll?: boolean;
  limit?: number;
  id?: string;
}) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const { isWishlisted, toggle } = useWishlist("PROPERTY");
  const { isAuthenticated } = useAuthStore();
  const mounted = useMounted();
  const storedPlace = useHomeLocation((s) => s.place);
  const place = mounted ? storedPlace : DEFAULT_PLACE;

  // Recently viewed is per account: the endpoint 401s for visitors, so skip it.
  const skip = variant === "recently-viewed" && mounted && !isAuthenticated;

  useEffect(() => {
    if (!mounted || skip) return;
    let cancelled = false;
    FETCHERS[variant](limit)
      .then((response) => {
        if (cancelled) return;
        setProperties(response.data ?? []);
        setFailed(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error(`Error fetching ${variant} properties:`, err);
        setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [variant, limit, mounted, skip]);

  // Nearby: closest to the chosen home location first; listings without a pin keep their order last.
  const shown =
    variant === "nearby"
      ? [...properties].sort((a, b) => {
          const da = a.latitude && a.longitude ? distanceKm(place.lat, place.lng, a.latitude, a.longitude) : Infinity;
          const db = b.latitude && b.longitude ? distanceKm(place.lat, place.lng, b.latitude, b.longitude) : Infinity;
          return da - db;
        })
      : properties;

  if (skip) return null;
  if (!loading && (failed || shown.length === 0)) return null;

  const sub = subtitle ?? (variant === "nearby" ? `Close to ${place.name}` : undefined);

  return (
    <section className="sec" id={id}>
      <div className="sec-h">
        {pill || sub ? (
          <div>
            {pill && (
              <span className={`pill ${pill.tone}`} style={{ marginBottom: 8 }}>
                <span className={pill.filled ? "ms f" : "ms"}>{pill.icon}</span>
                {pill.label}
              </span>
            )}
            <h2 className="h2">{title}</h2>
            {sub && <div className="muted" style={{ marginTop: 2 }}>{sub}</div>}
          </div>
        ) : (
          <h2 className="h2">{title}</h2>
        )}
        {showViewAll && (
          <Link className="more" href={viewAllHref}>
            View all<span className="ms">chevron_right</span>
          </Link>
        )}
      </div>
      <div className="rail">
        {loading
          ? [0, 1, 2, 3].map((i) => <PropertyCardSkeleton key={i} />)
          : shown.map((prop) => (
              <PropertyCard
                key={prop.id}
                prop={prop}
                isWishlisted={isWishlisted(prop.id)}
                onToggleWishlist={toggle}
              />
            ))}
      </div>
    </section>
  );
}

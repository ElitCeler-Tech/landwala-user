"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { propertyTypeLabel } from "@/lib/buyFilters";
import { loadAllListings, loadTypeCounts, TypeCount } from "@/lib/homeStats";
import { byCount, exploreHref } from "@/components/home/BuyMenu";

/** Photo per property type value (free Unsplash photos in public/v2/home). */
const PHOTOS: Record<string, string> = {
  "Open Plots": "cat_open_plots.jpg",
  "Residential House": "cat_residential_house.jpg",
  Villas: "cat_villas.jpg",
  Apartments: "cat_apartments.jpg",
  Farmhouse: "cat_farm_house.jpg",
  "Agriculture Land": "cat_agriculture_land.jpg",
  Farmlands: "cat_farmlands.jpg",
};

/** Browse by property type: picture cards with live counts, each opening Buy with that type picked. */
export default function Categories({ id }: { id?: string }) {
  const [types, setTypes] = useState<TypeCount[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const rail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    loadTypeCounts()
      .then((t) => !cancelled && setTypes([...t].sort(byCount)))
      .catch(() => !cancelled && setTypes([]));
    loadAllListings()
      .then((a) => !cancelled && setTotal(a.total))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const scroll = (dir: number) => {
    const el = rail.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  if (types && types.length === 0) return null;

  return (
    <section className="sec" id={id}>
      <div className="sec-h">
        <div>
          <h2 className="h2">Browse by property type</h2>
          <p className="sh">Pick a type to see every listing in it</p>
        </div>
        <div className="arrows">
          <button type="button" onClick={() => scroll(-1)} aria-label="Scroll back"><span className="ms">chevron_left</span></button>
          <button type="button" onClick={() => scroll(1)} aria-label="Scroll on"><span className="ms">chevron_right</span></button>
        </div>
      </div>
      <div className="ptypes" ref={rail}>
        {types
          ? types.map((t, i) => {
              const label = propertyTypeLabel(t.value);
              const photo = PHOTOS[t.value] ?? "cat_open_plots.jpg";
              const inner = (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/v2/home/${photo}`} alt="" loading="lazy" />
                  {i === 0 && t.count > 0 && <span className="hot">Most searched</span>}
                  <div className="tx">
                    {t.count > 0 && <div className="n">{t.count}</div>}
                    <b>{label}</b>
                    <span className="go">
                      {t.count > 0 ? <>Explore<span className="ms">arrow_forward</span></> : "Coming soon"}
                    </span>
                  </div>
                </>
              );
              return t.count > 0 ? (
                <Link key={t.value} className="ptype" href={exploreHref({ type: t.value })} aria-label={`${label}, ${t.count} listings`}>
                  {inner}
                </Link>
              ) : (
                <div key={t.value} className="ptype soon" aria-label={`${label}, coming soon`}>
                  {inner}
                </div>
              );
            })
          : [0, 1, 2, 3, 4].map((i) => <div key={i} className="ptype sk" aria-hidden="true" />)}
        <Link className="ptype all" href="/explore-plot">
          <div>
            <span className="ms big">grid_view</span>
            <b>View all</b>
            <small>{total != null ? `${total} listings` : "Every listing"}</small>
          </div>
        </Link>
      </div>
    </section>
  );
}

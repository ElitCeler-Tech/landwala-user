"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadLocalities, LocalityStat } from "@/lib/homeStats";
import { exploreHref } from "@/components/home/BuyMenu";

/**
 * Popular localities in Hyderabad: one map with Landwalaa pins and a numbered
 * list. Counts are worked out from the live listings' addresses and titles.
 * Map: © OpenStreetMap contributors (public/v2/map_hyd.jpg).
 */
export default function Localities() {
  const [rows, setRows] = useState<LocalityStat[] | null>(null);
  const [on, setOn] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadLocalities()
      .then((r) => !cancelled && setRows(r))
      .catch(() => !cancelled && setRows([]));
    return () => {
      cancelled = true;
    };
  }, []);

  if (rows && rows.length === 0) return null;
  const list = rows ?? [];

  return (
    <section className="sec">
      <div className="sec-h">
        <div>
          <h2 className="h2">Popular localities in Hyderabad</h2>
          <p className="sh">Where most of our listings are right now</p>
        </div>
        <Link className="more" href="/explore-plot"><span className="ms" style={{ fontSize: 17, marginRight: 4 }}>map</span>Open full map</Link>
      </div>
      <div className="loc2">
        <div className="lmap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/v2/map_hyd.jpg" alt="Map of Hyderabad" />
          {list.map((r, i) => (
            <button
              key={r.name}
              type="button"
              className={`lp2${i === on ? " on" : ""}`}
              style={{ left: `${r.x}%`, top: `${r.y}%`, zIndex: i === on ? 3 : 2 }}
              onClick={() => setOn(i)}
              aria-label={`${r.name}, ${r.count} listings`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="pinb"><img src="/v2/logo_mark.png" alt="" /></span>
              <b className="nb">{i + 1}</b>
              {i === on && <em>{r.name} · {r.count} {r.count === 1 ? "listing" : "listings"}</em>}
            </button>
          ))}
          <span className="cty">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/v2/logo_mark.png" alt="" style={{ width: 16 }} />
            Landwalaa listings in Hyderabad
          </span>
          <a className="osm2" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>
        </div>
        <div className="llist">
          {rows
            ? list.map((r, i) => (
                <Link
                  key={r.name}
                  className={`lr${i === on ? " on" : ""}`}
                  href={exploreHref({ q: r.name })}
                  onMouseEnter={() => setOn(i)}
                  onFocus={() => setOn(i)}
                >
                  <i>{i + 1}</i>
                  <div className="tx">
                    <b>{r.name}</b>
                    <small>{r.area}</small>
                    {r.chips.length > 0 && (
                      <div className="tys">
                        {r.chips.map((c) => (
                          <span key={c.text} className={c.price ? "ty pr" : "ty"}>{c.text}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="rt"><b>{r.count}</b><small>{r.count === 1 ? "listing" : "listings"}</small></div>
                  <span className="arw"><span className="ms">arrow_forward</span></span>
                </Link>
              ))
            : [0, 1, 2, 3, 4].map((i) => <div key={i} className="lr sk" aria-hidden="true" />)}
        </div>
      </div>
    </section>
  );
}

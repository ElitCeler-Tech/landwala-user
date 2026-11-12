"use client";

import { useEffect, useRef, useState } from "react";
import { Ms } from "./shared";

export interface PlaceSuggestion {
  label: string;
  sub: string;
  pincode: string;
}

/* Location suggestions come from Photon (OpenStreetMap), an autocomplete
   service that answers browser requests directly and needs no key. Results
   are biased to Hyderabad and kept to India, like the app's Places lookup. */
const PHOTON_URL = "https://photon.komoot.io/api/";

interface PhotonFeature {
  properties?: {
    name?: string;
    street?: string;
    locality?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
    countrycode?: string;
    postcode?: string;
  };
}

async function searchPlaces(query: string, signal: AbortSignal): Promise<PlaceSuggestion[]> {
  const url = `${PHOTON_URL}?q=${encodeURIComponent(query)}&limit=10&lang=en&lat=17.385&lon=78.4867`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const json = (await res.json()) as { features?: PhotonFeature[] };
  const seen = new Set<string>();
  const out: PlaceSuggestion[] = [];
  for (const f of json.features ?? []) {
    const p = f.properties ?? {};
    if ((p.countrycode ?? "").toUpperCase() !== "IN") continue;
    const parts = [p.name, p.locality, p.city || p.district || p.county, p.state].filter(
      (v, i, a): v is string => !!v && a.indexOf(v) === i,
    );
    const label = parts.join(", ");
    if (!label || seen.has(label)) continue;
    seen.add(label);
    const subParts = [p.city || p.district || p.county, p.state, p.country].filter(
      (v, i, a): v is string => !!v && a.indexOf(v) === i,
    );
    out.push({ label, sub: subParts.join(", "), pincode: (p.postcode ?? "").replace(/\s/g, "") });
    if (out.length >= 5) break;
  }
  return out;
}

export default function LocationSearch({
  value,
  onChange,
  onPick,
  err,
}: {
  value: string;
  onChange: (v: string) => void;
  onPick: (s: PlaceSuggestion) => void;
  err?: boolean;
}) {
  const [items, setItems] = useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [hl, setHl] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ctrl = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      ctrl.current?.abort();
    },
    [],
  );

  const lookup = (q: string) => {
    if (timer.current) clearTimeout(timer.current);
    ctrl.current?.abort();
    if (q.trim().length < 3) {
      setItems([]);
      setOpen(false);
      return;
    }
    timer.current = setTimeout(async () => {
      const c = new AbortController();
      ctrl.current = c;
      try {
        const res = await searchPlaces(q.trim(), c.signal);
        setItems(res);
        setHl(0);
        setOpen(res.length > 0);
      } catch {
        /* lookup is a convenience; typing a location by hand still works */
      }
    }, 500);
  };

  const pick = (s: PlaceSuggestion) => {
    onPick(s);
    setOpen(false);
    setItems([]);
  };

  return (
    <div className="loc-wrap">
      <label className="fl" htmlFor="sl-location">
        Search Location <i>*</i>
      </label>
      <div className={`field${err ? " err" : ""}`}>
        <Ms n="search" />
        <input
          id="sl-location"
          type="text"
          autoComplete="off"
          placeholder="Search Location"
          value={value}
          role="combobox"
          aria-expanded={open}
          aria-controls="sl-location-list"
          onChange={(e) => {
            onChange(e.target.value);
            lookup(e.target.value);
          }}
          onFocus={() => items.length > 0 && setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (!open || items.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHl((h) => (h + 1) % items.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHl((h) => (h - 1 + items.length) % items.length);
            } else if (e.key === "Enter") {
              e.preventDefault();
              pick(items[hl]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
        />
      </div>
      {open && items.length > 0 && (
        <div className="sugg" id="sl-location-list" role="listbox">
          {items.map((s, i) => (
            <div
              key={s.label}
              role="option"
              aria-selected={i === hl}
              className={i === hl ? "hl" : ""}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(s);
              }}
              onMouseEnter={() => setHl(i)}
            >
              <Ms n="location_on" />
              <span>
                {s.label}
                {s.sub && <small>{s.sub}</small>}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

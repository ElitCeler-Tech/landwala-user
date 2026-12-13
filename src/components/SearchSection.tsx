"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { propertiesApi, searchApi, Property } from "@/lib/api";
import { useWishlist } from "@/hooks/useWishlist";
import {
  FALLBACK_PROPERTY_TYPES,
  HOME_BUDGETS,
  propertyTypeLabel,
} from "@/lib/buyFilters";
import { loadPropertyTypes } from "@/lib/homeStats";
import PropertyCard from "@/components/home/PropertyCard";
import { nearestPlace, useHomeLocation } from "@/components/home/homeLocation";
import { exploreHref, TYPE_ICONS } from "@/components/home/BuyMenu";

/** The search card's switch, in order of use. Buy searches here; the others open their page. */
const MODES: { key: string; icon: string; label: string; short?: string; href?: string }[] = [
  { key: "buy", icon: "search", label: "Buy" },
  { key: "sell", icon: "sell", label: "Sell", href: "/sell-property" },
  { key: "layouts", icon: "holiday_village", label: "Layouts", href: "/layouts" },
  { key: "protect", icon: "shield", label: "Land Protection", short: "Protect", href: "/land-protection" },
  { key: "legal", icon: "gavel", label: "Legal and services", short: "Services", href: "/legal-verification" },
];

const POPULAR: { label: string; href: string }[] = [
  { label: "Open plots in Shamshabad", href: exploreHref({ type: "Open Plots", q: "Shamshabad" }) },
  { label: "Villas in Uppal", href: exploreHref({ type: "Villas", q: "Uppal" }) },
  { label: "HMDA approved", href: exploreHref({ q: "HMDA" }) },
  { label: "Under ₹ 50 L", href: exploreHref({ maxPrice: 5000000 }) },
];

const ANY_BUDGET = "Any budget";

/**
 * Home search bar. Typing searches as you go (GET /search, as before);
 * the Search button also applies property type and budget (GET /properties).
 */
export default function SearchSection({ children }: { children?: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [types, setTypes] = useState(FALLBACK_PROPERTY_TYPES);
  const [type, setType] = useState(FALLBACK_PROPERTY_TYPES[0]);
  const [locating, setLocating] = useState(false);
  const setPlace = useHomeLocation((s) => s.setPlace);
  const [budget, setBudget] = useState(ANY_BUDGET);
  const [results, setResults] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [shownFor, setShownFor] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const { isWishlisted, toggle } = useWishlist("PROPERTY");
  const seq = useRef(0);

  // Admin managed property types (GET /filter-options), same values listings store.
  useEffect(() => {
    let cancelled = false;
    loadPropertyTypes()
      .then((t) => {
        if (cancelled || !t.length) return;
        setTypes(t);
        setType((cur) => (t.includes(cur) ? cur : t[0]));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // GPS button: nearest known place becomes the home location and the search text.
  const locate = () => {
    if (!navigator.geolocation || locating) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const p = nearestPlace(pos.coords.latitude, pos.coords.longitude);
        setPlace(p);
        setQuery(p.name);
      },
      () => setLocating(false),
      { timeout: 10000, maximumAge: 300000 },
    );
  };

  // Search as you type, debounced.
  useEffect(() => {
    const t = setTimeout(async () => {
      const q = query.trim();
      const mine = ++seq.current;
      if (!q) {
        setResults([]);
        setShownFor(null);
        setFailed(false);
        return;
      }
      setLoading(true);
      try {
        const response = await searchApi.search(q);
        if (mine !== seq.current) return;
        setResults(
          (response.data ?? [])
            .filter((r) => r.type === "property" && r.property)
            .map((r) => r.property as Property),
        );
        setFailed(false);
        setShownFor(`"${q}"`);
      } catch (error) {
        if (mine !== seq.current) return;
        console.error("Search failed", error);
        setFailed(true);
        setShownFor(`"${q}"`);
      } finally {
        if (mine === seq.current) setLoading(false);
      }
    }, 500);
    return () => clearTimeout(t);
  }, [query]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const mine = ++seq.current;
    const q = query.trim();
    const params: Parameters<typeof propertiesApi.getProperties>[0] = { page: 1, limit: 24, propertyType: type };
    if (q) params.search = q;
    if (budget !== ANY_BUDGET) {
      const bounds = HOME_BUDGETS.find((b) => b.label === budget);
      if (bounds?.minPrice != null) params.minPrice = bounds.minPrice;
      if (bounds?.maxPrice != null) params.maxPrice = bounds.maxPrice;
    }
    setLoading(true);
    try {
      const response = await propertiesApi.getProperties(params);
      if (mine !== seq.current) return;
      setResults(response.data ?? []);
      setFailed(false);
    } catch (error) {
      if (mine !== seq.current) return;
      console.error("Search failed", error);
      setFailed(true);
    } finally {
      if (mine === seq.current) {
        setLoading(false);
        setShownFor([q && `"${q}"`, propertyTypeLabel(type), budget !== ANY_BUDGET && budget].filter(Boolean).join(", "));
      }
    }
  };

  const clear = () => {
    seq.current++;
    setQuery("");
    setResults([]);
    setShownFor(null);
    setFailed(false);
    setLoading(false);
  };

  return (
    <>
      <div className="hero">
        {children}
        <div className="seg3" role="tablist" aria-label="What do you want to do">
          {MODES.map((m) =>
            m.href ? (
              <Link key={m.key} href={m.href} role="tab" aria-selected={false}>
                <span className="ms">{m.icon}</span>
                <em className="d">{m.label}</em>
                <em className="m">{m.short ?? m.label}</em>
              </Link>
            ) : (
              <span key={m.key} className="on" role="tab" aria-selected>
                <span className="ms f">{m.icon}</span>
                <em className="d">{m.label}</em>
                <em className="m">{m.short ?? m.label}</em>
              </span>
            ),
          )}
        </div>
        <form className="sbox" onSubmit={submit} role="search">
          <label className="f">
            <span className="ms">search</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Area, village, landmark or project"
              aria-label="Area, village, landmark or project"
            />
            <button type="button" className="gps" onClick={locate} aria-label="Use my location" title="Use my location">
              <span className="ms">{locating ? "progress_activity" : "my_location"}</span>
            </button>
          </label>
          <label className="f">
            <span className="ms">{TYPE_ICONS[type] ?? "landscape"}</span>
            <div style={{ minWidth: 0 }}><small>Property type</small><b>{propertyTypeLabel(type)}<span className="ms">expand_more</span></b></div>
            <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Property type">
              {types.map((t) => (
                <option key={t} value={t}>{propertyTypeLabel(t)}</option>
              ))}
            </select>
          </label>
          <label className="f">
            <span className="ms">payments</span>
            <div style={{ minWidth: 0 }}><small>Budget</small><b>{budget}<span className="ms">expand_more</span></b></div>
            <select value={budget} onChange={(e) => setBudget(e.target.value)} aria-label="Budget">
              {[ANY_BUDGET, ...HOME_BUDGETS.map((h) => h.label)].map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="go" disabled={loading}>
            <span className="ms">search</span>
            {loading ? "Searching..." : "Search"}
          </button>
        </form>
        <div className="popular">
          <em>Popular:</em>
          {POPULAR.map((p) => (
            <Link key={p.label} href={p.href}>{p.label}</Link>
          ))}
        </div>
      </div>

      {shownFor !== null && (
        <section className="sres">
          <div className="sec-h" style={{ marginBottom: 14 }}>
            <div>
              <div className="h3">
                {failed ? "Search did not load" : `${results.length} ${results.length === 1 ? "property" : "properties"} found`}
              </div>
              <div className="muted small">For {shownFor}</div>
            </div>
            <button type="button" className="btn t" onClick={clear}><span className="ms">close</span>Clear</button>
          </div>
          {failed ? (
            <div className="card empty">
              <span className="ibox"><span className="ms">wifi_off</span></span>
              <div className="h4">We could not reach the server</div>
              <div className="muted small">Check your connection and search again.</div>
            </div>
          ) : results.length > 0 ? (
            <div className="cards">
              {results.map((p) => (
                <PropertyCard key={p.id} prop={p} isWishlisted={isWishlisted(p.id)} onToggleWishlist={toggle} />
              ))}
            </div>
          ) : (
            <div className="card empty">
              <span className="ibox"><span className="ms">search_off</span></span>
              <div className="h4">No properties found matching {shownFor}</div>
              <div className="muted small">Try another place, property type or budget.</div>
            </div>
          )}
        </section>
      )}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { propertiesApi, searchApi, Property } from "@/lib/api";
import { useWishlist } from "@/hooks/useWishlist";
import {
  FALLBACK_PRICE_RANGES,
  FALLBACK_PRICE_RANGE_BOUNDS,
  FALLBACK_PROPERTY_TYPES,
} from "@/lib/buyFilters";
import PropertyCard from "@/components/home/PropertyCard";

const ANY_BUDGET = "Any budget";

/**
 * Home search bar. Typing searches as you go (GET /search, as before);
 * the Search button also applies property type and budget (GET /properties).
 */
export default function SearchSection() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState(FALLBACK_PROPERTY_TYPES[0]);
  const [budget, setBudget] = useState(ANY_BUDGET);
  const [results, setResults] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [shownFor, setShownFor] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const { isWishlisted, toggle } = useWishlist("PROPERTY");
  const seq = useRef(0);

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
      const bounds = FALLBACK_PRICE_RANGE_BOUNDS[budget];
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
        setShownFor([q && `"${q}"`, type, budget !== ANY_BUDGET && budget].filter(Boolean).join(", "));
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
      <form className="sbar" onSubmit={submit} role="search">
        <label className="s">
          <span className="ms">search</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search plots near you"
            aria-label="Search plots near you"
          />
        </label>
        <label className="s">
          <span className="ms">landscape</span>
          <div style={{ minWidth: 0 }}><small>Property type</small><b>{type}</b></div>
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Property type">
            {FALLBACK_PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="s">
          <span className="ms">payments</span>
          <div style={{ minWidth: 0 }}><small>Budget</small><b>{budget}</b></div>
          <select value={budget} onChange={(e) => setBudget(e.target.value)} aria-label="Budget">
            {[ANY_BUDGET, ...FALLBACK_PRICE_RANGES].map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn p" disabled={loading}>
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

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

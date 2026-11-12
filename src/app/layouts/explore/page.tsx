"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { layoutsApi, Layout } from "@/lib/api";
import { Crumb, Ms, Spinner, Toast } from "@/components/v2/services2/svcUi";
import { useLayoutWishlist } from "@/components/v2/services2/useLayoutWishlist";
import { prettyPriceRange } from "@/lib/priceRange";

export default function LayoutsExplorePage() {
  const [layouts, setLayouts] = useState<Layout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const { favIds, busy, toggle, toast, clearToast } = useLayoutWishlist();

  useEffect(() => {
    const fetchLayouts = async () => {
      try {
        setLoading(true);
        const response = await layoutsApi.getLayouts();
        setLayouts(response.data);
      } catch (err) {
        console.error("Error fetching layouts:", err);
        setError("Failed to load layouts");
      } finally {
        setLoading(false);
      }
    };

    fetchLayouts();
  }, []);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return layouts;
    return layouts.filter((l) => `${l.title} ${l.location}`.toLowerCase().includes(t));
  }, [layouts, q]);

  return (
    <>
      <Header />
      <div className="ph-band">
        <div className="wrap">
          <Crumb items={[{ label: "Home", href: "/" }, { label: "Services" }, { label: "Layouts", href: "/layouts" }]} />
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap" }}>
            <div>
              <h1 className="h1">Layouts</h1>
              <p className="muted" style={{ marginTop: 4 }}>
                Check all the layouts here
              </p>
            </div>
            <div className="field" style={{ width: 340, maxWidth: "100%" }}>
              <Ms n="search" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search layouts" aria-label="Search layouts" />
            </div>
          </div>
        </div>
      </div>
      <main className="wrap">
        <section className="sec" style={{ paddingTop: 28 }}>
          {loading ? (
            <div className="card">
              <div className="empty">
                <Spinner />
                <p className="muted small">Loading layouts...</p>
              </div>
            </div>
          ) : error ? (
            <div className="card">
              <div className="empty">
                <span className="ibox">
                  <Ms n="error" />
                </span>
                <div className="h4">{error}</div>
                <button type="button" className="btn g s" style={{ marginTop: 8 }} onClick={() => window.location.reload()}>
                  Try Again
                </button>
              </div>
            </div>
          ) : shown.length === 0 ? (
            <div className="card">
              <div className="empty">
                <span className="ibox">
                  <Ms n={q ? "search_off" : "grid_view"} />
                </span>
                <div className="h4">{q ? `No layouts matching "${q.trim()}"` : "No layouts available"}</div>
                {q && (
                  <button type="button" className="btn g s" style={{ marginTop: 8 }} onClick={() => setQ("")}>
                    Clear search
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="cards">
              {shown.map((layout) => {
                const on = favIds.has(layout.id);
                return (
                  <Link key={layout.id} className="lc" href={`/layouts/${layout.id}`}>
                    <div className="ph">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={layout.imageUrl} alt="" loading="lazy" />
                      <button
                        type="button"
                        className={`wish${on ? " on" : ""}`}
                        aria-label={on ? "Remove from wishlist" : "Add to wishlist"}
                        disabled={busy.has(layout.id)}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggle(layout.id);
                        }}
                      >
                        <Ms n="favorite" f={on} />
                      </button>
                    </div>
                    <div className="bd">
                      <div style={{ minWidth: 0 }}>
                        <div className="t">{layout.title}</div>
                        <div className="loc">
                          <Ms n="location_on" />
                          {layout.location}
                        </div>
                        <div className="pr">Land • {prettyPriceRange(layout.priceRange)}</div>
                      </div>
                      <span className="go">
                        <Ms n="arrow_forward" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>
      <Footer />
      <Toast toast={toast} onDone={clearToast} />
    </>
  );
}

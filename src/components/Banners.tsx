"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { bannersApi, Banner } from "@/lib/api";
import { prettyPriceRange } from "@/lib/priceRange";

function hrefFor(banner: Banner): string | null {
  if (banner.type === "PROPERTY") {
    const id = banner.propertyId || banner.property?.id;
    return id ? `/property-details/${id}` : null;
  }
  if (banner.type === "LAYOUT") {
    const id = banner.layoutId || banner.layout?.id;
    return id ? `/layouts/${id}` : null;
  }
  return null;
}

function imageFor(banner: Banner): string {
  if (banner.type === "PROPERTY") {
    if (banner.property?.images && banner.property.images.length > 0) return banner.property.images[0];
    return banner.property?.landLayoutImageUrl || banner.property?.brochureUrl || "";
  }
  if (banner.type === "LAYOUT") return banner.layout?.imageUrl || banner.layout?.layoutImageUrl || "";
  return "";
}

function titleFor(banner: Banner): string {
  if (banner.type === "PROPERTY") return banner.property?.title || "";
  if (banner.type === "LAYOUT") return banner.layout?.title || "";
  return "";
}

function priceFor(banner: Banner): string {
  if (banner.type === "PROPERTY") return prettyPriceRange(banner.property?.priceRange);
  if (banner.type === "LAYOUT") return prettyPriceRange(banner.layout?.priceRange);
  return "";
}

/** B1: admin hero banner carousel. One slide is one property or layout banner. */
export default function Banners() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(0);
  const router = useRouter();

  useEffect(() => {
    bannersApi
      .getBanners()
      .then((response) => {
        if (response.data) {
          setBanners([...response.data].sort((a, b) => a.displayOrder - b.displayOrder));
        }
      })
      .catch((error) => console.error("Failed to fetch banners", error))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [banners.length, current]);

  if (loading) {
    return (
      <section className="hero-wrap" aria-hidden="true">
        <div className="bn-hero sk" />
      </section>
    );
  }
  if (banners.length === 0) return null;

  const index = current % banners.length;
  const banner = banners[index];
  const href = hrefFor(banner);
  const img = imageFor(banner);
  const price = priceFor(banner);
  const isLayout = banner.type === "LAYOUT";

  const go = (step: number) => (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrent((prev) => (prev + step + banners.length) % banners.length);
  };

  return (
    <section className="hero-wrap">
      <div
        className="bn-hero"
        onClick={() => href && router.push(href)}
        role={href ? "link" : undefined}
        aria-label={titleFor(banner)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && <img key={img} src={img} alt="" />}
        <div className="scrim" />
        {banners.length > 1 && (
          <div className="ctl">
            <button type="button" onClick={go(-1)} aria-label="Previous banner"><span className="ms">chevron_left</span></button>
            <button type="button" onClick={go(1)} aria-label="Next banner"><span className="ms">chevron_right</span></button>
          </div>
        )}
        <div className="in">
          <div className="meta">
            <span className="pill glass">
              <span className="ms f">{isLayout ? "grid_view" : "landscape"}</span>
              {isLayout ? "Layout" : "Plot"}
            </span>
            <div className="t">{titleFor(banner)}</div>
            {price && <div className="p">{price}</div>}
          </div>
          <div className="side">
            {href && (
              <Link href={href} className="btn w l" onClick={(e) => e.stopPropagation()}>
                Explore Now<span className="ms">arrow_forward</span>
              </Link>
            )}
            {banners.length > 1 && (
              <div className="row">
                <span className="count">{index + 1} / {banners.length}</span>
                <div className="dots">
                  {banners.map((b, i) => (
                    <i
                      key={b.id}
                      className={i === index ? "on" : ""}
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrent(i);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** B3: Land Protection promo. */
export function ProtectionPromo() {
  return (
    <section className="sec">
      <div className="bn-promo dark">
        <div className="tx">
          <span className="pill glass" style={{ alignSelf: "flex-start" }}><span className="ms f">verified_user</span>Land Protection</span>
          <div className="h1">Stay connected to your land, wherever you are</div>
          <div className="list">
            <div><span className="ms f">photo_camera</span>Geo tagged photo and video updates every 15 days</div>
            <div><span className="ms f">fence</span>Boundary stone placement and survey alignment checks</div>
            <div><span className="ms f">notifications_active</span>Encroachment alerts the moment something changes</div>
          </div>
          <div className="row" style={{ flexWrap: "wrap" }}>
            <Link className="btn o l" href="/land-protection">Protect my land</Link>
            <Link className="btn t l" style={{ color: "#fff" }} href="/land-protection/videos"><span className="ms">play_circle</span>How it works</Link>
          </div>
        </div>
        <div className="pic">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&h=900&fit=crop" alt="" />
        </div>
      </div>
    </section>
  );
}

/** B3: Post for Free promo. */
export function PostPromo() {
  return (
    <section className="sec">
      <div className="bn-promo cream">
        <div className="tx">
          <span className="pill orange" style={{ alignSelf: "flex-start" }}><span className="ms f">sell</span>Post for Free</span>
          <div className="h1">Selling a plot? List it for free.</div>
          <p className="lead">Add photos, size and price. Our team reviews it before it goes live.</p>
          <div className="row">
            <Link className="btn p l" href="/list-property"><span className="ms">add_circle</span>Post your property</Link>
          </div>
        </div>
        <div className="pic" style={{ background: "#D7F2E2" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/v2/art-sell.png" alt="" style={{ objectFit: "contain", objectPosition: "bottom" }} />
        </div>
      </div>
    </section>
  );
}

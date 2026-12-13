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
      <section className="sec" aria-hidden="true">
        <div className="banner sk" />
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
    <section className="sec">
      <div
        className="banner"
        onClick={() => href && router.push(href)}
        role={href ? "link" : undefined}
        aria-label={titleFor(banner)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && <img key={img} src={img} alt="" />}
        <div className="bn-tx">
          <small>{isLayout ? "Layout" : "Plot"}</small>
          <b>{titleFor(banner)}</b>
          {price && <span>{price}</span>}
        </div>
        {banners.length > 1 && (
          <span className="bn-nav">
            <button type="button" onClick={go(-1)} aria-label="Previous banner"><span className="ms">chevron_left</span></button>
            <button type="button" onClick={go(1)} aria-label="Next banner"><span className="ms">chevron_right</span></button>
          </span>
        )}
        {href && (
          <Link href={href} className="bn-go" onClick={(e) => e.stopPropagation()}>
            Explore Now<span className="ms">arrow_forward</span>
          </Link>
        )}
        {banners.length > 1 && (
          <span className="bn-dots">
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
          </span>
        )}
      </div>
    </section>
  );
}

/** Land Protection promo: the dark one of the premium pair, with the "How Land Protection works" visual. */
export function ProtectionPromo() {
  return (
    <section className="sec">
      <div className="prm dark">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bgp" src="/v2/home/cat_agriculture_land.jpg" alt="" />
        <div className="pt">
          <span className="pp glass"><span className="ms f">verified_user</span>Land Protection</span>
          <h2 className="ph1">Stay connected to your land, wherever you are</h2>
          <p className="ld">Our field team visits your plot, checks the boundary and sends you proof. No travel needed.</p>
          <div className="fx">
            <span><span className="ms f">photo_camera</span>Photos every 15 days</span>
            <span><span className="ms f">fence</span>Boundary checks</span>
            <span><span className="ms f">notifications_active</span>Instant alerts</span>
          </div>
          <div className="brow">
            <Link className="pbtn" href="/land-protection">Protect my land<span className="ms">arrow_forward</span></Link>
            <Link className="pbtn ghost" href="/land-protection/videos"><span className="ms">play_circle</span>How it works</Link>
          </div>
        </div>
        <div className="pu">
          <div className="how3" aria-hidden="true">
            <div className="how-h"><b>How Land Protection works</b><span>Your plot, from setup to report</span></div>
            <div className="how-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/v2/art-protection.png" alt="" />
              <span className="stn" style={{ left: "20%", top: "60%" }} />
              <span className="stn" style={{ left: "77.5%", top: "60%" }} />
              <span className="stn" style={{ left: "89%", top: "96%" }} />
              <span className="stn" style={{ left: "10.5%", top: "96%" }} />
              <span className="cal c1" style={{ left: "77.5%", top: "60%" }}><i>1</i>Boundary stones</span>
              <span className="geo" style={{ left: "62%", top: "80%" }}><span className="ms f">photo_camera</span></span>
              <span className="cal c3" style={{ left: "62%", top: "80%" }}><i>3</i>Geo tagged photo</span>
            </div>
            <div className="how-s">
              <div><i>1</i><b>Survey and stones</b><small>We mark the boundary with stones on day one</small></div>
              <div><i>2</i><b>Visit every 15 days</b><small>A field officer walks the boundary</small></div>
              <div><i>3</i><b>Geo tagged proof</b><small>Photos and video with location and time</small></div>
              <div><i>4</i><b>Report and alerts</b><small>On your phone, the same day</small></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Post for Free promo: the light one of the premium pair, with a sample listing preview. */
export function PostPromo() {
  return (
    <section className="sec">
      <div className="prm light">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bgp" src="/v2/home/cat_open_plots.jpg" alt="" />
        <div className="pt">
          <span className="pp org"><span className="ms f">sell</span>Post for Free</span>
          <h2 className="ph1">Selling a plot? List it for free.</h2>
          <p className="ld">Reach buyers across Telangana. No brokerage, no listing fee.</p>
          <div className="fx">
            <span><i>1</i>Add photos, size and price</span>
            <span><i>2</i>We check the papers</span>
            <span><i>3</i>Buyers call you directly</span>
          </div>
          <div className="brow">
            <Link className="pbtn n" href="/list-property"><span className="ms">add_circle</span>Post your property</Link>
            <span className="free"><span className="ms f">verified</span>100% free</span>
          </div>
        </div>
        <div className="pu">
          <div className="lst" aria-hidden="true">
            <div className="li">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/v2/home/l_kollur.jpg" alt="" />
              <span className="lv"><i />Live</span>
            </div>
            <div className="lb">
              <b>Your plot, Kollur</b>
              <small><span className="ms">location_on</span>Kollur, Hyderabad</small>
              <div className="tg"><span>400 Sq. Yards</span><span>Open Plots</span></div>
              <div className="pr2">₹ 40 L to 60 L</div>
            </div>
            <div className="tl">
              <span className="ok"><span className="ms f">check_circle</span>Details added</span>
              <span className="ok"><span className="ms f">check_circle</span>Papers checked</span>
              <span className="ok"><span className="ms f">check_circle</span>Live for buyers</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

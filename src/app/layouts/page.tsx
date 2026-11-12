"use client";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { Crumb, Ms } from "@/components/v2/services2/svcUi";

const GETS = [
  { icon: "map", title: "Verified Maps", lines: ["Accurate plot boundaries", "Latest masterplan alignment"] },
  { icon: "verified", title: "Approvals Check", lines: ["RERA / DTCP / HMDA approvals", "Builder verification status"] },
  { icon: "park", title: "Amenities Overview", lines: ["Road widths, parks, facilities", "Nearby infrastructure map"] },
];

export default function LayoutsLandingPage() {
  return (
    <>
      <Header />
      <main className="wrap">
        <div style={{ paddingTop: 26 }}>
          <Crumb items={[{ label: "Home", href: "/" }, { label: "Services" }, { label: "Layouts" }]} />
        </div>
        <section className="svc-hero blue" style={{ marginTop: 12 }}>
          <div className="tx">
            <span className="pill grey" style={{ alignSelf: "flex-start" }}>
              <Ms n="grid_view" />
              Layouts
            </span>
            <h1 className="d1">Find RERA-Approved &amp; Builder-Verified Layouts</h1>
            <p className="lead">
              Browse curated layouts with clear boundaries, verified approvals, and accurate mapping, so you invest with confidence.
            </p>
            <div className="row" style={{ marginTop: 6 }}>
              <Link className="btn p l" href="/layouts/explore">
                Explore Layouts
                <Ms n="arrow_forward" />
              </Link>
            </div>
          </div>
          <div className="art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/v2/art-layouts.png" alt="" />
          </div>
        </section>
        <section className="sec">
          <div className="sec-h">
            <h2 className="h2">What You Get</h2>
          </div>
          <div className="how">
            {GETS.map((g) => (
              <div key={g.title} className="card">
                <span className="ibox">
                  <Ms n={g.icon} />
                </span>
                <div className="h4" style={{ marginTop: 6 }}>
                  {g.title}
                </div>
                {g.lines.map((l) => (
                  <p key={l} className="muted">
                    {l}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

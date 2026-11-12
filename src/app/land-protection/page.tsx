"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ServiceShell, { HelpCard, Ms } from "@/components/v2/services/ServiceShell";
import { contentApi } from "@/lib/api";

const FEATURES = [
  ["badge", "Ownership Verification", "We help you confirm the registered owner of the property."],
  ["fence", "Boundary Stone Placement", "We place boundary stones around your land to clearly mark the property limits and keep your land protected."],
  ["photo_camera", "Geo-Tagged Photo and Video Updates", "We capture regular geo-tagged photos and videos of your land every 15 days to keep you updated."],
  ["format_paint", "Plot No. Painting", "We provide personal plot no. painting to mark and identify your land clearly, preventing confusion and disputes."],
  ["cleaning_services", "Plot Cleaning", "We provide plot cleaning services every 2 months to keep your land neat, clean, and well-maintained."],
  ["straighten", "Survey Alignment Verification", "Our team confirms that your land boundaries are accurately marked according to government survey records."],
  ["notifications_active", "Encroachment Alerts", "LandWalaa notifies you if any unexpected activity is detected near your land, keeping you informed and protected."],
];

// Shown until the admin-managed land protection FAQs load (or if none exist).
const FALLBACK_FAQS = [
  { q: "How often will I get photos and videos of my land?", a: "We capture geo-tagged photos and videos of your land every 15 days. Each visit appears under Photos and Visit History." },
  { q: "How often is the plot cleaned?", a: "We provide plot cleaning services every 2 months to keep your land neat, clean, and well-maintained." },
  { q: "My land is measured in Acres. Can I get a price online?", a: "For land measured in Acres, our team will contact you shortly." },
  { q: "What if my land is outside your service area?", a: "Submit your details as usual. Our Landwalaa team will reach out to you shortly." },
];

export default function LandProtectionPage() {
  const [faqs, setFaqs] = useState(FALLBACK_FAQS);
  const [open, setOpen] = useState(0);

  useEffect(() => {
    contentApi
      .getFaqs("land-protection")
      .then((items) => {
        if (items?.length) {
          setFaqs(
            [...items]
              .sort((a, b) => a.displayOrder - b.displayOrder)
              .slice(0, 4)
              .map((f) => ({ q: f.question, a: f.answer })),
          );
        }
      })
      .catch(() => {});
  }, []);

  return (
    <ServiceShell>
      <main className="wrap">
        <section className="lp-hero">
          <div>
            <div className="crumb">
              <Link href="/">Home</Link>
              <Ms n="chevron_right" />
              Land Protection
            </div>
            <span className="pill orange">
              <Ms n="verified_user" f />
              Land Protection
            </span>
            <h1 className="d1" style={{ marginTop: 14 }}>
              Stay Connected to Your Land, Wherever You Are
            </h1>
            <p className="lead" style={{ marginTop: 14, maxWidth: 560 }}>
              LandWalaa ensures your property is safe by providing ownership verification, real-time
              monitoring, periodic inspections, boundary verification and protection against fraud and
              disputes. Your property remains safe even when you&apos;re far away.
            </p>
            <div className="row" style={{ marginTop: 24, flexWrap: "wrap" }}>
              <Link className="btn p l" href="/land-protection-quote">
                Continue
                <Ms n="arrow_forward" />
              </Link>
              <Link className="btn g l" href="/land-protection/videos">
                <Ms n="play_circle" />
                Watch how it works
              </Link>
            </div>
            <div className="links">
              <Link className="chip" href="/profile">
                <Ms n="history" />
                History
              </Link>
              <a className="chip" href="#lp-faqs">
                <Ms n="help" />
                FAQs
              </a>
            </div>
          </div>
          <div className="art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/v2/art-protection.png" alt="" style={{ paddingTop: 40 }} />
          </div>
        </section>

        <section className="sec">
          <div className="sec-h">
            <div>
              <div className="lbl">What you get</div>
              <h2 className="h2" style={{ marginTop: 4 }}>
                Seven ways we look after your land
              </h2>
            </div>
          </div>
          <div className="wyg">
            {FEATURES.map(([icon, title, desc]) => (
              <div className="card" key={title}>
                <span className="ibox">
                  <Ms n={icon} />
                </span>
                <div className="h4">{title}</div>
                <p>{desc}</p>
              </div>
            ))}
            <Link className="card cta" href="/land-protection-quote">
              <div>
                <div className="h4">Get your plan and price</div>
                <p style={{ marginTop: 6 }}>Tell us where your land is and how big it is.</p>
              </div>
              <span className="btn o block" style={{ marginTop: 14 }}>
                Continue
                <Ms n="arrow_forward" />
              </span>
            </Link>
          </div>
        </section>

        <section className="sec">
          <div className="bn-promo dark">
            <div className="tx">
              <span className="pill glass" style={{ alignSelf: "flex-start" }}>
                <Ms n="play_circle" f />
                Videos
              </span>
              <div className="h1">See how Land Protection works</div>
              <p className="muted" style={{ fontSize: 16 }}>
                Short videos from our team, then the FAQs, before you register.
              </p>
              <div className="row">
                <Link className="btn o l" href="/land-protection/videos">
                  <Ms n="play_arrow" />
                  Watch videos
                </Link>
              </div>
            </div>
            <div className="pic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&h=900&fit=crop"
                alt=""
              />
            </div>
          </div>
        </section>

        <section className="sec" id="lp-faqs">
          <div className="split">
            <div className="card pad">
              <div className="sec-h" style={{ marginBottom: 6 }}>
                <h2 className="h3">FAQs - Land Protection</h2>
                <Link className="more" href="/faqs">
                  All FAQs
                  <Ms n="chevron_right" />
                </Link>
              </div>
              {faqs.map((f, i) => (
                <div className="faq" key={f.q}>
                  <button
                    type="button"
                    className="q"
                    style={{ width: "100%", textAlign: "left" }}
                    aria-expanded={open === i}
                    onClick={() => setOpen(open === i ? -1 : i)}
                  >
                    {f.q}
                    <Ms n={open === i ? "remove" : "add"} />
                  </button>
                  {open === i && <div className="a" style={{ whiteSpace: "pre-line" }}>{f.a}</div>}
                </div>
              ))}
            </div>
            <div className="stack g16">
              <HelpCard title="Need help with Land Protection?" className="card pad help" />
              <div className="card pad">
                <div className="lbl">Already registered?</div>
                <div className="h4" style={{ marginTop: 6 }}>
                  Track your visits and reports
                </div>
                <p className="muted small" style={{ marginTop: 4 }}>
                  Every inspection shows up under Photos and Visit History in My Requests.
                </p>
                <Link className="btn g block" style={{ marginTop: 14 }} href="/profile">
                  <Ms n="history" />
                  Photos and Visit History
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </ServiceShell>
  );
}

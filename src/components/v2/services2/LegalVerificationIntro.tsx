"use client";

import Link from "next/link";
import { Crumb, HelpCard, Ms } from "./svcUi";

const NEEDED = [
  "Sale Deed / Title Deed",
  "Encumbrance Certificate (EC)",
  "Property Tax Receipt",
  "Link Documents (optional)",
  "Layout Approval Copy (optional)",
  "ID Proof, Aadhaar or PAN (optional)",
];

export default function LegalVerificationIntro({ onStart }: { onStart: () => void }) {
  return (
    <main className="wrap">
      <div style={{ paddingTop: 26 }}>
        <Crumb items={[{ label: "Home", href: "/" }, { label: "Services" }, { label: "Legal Verification" }]} />
      </div>
      <section className="svc-hero mint" style={{ marginTop: 12 }}>
        <div className="tx">
          <span className="pill grey" style={{ alignSelf: "flex-start" }}>
            <Ms n="gavel" />
            Legal Verification
          </span>
          <h1 className="d1">Make sure your land is legally safe</h1>
          <p className="lead">
            Share the property details and upload its documents. Our Legal Team will review your documents within 48 to 72 hours.
          </p>
          <div className="feats">
            <span>
              <Ms n="check_circle" f />3 short steps
            </span>
            <span>
              <Ms n="check_circle" f />
              Reviewed by our Legal Team
            </span>
            <span>
              <Ms n="check_circle" f />
              Track it in My Requests
            </span>
          </div>
          <div className="row" style={{ flexWrap: "wrap", marginTop: 6 }}>
            <button type="button" className="btn p l" onClick={onStart}>
              Start verification
              <Ms n="arrow_forward" />
            </button>
            <Link className="btn g l" href="/profile">
              My requests
            </Link>
          </div>
        </div>
        <div className="art">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/v2/art-legal.png" alt="" />
        </div>
      </section>

      <section className="sec">
        <div className="sec-h">
          <h2 className="h2">How it works</h2>
        </div>
        <div className="how">
          <div className="card">
            <span className="n">1</span>
            <div className="h4">Owner and property</div>
            <p className="muted">Your contact details, property type, location and survey or plot number.</p>
          </div>
          <div className="card">
            <span className="n">2</span>
            <div className="h4">Ownership</div>
            <p className="muted">Owner type, year of purchase and whether the property is under a loan.</p>
          </div>
          <div className="card">
            <span className="n">3</span>
            <div className="h4">Documents</div>
            <p className="muted">Upload the sale deed, EC and tax receipt as PDF, JPG or PNG.</p>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="split">
          <div className="card pad">
            <div className="lbl" style={{ marginBottom: 10 }}>
              Documents you will need
            </div>
            <div className="grid2">
              {NEEDED.map((d) => (
                <div key={d} className="row" style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
                  <span className="ibox s">
                    <Ms n="description" />
                  </span>
                  <b style={{ fontWeight: 700 }}>{d}</b>
                </div>
              ))}
            </div>
          </div>
          <HelpCard title="Questions about documents?" />
        </div>
      </section>
    </main>
  );
}

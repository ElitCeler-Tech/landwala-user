"use client";

import Link from "next/link";
import ServiceShell, { HelpCard, Ms } from "@/components/v2/services/ServiceShell";
import { REGISTRATION_STEPS } from "@/components/v2/services/registrationSteps";


export default function LandRegistrationPage() {
  return (
    <ServiceShell>
      <main className="wrap">
        <div style={{ paddingTop: 26 }}>
          <div className="crumb">
            <Link href="/">Home</Link>
            <Ms n="chevron_right" />
            <span style={{ color: "var(--ink)" }}>Services</span>
            <Ms n="chevron_right" />
            <span style={{ color: "var(--ink)" }}>Land Registration</span>
          </div>
        </div>
        <section className="svc-hero lilac" style={{ marginTop: 12 }}>
          <div className="tx">
            <span className="pill grey" style={{ alignSelf: "flex-start" }}>
              <Ms n="approval" />
              Land Registration
            </span>
            <h1 className="d1">Register your land with ease</h1>
            <p className="lead">
              Land registration is essential to protect your ownership, avoid disputes, and maintain
              verified government records for your property.
            </p>
            <div className="feats">
              {["Fast", "Hassle Free", "Transparent"].map((f) => (
                <span key={f}>
                  <Ms n="check_circle" f />
                  {f}
                </span>
              ))}
            </div>
            <div className="row" style={{ marginTop: 6 }}>
              <Link className="btn p l" href="/land-registration-form">
                Start Registration
                <Ms n="arrow_forward" />
              </Link>
            </div>
          </div>
          <div className="art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/v2/art-land.png" alt="" />
          </div>
        </section>
        <section className="sec">
          <div className="sec-h">
            <h2 className="h2">How It Works</h2>
          </div>
          <div className="how">
            {REGISTRATION_STEPS.map(([t, d], i) => (
              <div className="card" key={t}>
                <span className="n">{i + 1}</span>
                <div className="h4">{t}</div>
                <p className="muted">{d}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="sec">
          <HelpCard title="Need help with registration?" />
        </section>
      </main>
    </ServiceShell>
  );
}

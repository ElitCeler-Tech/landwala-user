"use client";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useEffect, useState } from "react";
import { loanApi, LoanApplicationResponse } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { LoanSide } from "@/components/LoanEligibilityForm";
import { Crumb, Ms, Spinner } from "@/components/v2/services2/svcUi";

const statusPill = (s?: string) => {
  const st = (s || "PENDING").toUpperCase();
  if (st === "APPROVED") return "green";
  if (st === "REJECTED") return "red";
  return "amber";
};
const titleCase = (s?: string | null) =>
  (s || "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

export default function LoanEligibilityPage() {
  const { isAuthenticated } = useAuthStore();
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        if (isAuthenticated) {
          const data = await loanApi.getApplications();
          setApplications(data.applications || []);
        }
      } catch (err) {
        console.error("Failed to fetch applications", err);
      } finally {
        setLoading(false);
      }
    };

    if (mounted) {
      fetchApplications();
    }
  }, [mounted, isAuthenticated]);

  return (
    <>
      <Header />
      <main className="wrap">
        <div style={{ paddingTop: 26 }}>
          <Crumb items={[{ label: "Home", href: "/" }, { label: "Services" }, { label: "Loan Eligibility" }]} />
        </div>
        <section className="svc-hero cream" style={{ marginTop: 12 }}>
          <div className="tx">
            <span className="pill grey" style={{ alignSelf: "flex-start" }}>
              <Ms n="account_balance" />
              Loan Eligibility
            </span>
            <h1 className="d1">Check Loan Eligibility</h1>
            <p className="lead">Check your loan eligibility in just a few steps.</p>
            <div className="feats">
              <span>
                <Ms n="check_circle" f />
                Personal
              </span>
              <span>
                <Ms n="check_circle" f />
                Employment
              </span>
              <span>
                <Ms n="check_circle" f />
                Loan Details
              </span>
            </div>
            <div className="row" style={{ marginTop: 6 }}>
              <Link className="btn p l" href="/check-loan-eligibility">
                Check Eligibility
                <Ms n="arrow_forward" />
              </Link>
            </div>
          </div>
          <div className="art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/v2/art-loan.png" alt="" />
          </div>
        </section>

        <section className="sec">
          <div className="split">
            {!mounted || loading ? (
              <div className="card">
                <div className="empty">
                  <Spinner />
                </div>
              </div>
            ) : applications.length > 0 ? (
              <div className="stack g16">
                <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
                  <h2 className="h3">My Applications</h2>
                  <Link className="btn p s" href="/check-loan-eligibility">
                    <Ms n="add" />
                    New Application
                  </Link>
                </div>
                {applications.map((app) => (
                  <div key={app.id} className="card pad">
                    <div className="row" style={{ alignItems: "flex-start", marginBottom: 6 }}>
                      <span className="ibox s">
                        <Ms n="request_quote" />
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="h4">{app.loanPurpose ? `${titleCase(app.loanPurpose)} Loan` : "Loan Eligibility"}</div>
                        <div className="muted small">Applied on {new Date(app.createdAt).toLocaleDateString()}</div>
                      </div>
                      <span className={`pill ${statusPill(app.status)}`}>{titleCase(app.status || "PENDING")}</span>
                    </div>
                    {app.desiredAmount ? (
                      <div className="kv">
                        <span>Loan Amount</span>
                        <b>₹ {app.desiredAmount.toLocaleString("en-IN")}</b>
                      </div>
                    ) : null}
                    <div className="kv">
                      <span>Monthly Income</span>
                      <b>₹ {app.monthlyIncome?.toLocaleString("en-IN")}</b>
                    </div>
                    <div className="kv">
                      <span>Employment Type</span>
                      <b>{titleCase(app.employmentType)}</b>
                    </div>
                    {app.loanTenureYears ? (
                      <div className="kv">
                        <span>Tenure</span>
                        <b>{app.loanTenureYears} Years</b>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <div className="card">
                <div className="empty">
                  <span className="ibox">
                    <Ms n="request_quote" />
                  </span>
                  <div className="h3">No Loan Applications Yet</div>
                  <p className="muted">Check your loan eligibility in just a few steps.</p>
                  <Link className="btn p" style={{ marginTop: 10 }} href="/check-loan-eligibility">
                    Check Eligibility
                  </Link>
                </div>
              </div>
            )}
            <div className="stack g16">
              <LoanSide info={false} />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

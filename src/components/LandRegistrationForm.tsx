"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { landRegistrationApi, LandRegistrationSubmitData } from "@/lib/api";
import { SUBMIT_LOGIN_NOTE, useRequireAuth } from "@/hooks/useRequireAuth";
import { useFormDraft } from "@/hooks/useFormDraft";
import { HelpCard, Modal, Ms, Toast } from "@/components/v2/services/ServiceShell";
import { PLOT_TYPES, REGISTRATION_STEPS } from "@/components/v2/services/registrationSteps";

type Step1Errors = Partial<Record<"name" | "phone" | "email", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Err({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div className="ferr">
      <Ms n="error" />
      {text}
    </div>
  );
}

/** Land Registration enquiry: Basic Information, then Plot Information. */
export default function LandRegistrationForm() {
  const router = useRouter();
  const { requireAuth } = useRequireAuth();
  const [step, setStep] = useState<1 | 2 | "done">(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Step1Errors>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [plotOpen, setPlotOpen] = useState(false);
  const [plotChoice, setPlotChoice] = useState("");
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    countryCode: "+91",
    email: "",
    location: "",
    plotType: "",
    message: "",
  });

  const dirty =
    step !== "done" &&
    Boolean(formData.name || formData.phone || formData.email || formData.location || formData.plotType || formData.message);

  // Typed details are lost on reload or tab close, so ask first.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const change = (name: keyof typeof formData, value: string) => {
    if (name === "name" && /[^a-zA-Z\s.]/.test(value)) return;
    if (name === "phone" && value !== "" && !/^\d*$/.test(value)) return;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name in errors) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const guardedNav = (href: string) => (e: React.MouseEvent) => {
    if (!dirty) return;
    e.preventDefault();
    setLeaveTo(href);
  };

  // Typed details survive the login detour; the visitor lands back on step 2.
  const saveDraft = useFormDraft<typeof formData>("land-registration", (d) => {
    setFormData((prev) => ({ ...prev, ...d }));
    if (d.name && d.phone && d.email) setStep(2);
  });

  const step1Errors = (): Step1Errors => {
    const e: Step1Errors = {};
    const name = formData.name.trim();
    if (!name) e.name = "Name is required";
    else if (name.length < 2) e.name = "Name must be at least 2 characters";
    if (!formData.phone.trim()) e.phone = "Phone number is required";
    else if (!/^\d{10}$/.test(formData.phone.trim())) e.phone = "Please enter a valid 10 digit phone number";
    if (!formData.email.trim()) e.email = "Email is required";
    else if (!EMAIL_RE.test(formData.email.trim())) e.email = "Please enter a valid email address";
    return e;
  };

  const handleNextStep = () => {
    const e = step1Errors();
    setErrors(e);
    if (Object.keys(e).length === 0) setStep(2);
  };

  const handleSubmit = async () => {
    const e1 = step1Errors();
    if (Object.keys(e1).length) {
      setErrors(e1);
      setStep(1);
      return;
    }
    const miss: string[] = [];
    if (!formData.location.trim()) miss.push("Location is required");
    else if (formData.location.trim().length < 2) miss.push("Location must be at least 2 characters");
    if (!formData.plotType) miss.push("Plot type selection is required");
    if (miss.length) {
      setMissing(miss);
      return;
    }
    if (!requireAuth(SUBMIT_LOGIN_NOTE)) {
      saveDraft(formData);
      return;
    }

    try {
      setLoading(true);
      const submitData: LandRegistrationSubmitData = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        countryCode: formData.countryCode,
        email: formData.email.trim(),
        location: formData.location.trim(),
        plotType: formData.plotType,
        message: formData.message.trim() || undefined,
      };
      await landRegistrationApi.submit(submitData);
      setStep("done");
      window.scrollTo({ top: 0 });
    } catch (err) {
      console.error(err);
      setToast("Failed to submit. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const stepper = (
    <div className="stepper">
      <div className={`st ${step === 1 ? "on" : "done"}`}>
        <span className="n">{step === 1 ? "1" : <Ms n="check" />}</span>
        <span className="lb">Basic Information</span>
      </div>
      <span className={`ln${step === 1 ? "" : " done"}`} />
      <div className={`st ${step === 2 ? "on" : step === "done" ? "done" : ""}`}>
        <span className="n">{step === "done" ? <Ms n="check" /> : "2"}</span>
        <span className="lb">Plot Information</span>
      </div>
    </div>
  );

  const band = (
    <div className="ph-band">
      <div className="wrap">
        <div className="crumb">
          <Link href="/" onClick={guardedNav("/")}>
            Home
          </Link>
          <Ms n="chevron_right" />
          <span style={{ color: "var(--ink)" }}>Services</span>
          <Ms n="chevron_right" />
          <Link href="/land-registration" onClick={guardedNav("/land-registration")}>
            Land Registration
          </Link>
        </div>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap" }}>
          <div>
            <h1 className="h1">Register your land</h1>
            <p className="muted" style={{ marginTop: 4 }}>
              Two short steps. Our team picks it up from there.
            </p>
          </div>
        </div>
        {stepper}
      </div>
    </div>
  );

  if (step === "done") {
    return (
      <>
        {band}
        <main className="wrap">
          <div className="card result">
            <div className="result-ic ok">
              <Ms n="task_alt" f />
            </div>
            <div className="h2">Registration Enquiry Submitted Successfully</div>
            <div className="how" style={{ gridTemplateColumns: "1fr", textAlign: "left", marginTop: 24 }}>
              {REGISTRATION_STEPS.map(([t, d], i) => (
                <div className="row" key={t} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
                  <span className="ibox s" style={{ fontWeight: 800 }}>
                    {i + 1}
                  </span>
                  <div>
                    <b>{t}</b>
                    <div className="muted small">{d}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="acts">
              <Link className="btn p l" href="/profile">
                View my requests
              </Link>
              <Link className="btn g l" href="/">
                Back to Home
              </Link>
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      {band}
      <main className="wrap">
        <div className="split" style={{ marginTop: 28 }}>
          {step === 1 ? (
            <div className="card pad fc">
              <div className="fh">
                <span className="ibox">
                  <Ms n="person" />
                </span>
                <div>
                  <div className="lbl">Step 1 of 2</div>
                  <div className="h3">Basic Information</div>
                  <div className="muted small">How our team can reach you.</div>
                </div>
              </div>
              <div className="fgrid">
                <div className="full">
                  <label className="fl" htmlFor="lr-name">
                    Name <i>*</i>
                  </label>
                  <div className={`field${errors.name ? " err" : ""}`}>
                    <input
                      id="lr-name"
                      value={formData.name}
                      placeholder="Enter your name"
                      autoComplete="name"
                      onChange={(e) => change("name", e.target.value)}
                    />
                  </div>
                  <Err text={errors.name} />
                </div>
                <div>
                  <label className="fl" htmlFor="lr-phone">
                    Phone Number <i>*</i>
                  </label>
                  <div className={`field${errors.phone ? " err" : ""}`}>
                    <span className="pre">+91</span>
                    <input
                      id="lr-phone"
                      value={formData.phone}
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="Enter phone number"
                      autoComplete="tel-national"
                      onChange={(e) => change("phone", e.target.value)}
                    />
                  </div>
                  <Err text={errors.phone} />
                </div>
                <div>
                  <label className="fl" htmlFor="lr-email">
                    Email Id <i>*</i>
                  </label>
                  <div className={`field${errors.email ? " err" : ""}`}>
                    <input
                      id="lr-email"
                      type="email"
                      value={formData.email}
                      placeholder="Enter email id"
                      autoComplete="email"
                      onChange={(e) => change("email", e.target.value)}
                    />
                  </div>
                  <Err text={errors.email} />
                </div>
              </div>
              <div className="acts">
                <span />
                <button type="button" className="btn p" onClick={handleNextStep}>
                  Next
                  <Ms n="arrow_forward" />
                </button>
              </div>
            </div>
          ) : (
            <div className="card pad fc">
              <div className="fh">
                <span className="ibox">
                  <Ms n="landscape" />
                </span>
                <div>
                  <div className="lbl">Step 2 of 2</div>
                  <div className="h3">Plot Information</div>
                  <div className="muted small">Where the land is and what kind of plot it is.</div>
                </div>
              </div>
              <div className="fgrid">
                <div className="full">
                  <label className="fl" htmlFor="lr-loc">
                    Location <i>*</i>
                  </label>
                  <div className="field">
                    <Ms n="location_on" />
                    <input
                      id="lr-loc"
                      value={formData.location}
                      placeholder="Enter location"
                      onChange={(e) => change("location", e.target.value)}
                    />
                  </div>
                </div>
                <div className="full">
                  <label className="fl" htmlFor="lr-plot">
                    Type Of Plot <i>*</i>
                  </label>
                  <button
                    id="lr-plot"
                    type="button"
                    className={`field sel${formData.plotType ? "" : " ph"}`}
                    onClick={() => {
                      setPlotChoice(formData.plotType);
                      setPlotOpen(true);
                    }}
                  >
                    <span>{formData.plotType || "Type of Plot"}</span>
                  </button>
                </div>
                <div className="full">
                  <label className="fl" htmlFor="lr-msg">
                    Message / Requirement (Optional)
                  </label>
                  <div className="field area">
                    <textarea
                      id="lr-msg"
                      value={formData.message}
                      placeholder="Write your message"
                      maxLength={1000}
                      onChange={(e) => change("message", e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="acts">
                <button type="button" className="btn g" onClick={() => setStep(1)}>
                  <Ms n="arrow_back" />
                  Back
                </button>
                <button type="button" className="btn p" disabled={loading} onClick={handleSubmit}>
                  {loading ? (
                    <>
                      <Ms n="progress_activity" className="v2-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      Submit Enquiry
                      <Ms n="send" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          <aside className="sticky stack g16">
            <div className="card pad side-c">
              <div className="lbl" style={{ marginBottom: 8 }}>
                What happens next
              </div>
              {REGISTRATION_STEPS.map(([t]) => (
                <div className="li" key={t}>
                  <Ms n="check_circle" f />
                  <span>{t}</span>
                </div>
              ))}
            </div>
            <div className="card pad">
              <div className="lbl" style={{ marginBottom: 6 }}>
                Why register?
              </div>
              <p className="muted">
                Land registration is essential to protect your ownership, avoid disputes, and maintain verified
                government records for your property.
              </p>
            </div>
            <HelpCard title="Need help?" />
          </aside>
        </div>
      </main>

      {plotOpen && (
        <Modal onClose={() => setPlotOpen(false)}>
          <div className="mh">
            <span className="ibox">
              <Ms n="landscape" f />
            </span>
            <div>
              <div className="h3">Type of Plot</div>
            </div>
            <button type="button" className="x" aria-label="Close" onClick={() => setPlotOpen(false)}>
              <Ms n="close" />
            </button>
          </div>
          <div className="mb">
            <div className="stack g8" role="radiogroup" aria-label="Type of Plot">
              {PLOT_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={plotChoice === t}
                  className={`opt${plotChoice === t ? " on" : ""}`}
                  onClick={() => setPlotChoice(t)}
                  onDoubleClick={() => {
                    change("plotType", t);
                    setPlotOpen(false);
                  }}
                >
                  <span className="dot" />
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="mf">
            <button type="button" className="btn g" onClick={() => setPlotOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn p"
              onClick={() => {
                if (plotChoice) change("plotType", plotChoice);
                setPlotOpen(false);
              }}
            >
              Done
            </button>
          </div>
        </Modal>
      )}

      {missing.length > 0 && (
        <Modal onClose={() => setMissing([])}>
          <div className="mh">
            <span className="ibox" style={{ background: "var(--red-soft)", color: "var(--red)" }}>
              <Ms n="error" f />
            </span>
            <div>
              <div className="h3">Please fill all mandatory fields:</div>
            </div>
            <button type="button" className="x" aria-label="Close" onClick={() => setMissing([])}>
              <Ms n="close" />
            </button>
          </div>
          <div className="mb">
            <div className="errs">
              {missing.map((m) => (
                <div key={m}>
                  <Ms n="error" />
                  {m}
                </div>
              ))}
            </div>
          </div>
          <div className="mf">
            <button type="button" className="btn p" style={{ minWidth: 120 }} onClick={() => setMissing([])}>
              OK
            </button>
          </div>
        </Modal>
      )}

      {leaveTo && (
        <Modal className="modal center xs" onClose={() => setLeaveTo(null)}>
          <div className="mb">
            <div className="result-ic wait">
              <Ms n="logout" f />
            </div>
            <div className="h3">Leave page?</div>
            <p className="muted" style={{ marginTop: 8 }}>
              All entered details will be lost if you go back.
            </p>
          </div>
          <div className="mf full">
            <button type="button" className="btn g" onClick={() => setLeaveTo(null)}>
              Stay
            </button>
            <button
              type="button"
              className="btn r"
              onClick={() => {
                const to = leaveTo;
                setLeaveTo(null);
                router.push(to);
              }}
            >
              Leave
            </button>
          </div>
        </Modal>
      )}

      {toast && <Toast text={toast} bad />}
    </>
  );
}

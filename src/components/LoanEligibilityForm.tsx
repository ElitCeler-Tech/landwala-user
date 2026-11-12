"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { SUBMIT_LOGIN_NOTE, useRequireAuth } from "@/hooks/useRequireAuth";
import { useFormDraft } from "@/hooks/useFormDraft";
import { useAuthStore } from "@/store/authStore";
import {
  Consent,
  DocRow,
  ErrorListModal,
  HelpCard,
  LeaveModal,
  Ms,
  Opts,
  PhBand,
  PickerModal,
  SelectField,
  Spinner,
  Stepper,
  TextField,
  Toast,
  apiErrorMessage,
  digitsOnly,
  inr,
  useBeforeUnload,
} from "@/components/v2/services2/svcUi";
import type { ToastState } from "@/components/v2/services2/svcUi";
import { submitLoanApplication } from "@/components/v2/services2/svcApi";

/* Check Loan Eligibility, three steps (loaneligibilityscreen.dart): Personal, Employment,
   Loan Details, then the submitted summary. Popups: Select property type, Please fill all
   mandatory fields (Next), Please fix the following issues (Submit), Leave page?. */

const STEPS = ["Personal", "Employment", "Loan Details"];
const EMPLOYMENT = ["Salaried", "Self-Employed", "Business Owner"];
const PROPERTY_TYPES = ["Plot", "Apartment", "Villa", "Independent House"];

type Form = {
  fullName: string;
  mobileNumber: string;
  age: string;
  email: string;
  city: string;
  employmentType: string;
  companyName: string;
  totalWorkExperience: string;
  monthlyIncome: string;
  pan: string;
  aadhaar: string;
  hasExistingLoans: boolean;
  monthlyEMI: string;
  propertyType: string;
  propertyLocation: string;
  propertyValue: string;
  loanAmountRequired: string;
  downPayment: string;
};

type DocKey = "pan" | "aadhaar" | "income";

export function LoanSide({ info = true }: { info?: boolean }) {
  return (
    <>
      <div className="card pad side-c">
        <div className="lbl" style={{ marginBottom: 8 }}>
          Keep these handy
        </div>
        <div className="li ">
          <Ms n="badge" f />
          <span>PAN Card</span>
        </div>
        <div className="li ">
          <Ms n="badge" f />
          <span>Aadhaar Card</span>
        </div>
        <div className="li ">
          <Ms n="receipt_long" f />
          <span>Income Proof</span>
        </div>
      </div>
      {info && (
        <div className="card pad-s row small muted" style={{ alignItems: "flex-start" }}>
          <Ms n="info" />
          <span>Your details go to LandWalaa and its banking partners for loan assistance.</span>
        </div>
      )}
      <HelpCard title="Need help?" />
    </>
  );
}

const isEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim());
const money = (v: string) => inr(v);

export default function LoanEligibilityForm() {
  const router = useRouter();
  const { requireAuth } = useRequireAuth();
  const user = useAuthStore((s) => s.user);

  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState(false);
  const [form, setForm] = useState<Form>({
    fullName: "",
    mobileNumber: "",
    age: "",
    email: "",
    city: "",
    employmentType: "",
    companyName: "",
    totalWorkExperience: "",
    monthlyIncome: "",
    pan: "",
    aadhaar: "",
    hasExistingLoans: false,
    monthlyEMI: "",
    propertyType: "",
    propertyLocation: "",
    propertyValue: "",
    loanAmountRequired: "",
    downPayment: "",
  });
  const [docs, setDocs] = useState<Record<DocKey, File | null>>({ pan: null, aadhaar: null, income: null });
  const [consent, setConsent] = useState(false);
  const [tried, setTried] = useState<[boolean, boolean, boolean]>([false, false, false]);

  const [errModal, setErrModal] = useState<{ title: string; errors: string[] } | null>(null);
  const [picker, setPicker] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      fullName: f.fullName || user.fullName || user.name || "",
      mobileNumber: f.mobileNumber || digitsOnly(user.phoneNumber || "").slice(-10),
      email: f.email || user.email || "",
      city: f.city || user.location || "",
    }));
  }, [user]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step, done]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setTouched(true);
    setForm((f) => ({ ...f, [k]: v }));
  };
  const dirty = !done && touched;
  useBeforeUnload(dirty);

  /* ---------- validation, same rules and copy as the app ---------- */
  const step1 = () => {
    const inline: Record<string, string> = {};
    const list: string[] = [];
    if (!form.fullName.trim()) {
      inline.fullName = "Full name is required";
      list.push("Full name is required");
    }
    if (!form.mobileNumber.trim()) {
      inline.mobileNumber = "Mobile number is required";
      list.push("Mobile number is required");
    } else if (!/^\d{10}$/.test(form.mobileNumber.trim())) {
      inline.mobileNumber = "Enter valid 10 digit number";
      list.push("Enter valid 10 digit mobile number");
    }
    if (!form.age.trim()) {
      inline.age = "Age is required";
      list.push("Age is required");
    } else if (!(Number(form.age) >= 18 && Number(form.age) <= 100)) {
      inline.age = "Enter an age between 18 and 100";
      list.push("Enter an age between 18 and 100");
    }
    if (!form.email.trim()) {
      inline.email = "Email is required";
      list.push("Email address is required");
    } else if (!isEmail(form.email)) {
      inline.email = "Enter a valid email";
      list.push("Enter a valid email");
    }
    if (!form.city.trim()) {
      inline.city = "City is required";
      list.push("City/Location is required");
    }
    return { inline, list };
  };
  const step2 = () => {
    const inline: Record<string, string> = {};
    const list: string[] = [];
    if (!form.employmentType) {
      inline.employmentType = "Employment type is required";
      list.push("Employment type is required");
    }
    if (!digitsOnly(form.monthlyIncome)) {
      inline.monthlyIncome = "Monthly income is required";
      list.push("Monthly income is required");
    } else if (!(Number(digitsOnly(form.monthlyIncome)) > 0)) {
      inline.monthlyIncome = "Monthly income must be more than zero";
      list.push("Monthly income must be more than zero");
    }
    if (!form.pan.trim()) {
      inline.pan = "PAN number is required";
      list.push("PAN number is required");
    } else if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(form.pan.trim())) {
      inline.pan = "Enter a valid PAN, like ABCDE1234F";
      list.push("Enter a valid PAN number");
    }
    if (!form.aadhaar.trim()) {
      inline.aadhaar = "Aadhaar number is required";
      list.push("Aadhaar number is required");
    } else if (form.aadhaar.length !== 12) {
      inline.aadhaar = "Enter valid 12 digit Aadhaar";
      list.push("Enter valid 12 digit Aadhaar");
    }
    return { inline, list };
  };
  const step3 = () => {
    const inline: Record<string, string> = {};
    const list: string[] = [];
    if (!form.propertyType) {
      inline.propertyType = "Property type is required";
      list.push("Property type is required");
    }
    if (!form.propertyLocation.trim()) {
      inline.propertyLocation = "Property location is required";
      list.push("Property location is required");
    }
    const loanAmount = Number(digitsOnly(form.loanAmountRequired));
    if (!digitsOnly(form.loanAmountRequired)) {
      inline.loanAmountRequired = "Loan amount is required";
      list.push("Loan amount is required");
    } else if (loanAmount < 10000 || loanAmount > 100000000) {
      // Same range the backend accepts for the requested amount.
      inline.loanAmountRequired = "Enter an amount between ₹10,000 and ₹10,00,00,000";
      list.push("Loan amount must be between ₹10,000 and ₹10,00,00,000");
    }
    if (!docs.pan) list.push("PAN card is required");
    if (!docs.aadhaar) list.push("Aadhaar card is required");
    if (!docs.income) list.push("Income proof is required");
    if (!consent) list.push("Terms acceptance is required");
    return { inline, list };
  };

  const e1 = tried[0] ? step1().inline : {};
  const e2 = tried[1] ? step2().inline : {};
  const e3 = tried[2] ? step3().inline : {};

  const markTried = (i: number) =>
    setTried((t) => {
      const n = [...t] as [boolean, boolean, boolean];
      n[i] = true;
      return n;
    });

  const next = () => {
    const r = step === 0 ? step1() : step2();
    markTried(step);
    if (r.list.length) return setErrModal({ title: "Please fill all mandatory fields:", errors: r.list });
    setStep(step + 1);
  };

  /* Typed details survive the login detour; documents are picked again. */
  const saveDraft = useFormDraft<{ form: Form; consent: boolean }>("loan-eligibility", (d) => {
    if (!d.form) return;
    setForm((f) => ({ ...f, ...d.form }));
    setConsent(Boolean(d.consent));
    setTouched(true);
    // PAN and Aadhaar numbers are never stored, so they are typed again.
    setStep(1);
  });

  const submit = async () => {
    // Earlier steps are checked again so nothing skipped can slip through.
    const s1 = step1();
    const s2 = step2();
    if (s1.list.length || s2.list.length) {
      markTried(s1.list.length ? 0 : 1);
      setStep(s1.list.length ? 0 : 1);
      return setErrModal({ title: "Please fill all mandatory fields:", errors: [...s1.list, ...s2.list] });
    }
    markTried(2);
    const r = step3();
    if (r.list.length) return setErrModal({ title: "Please fix the following issues:", errors: r.list });
    if (!requireAuth(SUBMIT_LOGIN_NOTE)) {
      saveDraft({ form: { ...form, pan: "", aadhaar: "" }, consent });
      return;
    }
    if (!docs.pan || !docs.aadhaar || !docs.income) return;

    try {
      setLoading(true);
      await submitLoanApplication({
        fullName: form.fullName,
        mobileNumber: form.mobileNumber,
        age: form.age,
        email: form.email,
        city: form.city,
        employmentType: form.employmentType,
        companyName: form.companyName,
        totalWorkExperience: form.totalWorkExperience,
        monthlyIncome: form.monthlyIncome,
        propertyType: form.propertyType,
        propertyLocation: form.propertyLocation,
        propertyValue: form.propertyValue,
        loanAmountRequired: form.loanAmountRequired,
        downPayment: form.downPayment,
        hasExistingLoans: form.hasExistingLoans,
        monthlyEMI: form.monthlyEMI,
        panFile: docs.pan,
        aadhaarFile: docs.aadhaar,
        incomeProofFile: docs.income,
      });
      setDone(true);
    } catch (err) {
      console.error(err);
      setToast({ msg: apiErrorMessage(err, "Failed to submit application. Please try again."), icon: "error", bad: true });
    } finally {
      setLoading(false);
    }
  };

  const onNav = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (dirty) {
      e.preventDefault();
      setLeaveTo(href);
    }
  };
  const leave = () => {
    const to = leaveTo;
    setLeaveTo(null);
    setTouched(false);
    if (to) router.push(to);
  };

  const band = (
    <PhBand
      crumb={[{ label: "Home", href: "/" }, { label: "Services" }, { label: "Loan Eligibility", href: "/loan-eligibility" }]}
      onNav={onNav}
      title="Check Loan Eligibility"
      sub="Check your loan eligibility in just a few steps."
      stepper={<Stepper labels={STEPS} current={done ? STEPS.length : step} />}
    />
  );

  if (done) {
    const docCount = [docs.pan, docs.aadhaar, docs.income].filter(Boolean).length;
    return (
      <>
        {band}
        <main className="wrap">
          <div className="card result">
            <div className="result-ic ok">
              <Ms n="task_alt" f />
            </div>
            <div className="h2">Loan Eligibility details submitted!</div>
            <p className="lead" style={{ marginTop: 8 }}>
              Thank you! Your loan eligibility details have been successfully submitted.
            </p>
            <div className="card pad" style={{ textAlign: "left", marginTop: 24, boxShadow: "none" }}>
              <div className="lbl" style={{ marginBottom: 4 }}>
                Your application
              </div>
              <div className="kv">
                <span>Employment Type</span>
                <b>{form.employmentType}</b>
              </div>
              <div className="kv">
                <span>Monthly Income</span>
                <b>₹ {money(form.monthlyIncome)}</b>
              </div>
              <div className="kv">
                <span>Property Type</span>
                <b>{form.propertyType}</b>
              </div>
              <div className="kv">
                <span>Property Location</span>
                <b>{form.propertyLocation}</b>
              </div>
              <div className="kv">
                <span>Loan Amount Required</span>
                <b>₹ {money(form.loanAmountRequired)}</b>
              </div>
              <div className="kv">
                <span>Documents</span>
                <b>{docCount} uploaded</b>
              </div>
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

  const icon = ["person", "work", "home_work"][step];
  const title = ["Personal Details", "Employment & Income", "Property & Loan Details"][step];
  const docTried = tried[2];
  const docRow = (k: DocKey, label: string) => (
    <DocRow
      key={k}
      label={label}
      required
      file={docs[k]}
      error={docTried}
      onPick={(f) => {
        setTouched(true);
        setDocs((p) => ({ ...p, [k]: f }));
      }}
      onRemove={() => setDocs((p) => ({ ...p, [k]: null }))}
    />
  );

  return (
    <>
      {band}
      <main className="wrap">
        <div className="split" style={{ marginTop: 28 }}>
          <div className="card pad fc">
            <div className="fh">
              <span className="ibox">
                <Ms n={icon} />
              </span>
              <div>
                <div className="lbl">Step {step + 1} of 3</div>
                <div className="h3">{title}</div>
              </div>
            </div>

            {step === 0 && (
              <div className="fgrid">
                <TextField className="full" label="Full Name" required value={form.fullName} onChange={(v) => set("fullName", v.replace(/[^a-zA-Z\s.]/g, ""))} placeholder="Enter your full name" error={e1.fullName} autoComplete="name" />
                <TextField label="Mobile Number" required prefix="+91" value={form.mobileNumber} onChange={(v) => set("mobileNumber", digitsOnly(v).slice(0, 10))} placeholder="Enter mobile number" inputMode="numeric" error={e1.mobileNumber} autoComplete="tel-national" />
                <TextField label="Age" required value={form.age} onChange={(v) => set("age", digitsOnly(v).slice(0, 3))} placeholder="Enter age" inputMode="numeric" error={e1.age} />
                <TextField label="Email ID" required type="email" value={form.email} onChange={(v) => set("email", v)} placeholder="Enter email ID" error={e1.email} autoComplete="email" />
                <TextField label="City / Current Location" required icon="location_on" value={form.city} onChange={(v) => set("city", v)} placeholder="Enter city" error={e1.city} />
              </div>
            )}

            {step === 1 && (
              <>
                <label className="fl">
                  Employment Type <i>*</i>
                </label>
                <Opts options={EMPLOYMENT} value={form.employmentType || null} onChange={(v) => set("employmentType", v)} />
                {e2.employmentType && (
                  <div className="ferr">
                    <Ms n="error" />
                    {e2.employmentType}
                  </div>
                )}
                <div className="fgrid" style={{ marginTop: 18 }}>
                  <TextField label="Company / Business Name" value={form.companyName} onChange={(v) => set("companyName", v)} placeholder="Enter company or business name" />
                  <TextField label="Total Work Experience (years)" value={form.totalWorkExperience} onChange={(v) => set("totalWorkExperience", digitsOnly(v).slice(0, 2))} placeholder="Enter total work experience" inputMode="numeric" />
                  <TextField label="Monthly Income (₹)" required value={money(form.monthlyIncome)} onChange={(v) => set("monthlyIncome", digitsOnly(v).slice(0, 10))} placeholder="Enter monthly income" inputMode="numeric" error={e2.monthlyIncome} />
                  <TextField label="PAN Number" required value={form.pan} onChange={(v) => set("pan", v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10))} placeholder="Enter PAN number" maxLength={10} error={e2.pan} />
                  <TextField className="full" label="Aadhaar Number" required value={form.aadhaar} onChange={(v) => set("aadhaar", digitsOnly(v).slice(0, 12))} placeholder="Enter 12 digit Aadhaar number" inputMode="numeric" error={e2.aadhaar} />
                </div>
                <div style={{ marginTop: 22 }}>
                  <label className="fl">Do you have any existing loans?</label>
                  <Opts two options={["Yes", "No"]} value={form.hasExistingLoans ? "Yes" : "No"} onChange={(v) => set("hasExistingLoans", v === "Yes")} />
                </div>
                {form.hasExistingLoans && (
                  <div className="reveal fgrid" style={{ marginTop: 14 }}>
                    <TextField className="full" label="Monthly EMI Amount (₹)" value={money(form.monthlyEMI)} onChange={(v) => set("monthlyEMI", digitsOnly(v).slice(0, 10))} placeholder="Enter monthly EMI amount" inputMode="numeric" />
                  </div>
                )}
              </>
            )}

            {step === 2 && (
              <>
                <div className="fgrid">
                  <SelectField
                    label="Property Type"
                    required
                    value={form.propertyType}
                    placeholder="Select property type"
                    error={e3.propertyType}
                    onOpen={() => {
                      setPicker(form.propertyType || null);
                      setPickerOpen(true);
                    }}
                  />
                  <TextField label="Property Location" required icon="location_on" value={form.propertyLocation} onChange={(v) => set("propertyLocation", v)} placeholder="Enter property location" error={e3.propertyLocation} />
                  <TextField label="Property Value (₹)" value={money(form.propertyValue)} onChange={(v) => set("propertyValue", digitsOnly(v).slice(0, 12))} placeholder="Enter property value" inputMode="numeric" />
                  <TextField label="Loan Amount Required (₹)" required value={money(form.loanAmountRequired)} onChange={(v) => set("loanAmountRequired", digitsOnly(v).slice(0, 12))} placeholder="Enter loan amount" inputMode="numeric" error={e3.loanAmountRequired} />
                  <TextField className="full" label="Down Payment (₹)" value={money(form.downPayment)} onChange={(v) => set("downPayment", digitsOnly(v).slice(0, 12))} placeholder="Enter down payment" inputMode="numeric" />
                </div>
                <div className="sect" style={{ marginTop: 24 }}>
                  <span className="lbl">Documents</span>
                </div>
                {docRow("pan", "PAN Card")}
                {docRow("aadhaar", "Aadhaar Card")}
                {docRow("income", "Income Proof")}
                <Consent
                  checked={consent}
                  error={docTried && !consent}
                  onToggle={() => setConsent((c) => !c)}
                  text="I agree to be contacted by LandWalaa and its banking partners for loan assistance."
                />
              </>
            )}

            <div className="acts">
              {step === 0 ? (
                <span />
              ) : (
                <button type="button" className="btn g" onClick={() => setStep(step - 1)} disabled={loading}>
                  <Ms n="arrow_back" />
                  Back
                </button>
              )}
              {step < 2 ? (
                <button type="button" className="btn p" onClick={next}>
                  Next
                  <Ms n="arrow_forward" />
                </button>
              ) : (
                <button type="button" className="btn p" onClick={submit} disabled={loading}>
                  {loading ? (
                    <>
                      <Spinner />
                      Submitting...
                    </>
                  ) : (
                    <>
                      Submit Application
                      <Ms n="send" />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
          <aside className="sticky stack g16">
            <LoanSide />
          </aside>
        </div>
      </main>

      <PickerModal
        open={pickerOpen}
        title="Select property type"
        icon="home_work"
        options={PROPERTY_TYPES}
        value={picker}
        onSelect={setPicker}
        onCancel={() => setPickerOpen(false)}
        onDone={() => {
          if (picker) set("propertyType", picker);
          setPickerOpen(false);
        }}
      />
      <ErrorListModal open={!!errModal} title={errModal?.title || ""} errors={errModal?.errors || []} onClose={() => setErrModal(null)} />
      <LeaveModal open={!!leaveTo} onStay={() => setLeaveTo(null)} onLeave={leave} />
      <Toast toast={toast} onDone={clearToast} />
    </>
  );
}

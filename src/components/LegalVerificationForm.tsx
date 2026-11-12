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
  useBeforeUnload,
} from "@/components/v2/services2/svcUi";
import type { ToastState } from "@/components/v2/services2/svcUi";
import { submitLegalVerification } from "@/components/v2/services2/svcApi";

/* Legal Verification, three steps (legalverification.dart): Owner & Property, Ownership,
   Documents, then the submitted screen. Popups: Select property type, Please fill all
   mandatory fields, Leave page?. */

const STEPS = ["Owner & Property", "Ownership", "Documents"];
const PROPERTY_TYPES = ["Plot", "Land", "Apartment", "House"];
const OWNER_TYPES = ["Individual", "Joint Owners", "Company / Developer"];

type DocKey = "titleDeed" | "encumbranceCertificate" | "taxReceipt" | "linkDocuments" | "layoutApproval" | "idProof";
const DOCS: { key: DocKey; label: string; required?: boolean; err: string }[] = [
  { key: "titleDeed", label: "Sale Deed / Title Deed", required: true, err: "Title Deed document is required" },
  { key: "encumbranceCertificate", label: "Encumbrance Certificate (EC)", required: true, err: "Encumbrance Certificate (EC) is required" },
  { key: "taxReceipt", label: "Property Tax Receipt", required: true, err: "Tax Receipt is required" },
  { key: "linkDocuments", label: "Link Documents", err: "" },
  { key: "layoutApproval", label: "Layout Approval Copy", err: "" },
  { key: "idProof", label: "ID Proof (Aadhaar / PAN)", err: "" },
];

const STEP_ICON = ["person", "badge", "folder"];
const STEP_SUB = [
  "Owner details and the property you want verified.",
  "Who owns the property and any loan on it.",
  "Upload clear copies. PDF, JPG or PNG.",
];

type Form = {
  ownerName: string;
  ownerMobile: string;
  ownerEmail: string;
  ownerAddress: string;
  propertyType: string;
  propertyLocation: string;
  surveyNumber: string;
  propertyArea: string;
  layoutName: string;
  ownerType: string;
  numberOfOwners: string;
  yearOfPurchase: string;
  isPropertyUnderLoan: boolean;
  loanAmount: string;
  monthlyEmi: string;
};

function SideCard() {
  const li = (t: string, opt?: boolean) => (
    <div className={`li${opt ? " opt" : " "}`} key={t}>
      <Ms n={opt ? "radio_button_unchecked" : "check_circle"} f />
      <span>{t}</span>
    </div>
  );
  return (
    <aside className="sticky stack g16">
      <div className="card pad side-c">
        <div className="lbl" style={{ marginBottom: 8 }}>
          Documents you will need
        </div>
        {li("Sale Deed / Title Deed")}
        {li("Encumbrance Certificate (EC)")}
        {li("Property Tax Receipt")}
        {li("Link Documents (optional)", true)}
        {li("Layout Approval Copy (optional)", true)}
        {li("ID Proof, Aadhaar or PAN (optional)", true)}
        <hr className="hr" style={{ margin: "12px 0" }} />
        <div className="row small muted" style={{ alignItems: "flex-start" }}>
          <Ms n="schedule" />
          <span>Our Legal Team will review your documents within 48 to 72 hours.</span>
        </div>
      </div>
      <HelpCard title="Questions about documents?" />
    </aside>
  );
}

export default function LegalVerificationForm({ onExit }: { onExit?: () => void }) {
  const router = useRouter();
  const { requireAuth } = useRequireAuth();
  const user = useAuthStore((s) => s.user);

  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<Form>({
    ownerName: "",
    ownerMobile: "",
    ownerEmail: "",
    ownerAddress: "",
    propertyType: "",
    propertyLocation: "",
    surveyNumber: "",
    propertyArea: "",
    layoutName: "",
    ownerType: "",
    numberOfOwners: "",
    yearOfPurchase: "",
    isPropertyUnderLoan: false,
    loanAmount: "",
    monthlyEmi: "",
  });
  const [docs, setDocs] = useState<Record<DocKey, File | null>>({
    titleDeed: null,
    encumbranceCertificate: null,
    taxReceipt: null,
    linkDocuments: null,
    layoutApproval: null,
    idProof: null,
  });
  const [consent, setConsent] = useState(false);
  const [touched, setTouched] = useState(false);
  const [tried, setTried] = useState<[boolean, boolean, boolean]>([false, false, false]);

  const [errModal, setErrModal] = useState<string[] | null>(null);
  const [picker, setPicker] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const clearToast = useCallback(() => setToast(null), []);

  /* Prefill the owner's contact details from the signed in profile. */
  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      ownerName: f.ownerName || user.fullName || user.name || "",
      ownerMobile: f.ownerMobile || digitsOnly(user.phoneNumber || "").slice(-10),
      ownerEmail: f.ownerEmail || user.email || "",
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
  const step1Errors = () => {
    const e: Record<string, string> = {};
    if (!form.ownerName.trim()) e.ownerName = "Full name is required";
    if (!form.ownerMobile.trim()) e.ownerMobile = "Mobile number is required";
    else if (!/^\d{10}$/.test(form.ownerMobile.trim())) e.ownerMobile = "Enter a valid 10 digit mobile number";
    if (!form.ownerEmail.trim()) e.ownerEmail = "Email ID is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.ownerEmail.trim())) e.ownerEmail = "Enter a valid email ID";
    if (!form.propertyType) e.propertyType = "Property type is required";
    if (!form.propertyLocation.trim()) e.propertyLocation = "Property location is required";
    if (!form.surveyNumber.trim()) e.surveyNumber = "Survey / Plot number is required";
    return e;
  };
  const step2Errors = () => {
    const e: Record<string, string> = {};
    if (!form.ownerType) e.ownerType = "Owner type is required";
    return e;
  };
  const docErrors = () => DOCS.filter((d) => d.required && !docs[d.key]).map((d) => d.err);

  const e1 = tried[0] ? step1Errors() : {};
  const e2 = tried[1] ? step2Errors() : {};

  const markTried = (i: number) =>
    setTried((t) => {
      const n = [...t] as [boolean, boolean, boolean];
      n[i] = true;
      return n;
    });

  const next = () => {
    if (step === 0) {
      markTried(0);
      const e = Object.values(step1Errors());
      if (e.length) return setErrModal(e);
      setStep(1);
    } else if (step === 1) {
      markTried(1);
      const e = Object.values(step2Errors());
      if (e.length) return setErrModal(e);
      setStep(2);
    }
  };

  /* Typed details survive the login detour; documents are picked again. */
  const saveDraft = useFormDraft<{ form: Form; consent: boolean }>("legal-verification", (d) => {
    if (!d.form) return;
    setForm((f) => ({ ...f, ...d.form }));
    setConsent(Boolean(d.consent));
    setTouched(true);
    setStep(2);
  });

  const submit = async () => {
    markTried(2);
    const all = [...Object.values(step1Errors()), ...Object.values(step2Errors()), ...docErrors()];
    if (!consent) all.push("Consent is required to proceed");
    if (all.length) return setErrModal(all);
    if (!requireAuth(SUBMIT_LOGIN_NOTE)) {
      saveDraft({ form, consent });
      return;
    }

    try {
      setLoading(true);
      await submitLegalVerification({ ...form, ...docs });
      setDone(true);
    } catch (err) {
      console.error(err);
      setToast({ msg: apiErrorMessage(err, "Failed to submit. Please try again."), icon: "error", bad: true });
    } finally {
      setLoading(false);
    }
  };

  /* crumb links: ask first when details would be lost */
  const onNav = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (href === "/legal-verification" && onExit && !dirty) {
      e.preventDefault();
      onExit();
      return;
    }
    if (dirty) {
      e.preventDefault();
      setLeaveTo(href);
    }
  };
  const leave = () => {
    const to = leaveTo;
    setLeaveTo(null);
    if (to === "/legal-verification" && onExit) onExit();
    else if (to) router.push(to);
  };

  const crumb = [{ label: "Home", href: "/" }, { label: "Services" }, { label: "Legal Verification", href: "/legal-verification" }];
  const band = (
    <PhBand
      crumb={crumb}
      onNav={onNav}
      title="Legal Verification"
      sub="Make sure your land is legally safe."
      stepper={<Stepper labels={STEPS} current={done ? STEPS.length : step} />}
    />
  );

  if (done) {
    return (
      <>
        {band}
        <main className="wrap">
          <div className="card result">
            <div className="result-ic ok">
              <Ms n="verified" f />
            </div>
            <div className="h2">Documents submitted Successfully!</div>
            <p className="lead" style={{ marginTop: 8 }}>
              Our Legal Team will review your documents within 48 to 72 hours.
            </p>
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

  const docTried = tried[2];

  return (
    <>
      {band}
      <main className="wrap">
        <div className="split" style={{ marginTop: 28 }}>
          <div className="card pad fc">
            <div className="fh">
              <span className="ibox">
                <Ms n={STEP_ICON[step]} />
              </span>
              <div>
                <div className="lbl">Step {step + 1} of 3</div>
                <div className="h3">{STEPS[step]}</div>
                <div className="muted small">{STEP_SUB[step]}</div>
              </div>
            </div>

            {step === 0 && (
              <>
                <div className="sect">
                  <span className="lbl">Owner Details</span>
                </div>
                <div className="fgrid">
                  <TextField label="Full Name" required value={form.ownerName} onChange={(v) => set("ownerName", v.replace(/[^a-zA-Z\s.]/g, ""))} placeholder="Enter your full name" error={e1.ownerName} autoComplete="name" />
                  <TextField label="Mobile Number" required prefix="+91" value={form.ownerMobile} onChange={(v) => set("ownerMobile", digitsOnly(v).slice(0, 10))} placeholder="Enter mobile number" inputMode="numeric" error={e1.ownerMobile} autoComplete="tel-national" />
                  <TextField label="Email ID" required type="email" value={form.ownerEmail} onChange={(v) => set("ownerEmail", v)} placeholder="Enter email ID" error={e1.ownerEmail} autoComplete="email" />
                  <TextField label="Address" value={form.ownerAddress} onChange={(v) => set("ownerAddress", v)} placeholder="Enter address" autoComplete="street-address" />
                </div>
                <div className="sect">
                  <span className="lbl">Property Details</span>
                </div>
                <div className="fgrid">
                  <SelectField
                    label="Property Type"
                    required
                    value={form.propertyType}
                    placeholder="Select property type"
                    error={e1.propertyType}
                    onOpen={() => {
                      setPicker(form.propertyType || null);
                      setPickerOpen(true);
                    }}
                  />
                  <TextField label="Property Location" required icon="location_on" value={form.propertyLocation} onChange={(v) => set("propertyLocation", v)} placeholder="Enter property location" error={e1.propertyLocation} />
                  <TextField label="Survey / Plot Number" required value={form.surveyNumber} onChange={(v) => set("surveyNumber", v)} placeholder="Enter survey or plot number" error={e1.surveyNumber} />
                  <TextField label="Total Property Area" value={form.propertyArea} onChange={(v) => set("propertyArea", v)} placeholder="Enter total area" />
                  <TextField className="full" label="Layout / Project Name" value={form.layoutName} onChange={(v) => set("layoutName", v)} placeholder="Enter layout or project name" />
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div className="sect">
                  <span className="lbl">Ownership Details</span>
                </div>
                <label className="fl">
                  Owner Type <i>*</i>
                </label>
                <Opts options={OWNER_TYPES} value={form.ownerType || null} onChange={(v) => set("ownerType", v)} />
                {e2.ownerType && (
                  <div className="ferr">
                    <Ms n="error" />
                    {e2.ownerType}
                  </div>
                )}
                <div className="fgrid" style={{ marginTop: 18 }}>
                  {form.ownerType && form.ownerType !== "Individual" && (
                    <TextField label="Number of Owners" value={form.numberOfOwners} onChange={(v) => set("numberOfOwners", digitsOnly(v).slice(0, 3))} placeholder="Enter number of owners" inputMode="numeric" />
                  )}
                  <TextField label="Year of Purchase" icon="calendar_month" value={form.yearOfPurchase} onChange={(v) => set("yearOfPurchase", digitsOnly(v).slice(0, 4))} placeholder="Enter year" inputMode="numeric" />
                </div>
                <div style={{ marginTop: 22 }}>
                  <label className="fl">Is the property under any loan?</label>
                  <Opts two options={["Yes", "No"]} value={form.isPropertyUnderLoan ? "Yes" : "No"} onChange={(v) => set("isPropertyUnderLoan", v === "Yes")} />
                </div>
                {form.isPropertyUnderLoan && (
                  <div className="reveal fgrid" style={{ marginTop: 14 }}>
                    <TextField label="Loan Amount" prefix="₹" value={form.loanAmount} onChange={(v) => set("loanAmount", v)} placeholder="Enter loan amount" inputMode="numeric" />
                    <TextField label="Monthly EMI" prefix="₹" value={form.monthlyEmi} onChange={(v) => set("monthlyEmi", v)} placeholder="Enter monthly EMI" inputMode="numeric" />
                  </div>
                )}
              </>
            )}

            {step === 2 && (
              <>
                <div className="sect">
                  <span className="lbl">Property Documents</span>
                </div>
                {DOCS.map((d) => (
                  <DocRow
                    key={d.key}
                    label={d.label}
                    required={d.required}
                    file={docs[d.key]}
                    error={docTried && d.required}
                    onPick={(f) => {
                      setTouched(true);
                      setDocs((p) => ({ ...p, [d.key]: f }));
                    }}
                    onRemove={() => setDocs((p) => ({ ...p, [d.key]: null }))}
                  />
                ))}
                <Consent checked={consent} onToggle={() => setConsent((c) => !c)} text="I confirm that the information provided is correct." />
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
                <button type="button" className={`btn p${!consent ? " is-off" : ""}`} onClick={submit} disabled={loading || !consent}>
                  {loading ? (
                    <>
                      <Spinner />
                      Submitting...
                    </>
                  ) : (
                    <>
                      Submit
                      <Ms n="send" />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
          <SideCard />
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
      <ErrorListModal open={!!errModal} title="Please fill all mandatory fields:" errors={errModal || []} onClose={() => setErrModal(null)} />
      <LeaveModal open={!!leaveTo} onStay={() => setLeaveTo(null)} onLeave={leave} />
      <Toast toast={toast} onDone={clearToast} />
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  landProtectionApi,
  pincodeApi,
  convertToSqYards,
  resolvePlanForSqYards,
  exceedsMaxLandSize,
  LandProtectionRequestData,
  LAND_AREA_UNITS,
} from "@/lib/api";
import { SUBMIT_LOGIN_NOTE, useRequireAuth } from "@/hooks/useRequireAuth";
import { useFormDraft } from "@/hooks/useFormDraft";
import { HelpCard, Loading, Modal, Ms, Toast } from "@/components/v2/services/ServiceShell";
import {
  PricedProperty,
  saveLandPricingSession,
} from "@/components/v2/services/landPricingSession";

const MAX_PROPERTIES = 3;

interface PropertyDraft {
  uid: string;
  location: string;
  pincode: string;
  agentCode: string;
  areaValue: string;
  areaUnit: string;
  surveyNumbers: string[];
  dimension: File | null;
  layout: File | null;
  mapLink: string;
}

type Errors = Partial<Record<"fullName" | "phone" | "location" | "pincode" | "area" | "dimension", string>>;

let uidSeq = 0;
const emptyDraft = (): PropertyDraft => ({
  uid: `p${Date.now()}-${uidSeq++}`,
  location: "",
  pincode: "",
  agentCode: "",
  areaValue: "",
  areaUnit: LAND_AREA_UNITS[0],
  surveyNumbers: [],
  dimension: null,
  layout: null,
  mapLink: "",
});

/** Coordinates from a pasted Google Maps link, when the link carries them. */
function parseLatLng(link: string): { latitude: number; longitude: number } | null {
  const patterns = [
    /@(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/,
    /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/,
    /[?&](?:q|query|ll|destination)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/,
  ];
  for (const re of patterns) {
    const m = link.match(re);
    if (m) {
      const latitude = parseFloat(m[1]);
      const longitude = parseFloat(m[2]);
      if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) return { latitude, longitude };
    }
  }
  return null;
}

function FileBox({
  id,
  label,
  required,
  file,
  error,
  onSelect,
}: {
  id: string;
  label: string;
  required?: boolean;
  file: File | null;
  error?: string;
  onSelect: (f: File | null) => void;
}) {
  const view = () => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  return (
    <div className="full">
      <label className="fl" htmlFor={id}>
        {label} {required && <i>*</i>}
      </label>
      <div className={`upload${error ? " err" : ""}`}>
        <span className="ibox">
          <Ms n="description" />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <b style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {file ? file.name : label}
          </b>
          <div className="faint small">JPG, PNG or PDF</div>
        </div>
        {file ? (
          <>
            <button type="button" className="btn t s" onClick={view}>
              View Image
            </button>
            <button type="button" className="btn t s" aria-label="Remove file" onClick={() => onSelect(null)}>
              <Ms n="delete" />
            </button>
          </>
        ) : (
          <label htmlFor={id} className="btn g s">
            <Ms n="upload" />
            Upload
          </label>
        )}
        <input
          id={id}
          type="file"
          accept="image/*,application/pdf"
          hidden
          onChange={(e) => {
            onSelect(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />
      </div>
      {error && (
        <div className="ferr">
          <Ms n="error" />
          {error}
        </div>
      )}
    </div>
  );
}

/**
 * Land Protection: "Get your plan and price". Collects up to three
 * properties, creates a request per property (with the customer's documents,
 * before any payment so an abandoned payment still reaches admin), then hands
 * over to Land Pricing for the per-property plan and payment.
 */
export default function LandProtectionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromRequestId = searchParams.get("fromRequest");
  const returnOrderId = searchParams.get("order_id");
  const { requireAuth } = useRequireAuth();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [draft, setDraft] = useState<PropertyDraft>(emptyDraft);
  const [added, setAdded] = useState<PropertyDraft[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [surveyInput, setSurveyInput] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [toast, setToast] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [prefilling, setPrefilling] = useState(Boolean(fromRequestId));
  const [viewing, setViewing] = useState<number | null>(null);
  const [serviceable, setServiceable] = useState<Set<string> | null>(null);
  const created = useRef(new Map<string, PricedProperty>());

  // A Cashfree return that lands here (older return URL) is settled on Land Pricing.
  useEffect(() => {
    if (returnOrderId) router.replace(`/land-pricing?order_id=${encodeURIComponent(returnOrderId)}`);
  }, [returnOrderId, router]);

  useEffect(() => {
    pincodeApi
      .getAllServiceable()
      .then(setServiceable)
      .catch(() => setServiceable(new Set()));
  }, []);

  // Set when arriving from an admin-approved out-of-range request in My
  // Requests, so the visitor does not retype details already on file.
  useEffect(() => {
    if (!fromRequestId) return;
    let cancelled = false;
    (async () => {
      try {
        const request = await landProtectionApi.getRequestById(fromRequestId);
        if (cancelled) return;
        const match = request.landArea?.trim().match(/^([\d.]+)\s*(.*)$/);
        const unit = LAND_AREA_UNITS.find(
          (u) => u.toLowerCase() === (match?.[2] ?? "").trim().toLowerCase(),
        );
        setFullName(request.fullName ?? "");
        setPhone(request.phone ?? "");
        setDraft((d) => ({
          ...d,
          location: request.landLocation || request.location || "",
          pincode: request.pincode ?? "",
          areaValue: match?.[1] ?? "",
          areaUnit: unit ?? LAND_AREA_UNITS[0],
          surveyNumbers: request.surveyNumbers ?? [],
        }));
      } catch (err) {
        console.error("Could not prefill from the existing request", err);
      } finally {
        if (!cancelled) setPrefilling(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fromRequestId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const set = <K extends keyof PropertyDraft>(key: K, value: PropertyDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    const errKey = key === "areaValue" ? "area" : key;
    if (errKey in errors) setErrors((e) => ({ ...e, [errKey]: undefined }));
  };

  const isOutside = (pin: string) =>
    Boolean(serviceable && serviceable.size > 0 && pin.length === 6 && !serviceable.has(pin));

  const draftIsEmpty = (d: PropertyDraft) =>
    !d.location.trim() && !d.pincode.trim() && !d.areaValue.trim() && !d.dimension;

  const contactErrors = (): Errors => {
    const e: Errors = {};
    const name = fullName.trim();
    if (!name) e.fullName = "Full name is required";
    else if (name.length < 2) e.fullName = "Full name must be at least 2 characters";
    if (!phone.trim()) e.phone = "Mobile number is required";
    else if (!/^\d{10}$/.test(phone.trim())) e.phone = "Enter a valid 10 digit mobile number";
    return e;
  };

  const validate = (d: PropertyDraft): Errors => {
    const e: Errors = contactErrors();
    if (!d.location.trim()) e.location = "Location is required";
    else if (d.location.trim().length < 2) e.location = "Location must be at least 2 characters";
    if (!d.pincode.trim()) e.pincode = "Pincode is required";
    else if (!/^\d{6}$/.test(d.pincode.trim())) e.pincode = "Enter a valid 6 digit pincode";
    if (!d.areaValue.trim() || !(parseFloat(d.areaValue) > 0)) e.area = "Land area is required";
    if (!d.dimension) e.dimension = "Please upload the dimension page";
    return e;
  };

  const commitDraft = (): PropertyDraft[] | null => {
    const e = validate(draft);
    setErrors(e);
    if (Object.keys(e).length > 0) return null;
    const next = [...added];
    if (editing !== null) next[editing] = draft;
    else next.push(draft);
    return next;
  };

  const addAnother = () => {
    const next = commitDraft();
    if (!next) return;
    setAdded(next);
    setEditing(null);
    setDraft(emptyDraft());
    setSurveyInput("");
  };

  const editProperty = (i: number) => {
    // Keep a half-filled new property rather than losing it.
    const keep = editing === null && !draftIsEmpty(draft) && Object.keys(validate(draft)).length === 0;
    const list = [...added];
    if (editing !== null) list[editing] = draft;
    else if (keep) list.push(draft);
    setAdded(list);
    setDraft(list[i]);
    setEditing(i);
    setErrors({});
    setSurveyInput("");
  };

  const addSurvey = () => {
    const sn = surveyInput.trim();
    if (sn && !draft.surveyNumbers.includes(sn)) set("surveyNumbers", [...draft.surveyNumbers, sn]);
    setSurveyInput("");
  };

  // Name, phone and the property being typed survive the login detour.
  // Uploaded files cannot be kept, so the dimension page is picked again.
  type SavedDraft = { fullName: string; phone: string; draft: PropertyDraft };
  const saveDraft = useFormDraft<SavedDraft>("land-protection", (d) => {
    if (fromRequestId) return;
    setFullName(d.fullName || "");
    setPhone(d.phone || "");
    if (d.draft) setDraft({ ...emptyDraft(), ...d.draft, dimension: null, layout: null });
  });

  const getPrice = async () => {
    let list: PropertyDraft[] | null;
    if (editing === null && draftIsEmpty(draft) && added.length > 0) {
      const e = contactErrors();
      setErrors(e);
      list = Object.keys(e).length === 0 ? added : null;
    } else {
      list = commitDraft();
    }
    if (!list) return;
    if (!requireAuth(SUBMIT_LOGIN_NOTE)) {
      saveDraft({ fullName, phone, draft: { ...draft, dimension: null, layout: null } });
      return;
    }

    setSubmitting(true);
    try {
      let codes = serviceable;
      if (!codes) {
        codes = await pincodeApi.getAllServiceable().catch(() => new Set<string>());
        setServiceable(codes);
      }
      const priced: PricedProperty[] = [];
      for (const d of list) {
        const done = created.current.get(d.uid);
        if (done) {
          priced.push(done);
          continue;
        }
        const pin = d.pincode.trim();
        const outOfRange = codes.size > 0 && !codes.has(pin);
        const areaValue = parseFloat(d.areaValue.trim()) || 0;
        const sqYards = convertToSqYards(areaValue, d.areaUnit);
        const tooLarge = sqYards < 0 || exceedsMaxLandSize(areaValue, d.areaUnit);
        // Prices come from the admin-managed subscription plans, same source
        // the app quotes from, with the built-in list as a fallback.
        const plan = !outOfRange && !tooLarge ? await resolvePlanForSqYards(sqYards) : null;
        const area = `${d.areaValue.trim()} ${d.areaUnit}`;
        const coords = d.mapLink.trim() ? parseLatLng(d.mapLink.trim()) : null;
        const payload: LandProtectionRequestData & {
          agentCode?: string;
          latitude?: number;
          longitude?: number;
        } = {
          fullName: fullName.trim(),
          phone: phone.trim(),
          countryCode: "+91",
          landLocation: d.location.trim(),
          landArea: area,
          location: d.location.trim(),
          pincode: pin,
          surveyNumbers: d.surveyNumbers.length > 0 ? d.surveyNumbers : undefined,
          isOutOfRange: !plan || undefined,
          // Recorded up front so the backend can fall back to it on payment.
          planTitle: plan?.name || undefined,
          planAmount: plan?.offer || undefined,
          landLayout: d.layout,
          landDimension: d.dimension,
          agentCode: d.agentCode.trim() || undefined,
          latitude: coords?.latitude,
          longitude: coords?.longitude,
        };
        const req = await landProtectionApi.requestQuote(payload);
        const entry: PricedProperty = {
          requestId: req.id,
          location: d.location.trim(),
          area,
          pincode: pin,
          plan,
          paid: false,
        };
        created.current.set(d.uid, entry);
        priced.push(entry);
      }
      saveLandPricingSession({ fullName: fullName.trim(), phone: phone.trim(), properties: priced });
      router.push("/land-pricing");
    } catch (err) {
      console.error(err);
      setToast("Failed to submit. Please try again.");
      setSubmitting(false);
    }
  };

  if (prefilling || returnOrderId) {
    return <Loading text={returnOrderId ? "Verifying your payment..." : "Loading your request..."} />;
  }

  const propNo = editing !== null ? editing + 1 : added.length + 1;
  const canAddMore = editing !== null || added.length + 1 < MAX_PROPERTIES;
  const viewed = viewing !== null ? added[viewing] : null;

  return (
    <div className="lpf">
      <div className="ph-band">
        <div className="wrap">
          <div className="crumb">
            <Link href="/">Home</Link>
            <Ms n="chevron_right" />
            <Link href="/land-protection">Land Protection</Link>
            <Ms n="chevron_right" />
            Your land
          </div>
          <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
            <div>
              <h1 className="h1">Get your plan and price</h1>
              <p className="muted" style={{ marginTop: 4 }}>
                Enter your details here to register
              </p>
            </div>
            <div className="row">
              <Link className="chip" href="/profile">
                <Ms n="history" />
                History
              </Link>
              <Link className="chip" href="/faqs">
                <Ms n="help" />
                FAQs
              </Link>
            </div>
          </div>
          <div className="flow">
            <span className="st on">
              <i>1</i>Your land
            </span>
            <span className="bar" />
            <span className="st">
              <i>2</i>Plan
            </span>
            <span className="bar" />
            <span className="st">
              <i>3</i>Payment
            </span>
          </div>
        </div>
      </div>

      <main className="wrap" style={{ paddingTop: 24 }}>
        <div className="split">
          <div className="card pad">
            <div className="lbl">Property {propNo}</div>
            <div className="fgrid" style={{ marginTop: 14 }}>
              <div>
                <label className="fl" htmlFor="lp-name">
                  Full Name <i>*</i>
                </label>
                <div className={`field${errors.fullName ? " err" : ""}`}>
                  <input
                    id="lp-name"
                    value={fullName}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    onChange={(e) => {
                      if (/[^a-zA-Z\s]/.test(e.target.value)) return;
                      setFullName(e.target.value);
                      setErrors((x) => ({ ...x, fullName: undefined }));
                    }}
                  />
                </div>
                {errors.fullName && (
                  <div className="ferr">
                    <Ms n="error" />
                    {errors.fullName}
                  </div>
                )}
              </div>
              <div>
                <label className="fl" htmlFor="lp-phone">
                  Mobile number <i>*</i>
                </label>
                <div className={`field${errors.phone ? " err" : ""}`}>
                  <span className="pre">🇮🇳 +91</span>
                  <input
                    id="lp-phone"
                    value={phone}
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Enter mobile number"
                    autoComplete="tel-national"
                    onChange={(e) => {
                      if (e.target.value !== "" && !/^\d*$/.test(e.target.value)) return;
                      setPhone(e.target.value);
                      setErrors((x) => ({ ...x, phone: undefined }));
                    }}
                  />
                </div>
                {errors.phone && (
                  <div className="ferr">
                    <Ms n="error" />
                    {errors.phone}
                  </div>
                )}
              </div>
              <div className="full">
                <label className="fl" htmlFor="lp-loc">
                  Search Land Location <i>*</i>
                </label>
                <div className={`field${errors.location ? " err" : ""}`}>
                  <Ms n="search" />
                  <input
                    id="lp-loc"
                    value={draft.location}
                    placeholder="Search land location"
                    onChange={(e) => {
                      const v = e.target.value;
                      set("location", v);
                      // A pincode typed into the location fills the Pincode field.
                      const pin = v.match(/\b(\d{6})\b/);
                      if (pin && !draft.pincode) set("pincode", pin[1]);
                    }}
                  />
                </div>
                {errors.location && (
                  <div className="ferr">
                    <Ms n="error" />
                    {errors.location}
                  </div>
                )}
              </div>
              <div>
                <label className="fl" htmlFor="lp-pin">
                  Pincode <i>*</i>
                </label>
                <div className={`field${errors.pincode ? " err" : ""}`} style={{ background: "#FAFBFD" }}>
                  <input
                    id="lp-pin"
                    value={draft.pincode}
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Enter pincode"
                    onChange={(e) => {
                      if (e.target.value !== "" && !/^\d*$/.test(e.target.value)) return;
                      set("pincode", e.target.value);
                    }}
                  />
                </div>
                <div className="fhelp">Fills in when you pick a location</div>
                {errors.pincode && (
                  <div className="ferr">
                    <Ms n="error" />
                    {errors.pincode}
                  </div>
                )}
              </div>
              <div>
                <label className="fl" htmlFor="lp-agent">
                  Agent code (optional)
                </label>
                <div className="field">
                  <input
                    id="lp-agent"
                    value={draft.agentCode}
                    placeholder="Enter agent code"
                    onChange={(e) => set("agentCode", e.target.value)}
                  />
                </div>
                <div className="fhelp">If an agent referred you, enter their code so they get credited.</div>
              </div>
              <div className="full">
                <label className="fl" htmlFor="lp-area">
                  Land Area <i>*</i>
                </label>
                <div className="area-row">
                  <div className={`field${errors.area ? " err" : ""}`}>
                    <input
                      id="lp-area"
                      value={draft.areaValue}
                      inputMode="decimal"
                      placeholder="Enter land area"
                      onChange={(e) => {
                        if (e.target.value !== "" && !/^\d*\.?\d*$/.test(e.target.value)) return;
                        set("areaValue", e.target.value);
                      }}
                    />
                  </div>
                  <div className="seg" role="radiogroup" aria-label="Area unit">
                    {LAND_AREA_UNITS.map((u) => (
                      <button
                        key={u}
                        type="button"
                        role="radio"
                        aria-checked={draft.areaUnit === u}
                        className={draft.areaUnit === u ? "on" : ""}
                        onClick={() => set("areaUnit", u)}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>
                {draft.areaUnit === "Acres" && (
                  <div className="fhelp">For land measured in Acres, our team will contact you shortly.</div>
                )}
                {errors.area && (
                  <div className="ferr">
                    <Ms n="error" />
                    {errors.area}
                  </div>
                )}
              </div>
              <div className="full">
                <label className="fl" htmlFor="lp-sv">
                  Survey Numbers (Optional)
                </label>
                <div className="row">
                  <div className="field" style={{ flex: 1 }}>
                    <input
                      id="lp-sv"
                      value={surveyInput}
                      placeholder="Enter survey number"
                      onChange={(e) => setSurveyInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addSurvey();
                        }
                      }}
                    />
                  </div>
                  <button type="button" className="btn g" onClick={addSurvey}>
                    Add
                  </button>
                </div>
                {draft.surveyNumbers.length > 0 && (
                  <div className="sv">
                    {draft.surveyNumbers.map((sn) => (
                      <span key={sn}>
                        {sn}
                        <button
                          type="button"
                          aria-label={`Remove ${sn}`}
                          onClick={() =>
                            set(
                              "surveyNumbers",
                              draft.surveyNumbers.filter((n) => n !== sn),
                            )
                          }
                        >
                          <Ms n="close" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <FileBox
                id="lp-dim"
                label="Upload Dimension Page"
                required
                file={draft.dimension}
                error={errors.dimension}
                onSelect={(f) => set("dimension", f)}
              />
              <FileBox
                id="lp-layout"
                label="Upload Land Layout (Optional)"
                file={draft.layout}
                onSelect={(f) => set("layout", f)}
              />
              <div className="full">
                <label className="fl" htmlFor="lp-map">
                  Property Location Link (Google Maps)
                </label>
                <div className="field">
                  <Ms n="link" />
                  <input
                    id="lp-map"
                    value={draft.mapLink}
                    inputMode="url"
                    placeholder="Paste a Google Maps link"
                    onChange={(e) => set("mapLink", e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="acts">
              <button type="button" className="btn g" disabled={!canAddMore || submitting} onClick={addAnother}>
                <Ms n={editing !== null ? "check" : "add"} />
                {editing !== null ? "Save Property" : "Add Another Property"}
              </button>
              <button type="button" className="btn p" disabled={submitting} onClick={getPrice}>
                {submitting ? (
                  <>
                    <Ms n="progress_activity" className="v2-spin" />
                    Checking eligibility...
                  </>
                ) : (
                  <>
                    Get your price
                    <Ms n="arrow_forward" />
                  </>
                )}
              </button>
            </div>
          </div>

          <aside className="stack g16 sticky">
            {added.length > 0 && (
              <div className="card pad">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <div className="h4">Added Properties ({added.length})</div>
                  <span className="pill grey">
                    {added.length} of {MAX_PROPERTIES}
                  </span>
                </div>
                <div className="stack g8" style={{ marginTop: 14 }}>
                  {added.map((p, i) => (
                    <div key={p.uid} className={`prow${editing === i ? " sel" : ""}`}>
                      <span className={`no${editing === i ? " on" : ""}`}>{i + 1}</span>
                      <div className="info">
                        <b>
                          Property {i + 1}
                          {isOutside(p.pincode) && (
                            <span className="pill amber" style={{ marginLeft: 4 }}>
                              Outside area
                            </span>
                          )}
                        </b>
                        <span>
                          {p.location} · {p.areaValue} {p.areaUnit}
                        </span>
                      </div>
                      <div className="act">
                        <button type="button" className="btn t s" onClick={() => setViewing(i)}>
                          View
                        </button>
                        <button type="button" className="btn t s" onClick={() => editProperty(i)}>
                          Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="faint small" style={{ marginTop: 12 }}>
                  The property you are filling in now is added when you press Get your price.
                </p>
              </div>
            )}
            <HelpCard title="Need help with Land Protection?" className="card pad help" />
          </aside>
        </div>
      </main>

      {viewed && (
        <Modal onClose={() => setViewing(null)}>
          <div className="mh">
            <span className="ibox">
              <Ms n="landscape" f />
            </span>
            <div>
              <div className="h3">Property {viewing! + 1}</div>
            </div>
            <button type="button" className="x" aria-label="Close" onClick={() => setViewing(null)}>
              <Ms n="close" />
            </button>
          </div>
          <div className="mb">
            <div className="kv">
              <span>Location</span>
              <b>{viewed.location}</b>
            </div>
            <div className="kv">
              <span>Pincode</span>
              <b>{viewed.pincode}</b>
            </div>
            <div className="kv">
              <span>Land Area</span>
              <b>
                {viewed.areaValue} {viewed.areaUnit}
              </b>
            </div>
            {viewed.surveyNumbers.length > 0 && (
              <div className="kv">
                <span>Survey Numbers</span>
                <b>{viewed.surveyNumbers.join(", ")}</b>
              </div>
            )}
            {viewed.agentCode && (
              <div className="kv">
                <span>Agent code</span>
                <b>{viewed.agentCode}</b>
              </div>
            )}
            <div className="kv">
              <span>Dimension Page</span>
              <b>{viewed.dimension?.name ?? "-"}</b>
            </div>
          </div>
          <div className="mf">
            <button type="button" className="btn g" onClick={() => setViewing(null)}>
              Close
            </button>
            <button
              type="button"
              className="btn p"
              onClick={() => {
                const i = viewing!;
                setViewing(null);
                editProperty(i);
              }}
            >
              Edit
            </button>
          </div>
        </Modal>
      )}
      {toast && <Toast text={toast} bad />}
    </div>
  );
}

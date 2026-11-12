"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  propertySubmissionApi,
  PROPERTY_CATEGORIES,
  UNITS_BY_CATEGORY,
  PROPERTY_FACINGS,
} from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { SUBMIT_LOGIN_NOTE, useRequireAuth } from "@/hooks/useRequireAuth";
import { useFormDraft } from "@/hooks/useFormDraft";
import LocationSearch from "./LocationSearch";
import {
  Checklist,
  CheckState,
  FieldError,
  FilePicker,
  FileRow,
  IMAGE_FAILED,
  MAX_IMAGES,
  Modal,
  Ms,
  PROCESSED_TEXT,
  PreviewCard,
  ResultModal,
  Thumbs,
  UploadBox,
  acceptImages,
  exceedsSizeLimit,
  fileUrl,
  formatINR,
  press,
  releaseFile,
  submitErrorMessage,
  useToast,
} from "./shared";

/* Categories that also ask for a plot location / landmark. */
const PLOT_LOCATION_CATEGORIES = ["Open Plots", "Agriculture Land", "Farmlands", "Farmhouse"];

type ListingType = "Sell" | "Resale";
type ModalKind = null | "exit" | "review" | "processed";

interface Done {
  title: string;
  location: string;
  img?: string;
}

export default function SellPropertyFlow() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { requireAuth } = useRequireAuth();
  const { toast, showToast } = useToast();

  const [listingType, setListingType] = useState<ListingType>("Sell");
  const [category, setCategory] = useState("");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [location, setLocation] = useState("");
  const [pincode, setPincode] = useState("");
  const [pincodeAuto, setPincodeAuto] = useState(false);
  const [plotLocation, setPlotLocation] = useState("");
  const [size, setSize] = useState("");
  const [unit, setUnit] = useState("");
  const [price, setPrice] = useState("");
  const [negotiable, setNegotiable] = useState<"" | "Yes" | "No">("");
  const [facing, setFacing] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [layouts, setLayouts] = useState<File[]>([]);
  const [documents, setDocuments] = useState<File[]>([]);

  const [attempted, setAttempted] = useState(false);
  const [modal, setModal] = useState<ModalKind>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  /* Prefill name and mobile from the signed in profile, once. */
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || !user) return;
    prefilled.current = true;
    const fullName = (user.fullName || user.name || "").replace(/[^a-zA-Z\s]/g, "").trim();
    const phone = (user.phoneNumber || "").replace(/\D/g, "").slice(-10);
    if (fullName) setName((n) => n || fullName);
    if (phone) setMobile((m) => m || phone);
  }, [user]);

  const units = category ? UNITS_BY_CATEGORY[category] ?? [] : [];
  const showPlotLocation = PLOT_LOCATION_CATEGORIES.includes(category);
  const listingTypeValue = listingType === "Sell" ? "Sell (New)" : "Resale (Old)";

  /* ---------- validation (shown after the first submit attempt) ---------- */
  const errors = {
    category: !category ? "Category is required" : "",
    name: !name.trim() ? "Name is required" : "",
    mobile: !mobile ? "Mobile number is required" : !/^\d{10}$/.test(mobile) ? "Enter a valid 10 digit number" : "",
    location: !location.trim() ? "Location is required" : "",
    size: !size.trim()
      ? "Size is required"
      : !(parseFloat(size) > 0)
        ? "Size must be more than zero"
        : !unit
          ? "Please select a unit"
          : "",
    price: !price ? "Price is required" : !(Number(price) > 0) ? "Price must be more than zero" : "",
    negotiable: !negotiable ? "Please select" : "",
    facing: !facing ? "Facing is required" : "",
    images: images.length === 0 ? "At least one image is required" : "",
  };
  const valid = Object.values(errors).every((e) => !e);
  const err = (k: keyof typeof errors) => (attempted ? errors[k] : "");

  const check = (ok: boolean): CheckState => (ok ? "ok" : attempted ? "bad" : "");
  const checklist = [
    { label: "Category", state: check(!errors.category) },
    { label: "Name and mobile number", state: check(!errors.name && !errors.mobile) },
    { label: "Location", state: check(!errors.location) },
    { label: "Plot size and unit", state: check(!errors.size) },
    { label: "Price and negotiable", state: check(!errors.price && !errors.negotiable) },
    { label: "Facing", state: check(!errors.facing) },
    { label: "At least one property image", state: check(!errors.images) },
  ];

  /* ---------- handlers ---------- */
  const pickCategory = (c: string) => {
    const list = UNITS_BY_CATEGORY[c] ?? [];
    setCategory(c);
    setUnit(c === "Apartments" ? "Sq. Ft" : list.length === 1 ? list[0] : list.includes(unit) ? unit : "");
  };

  const addImages = (list: FileList | null) => {
    const { ok, failed } = acceptImages(list);
    if (failed) showToast(IMAGE_FAILED, "bad");
    if (ok.length) setImages((prev) => [...prev, ...ok].slice(0, MAX_IMAGES));
  };
  const addLayouts = (list: FileList | null) => {
    const { ok, failed } = acceptImages(list);
    if (failed) showToast(IMAGE_FAILED, "bad");
    if (ok.length) setLayouts((prev) => [...prev, ...ok].slice(0, MAX_IMAGES));
  };
  const removeAt = (setter: typeof setImages, list: File[], i: number) => {
    releaseFile(list[i]);
    setter(list.filter((_, idx) => idx !== i));
  };

  /* Typed values survive the login detour (files cannot be kept). */
  type Draft = {
    listingType: ListingType;
    category: string;
    name: string;
    mobile: string;
    location: string;
    pincode: string;
    plotLocation: string;
    size: string;
    unit: string;
    price: string;
    negotiable: "" | "Yes" | "No";
    facing: string;
    description: string;
  };
  const saveDraft = useFormDraft<Draft>("sell-property", (d) => {
    if (d.listingType) setListingType(d.listingType);
    setCategory(d.category || "");
    setName(d.name || "");
    setMobile(d.mobile || "");
    setLocation(d.location || "");
    setPincode(d.pincode || "");
    setPlotLocation(d.plotLocation || "");
    setSize(d.size || "");
    setUnit(d.unit || "");
    setPrice(d.price || "");
    setNegotiable(d.negotiable || "");
    setFacing(d.facing || "");
    setDescription(d.description || "");
  });

  const onSubmitClick = () => {
    setAttempted(true);
    if (!valid) {
      showToast("Please fill all mandatory fields", "red");
      return;
    }
    if (!requireAuth(SUBMIT_LOGIN_NOTE)) {
      saveDraft({
        listingType, category, name, mobile, location, pincode, plotLocation,
        size, unit, price, negotiable, facing, description,
      });
      return;
    }
    if (exceedsSizeLimit(size, unit)) {
      setModal("processed");
      return;
    }
    setModal("review");
  };

  const submit = async () => {
    if (!valid) return;
    if (!requireAuth(SUBMIT_LOGIN_NOTE)) {
      setModal(null);
      return;
    }
    setSubmitting(true);
    try {
      await propertySubmissionApi.submit({
        title: name.trim(),
        category,
        listingType: listingTypeValue,
        size: size.trim(),
        unit,
        facing,
        price,
        priceNegotiable: negotiable as "Yes" | "No",
        description: description.trim() || undefined,
        location: location.trim(),
        pincode: pincode.trim() || undefined,
        plotLocation: showPlotLocation ? plotLocation.trim() || undefined : undefined,
        image: images,
        layoutImage: layouts,
        documents,
      });
      setDone({
        title: `${category}, ${size.trim()} ${unit}`,
        location: location.trim(),
        img: images[0] ? fileUrl(images[0]) : undefined,
      });
      setModal(null);
      window.scrollTo({ top: 0 });
    } catch (e) {
      console.error("Submission failed", e);
      setModal(null);
      showToast(submitErrorMessage(e), "red");
    } finally {
      setSubmitting(false);
    }
  };

  /* ---------- thank you ---------- */
  if (done) {
    return (
      <main className="wrap">
        <div className="done-wrap">
          <div className="card">
            <div className="result-ic ok">
              <Ms n="task_alt" f />
            </div>
            <div className="h2">Thank You for Posting Property with Landwalaa!</div>
            <p className="lead" style={{ marginTop: 10 }}>
              We will verify your property and reach out to you shortly.
            </p>
            <div
              className="card pad-s"
              style={{ marginTop: 24, textAlign: "left", boxShadow: "none", display: "flex", gap: 14, alignItems: "center" }}
            >
              {done.img && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={done.img}
                  alt=""
                  style={{ width: 64, height: 64, borderRadius: 14, objectFit: "cover" }}
                />
              )}
              <div style={{ minWidth: 0, flex: 1 }}>
                <b style={{ display: "block" }}>{done.title}</b>
                <span className="muted small">{done.location}</span>
              </div>
              <span className="pill amber">Pending</span>
            </div>
            <div className="stack g8" style={{ marginTop: 24 }}>
              <Link className="btn p l" style={{ width: "100%" }} href="/">
                Go Back
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  /* ---------- form ---------- */
  const previewTitle = category && size.trim() && unit ? `${category}, ${size.trim()} ${unit}` : "";
  const tags = [facing && `${facing} facing`, negotiable === "Yes" && "Negotiable"].filter(Boolean) as string[];

  return (
    <>
      <div className="ph-band">
        <div className="wrap">
          <div className="crumb">
            <Link href="/">Home</Link>
            <Ms n="chevron_right" />
            <span>Sell Property</span>
          </div>
          <div className="sl-head">
            <div>
              <div className="h1">Sell Property</div>
              <div className="muted">We will verify your property and reach out to you shortly.</div>
            </div>
            <Link className="btn g" href="/my-listings">
              <Ms n="list_alt" />
              My Submissions
            </Link>
          </div>
        </div>
      </div>

      <main className="wrap sl-main">
        <div className="split">
          <div className="sl-col">
            {/* listing type */}
            <div className="card pad">
              <div className="sec-t">
                <div>
                  <div className="h4">What would you like to do?</div>
                  <div className="muted">Choose the type of listing</div>
                </div>
              </div>
              <div className="tcards" role="radiogroup">
                {(
                  [
                    ["Sell", "sell", "List a new property for sale"],
                    ["Resale", "replay", "List an existing property for resale"],
                  ] as const
                ).map(([t, icon, d]) => (
                  <div
                    key={t}
                    className={`tcard${listingType === t ? " on" : ""}`}
                    aria-checked={listingType === t}
                    {...press(() => setListingType(t))}
                    role="radio"
                  >
                    <span className="ibox">
                      <Ms n={icon} />
                    </span>
                    <div>
                      <b>{t}</b>
                      <span className="d">{d}</span>
                    </div>
                    <span className="tick" />
                  </div>
                ))}
              </div>
            </div>

            {/* category */}
            <div className="card pad">
              <div className="sec-t">
                <span className="ibox s">
                  <Ms n="category" />
                </span>
                <div>
                  <div className="h4">Property</div>
                  <div className="muted">
                    Fields marked <b style={{ color: "var(--red)" }}>*</b> are mandatory.
                  </div>
                </div>
              </div>
              <label className="fl">
                Select Category <i>*</i>
              </label>
              <div className="chips">
                {PROPERTY_CATEGORIES.map((c) => (
                  <span key={c} className={`chip${category === c ? " on" : ""}`} {...press(() => pickCategory(c))}>
                    {c}
                  </span>
                ))}
              </div>
              <FieldError msg={err("category")} />
            </div>

            {/* your details */}
            <div className="card pad">
              <div className="sec-t">
                <span className="ibox s">
                  <Ms n="person" />
                </span>
                <div className="h4">Your details</div>
              </div>
              <div className="fgrid">
                <div>
                  <label className="fl" htmlFor="sl-name">
                    Name <i>*</i>
                  </label>
                  <div className={`field${err("name") ? " err" : ""}`}>
                    <input
                      id="sl-name"
                      type="text"
                      placeholder="Name"
                      value={name}
                      onChange={(e) => {
                        // Letters and spaces only, matching the app's name validation
                        if (/[^a-zA-Z\s]/.test(e.target.value)) return;
                        setName(e.target.value);
                      }}
                    />
                  </div>
                  <FieldError msg={err("name")} />
                </div>
                <div>
                  <label className="fl" htmlFor="sl-mobile">
                    Mobile Number <i>*</i>
                  </label>
                  <div className={`field${err("mobile") ? " err" : ""}`}>
                    <span className="pre">🇮🇳 +91</span>
                    <input
                      id="sl-mobile"
                      type="tel"
                      inputMode="numeric"
                      placeholder="Mobile Number"
                      maxLength={10}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    />
                  </div>
                  <FieldError msg={err("mobile")} />
                </div>
              </div>
            </div>

            {/* location */}
            <div className="card pad">
              <div className="sec-t">
                <span className="ibox s">
                  <Ms n="location_on" />
                </span>
                <div>
                  <div className="h4">Location</div>
                  <div className="muted">Pick from the suggestions so the pincode fills in.</div>
                </div>
              </div>
              <div className="fgrid">
                <div className="full">
                  <LocationSearch
                    value={location}
                    err={!!err("location")}
                    onChange={(v) => setLocation(v)}
                    onPick={(s) => {
                      setLocation(s.label);
                      if (/^\d{6}$/.test(s.pincode)) {
                        setPincode(s.pincode);
                        setPincodeAuto(true);
                      }
                    }}
                  />
                  <FieldError msg={err("location")} />
                </div>
                <div>
                  <label className="fl" htmlFor="sl-pincode">
                    Pincode
                  </label>
                  <div className={`field${pincodeAuto ? " auto" : ""}`}>
                    <input
                      id="sl-pincode"
                      type="text"
                      inputMode="numeric"
                      placeholder="Pincode"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => {
                        setPincode(e.target.value.replace(/\D/g, "").slice(0, 6));
                        setPincodeAuto(false);
                      }}
                    />
                    {pincodeAuto && (
                      <span className="pill grey" style={{ marginLeft: "auto" }}>
                        Auto filled
                      </span>
                    )}
                  </div>
                </div>
                {showPlotLocation && (
                  <div>
                    <label className="fl" htmlFor="sl-plotloc">
                      Plot Location / Landmark
                    </label>
                    <div className="field">
                      <input
                        id="sl-plotloc"
                        type="text"
                        placeholder="Plot Location / Landmark"
                        value={plotLocation}
                        onChange={(e) => setPlotLocation(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* size and price */}
            <div className="card pad">
              <div className="sec-t">
                <span className="ibox s">
                  <Ms n="straighten" />
                </span>
                <div className="h4">Size and price</div>
              </div>
              <div className="fgrid">
                <div>
                  <label className="fl" htmlFor="sl-size">
                    Plot Size <i>*</i>
                  </label>
                  <div className={`field${attempted && !size.trim() ? " err" : ""}`}>
                    <input
                      id="sl-size"
                      type="text"
                      inputMode="decimal"
                      placeholder="Plot Size"
                      value={size}
                      onChange={(e) => {
                        if (e.target.value !== "" && !/^\d*\.?\d*$/.test(e.target.value)) return;
                        setSize(e.target.value);
                      }}
                    />
                  </div>
                  {units.length > 0 && (
                    <div className={`unit${attempted && !unit ? " err" : ""}`}>
                      {units.map((u) => (
                        <span key={u} className={unit === u ? "on" : ""} {...press(() => setUnit(u))}>
                          {u}
                        </span>
                      ))}
                    </div>
                  )}
                  {err("size") ? (
                    <FieldError msg={err("size")} />
                  ) : (
                    <div className="fhelp">Units change with the category.</div>
                  )}
                </div>
                <div>
                  <label className="fl" htmlFor="sl-price">
                    Price (₹) <i>*</i>
                  </label>
                  <div className={`field${err("price") ? " err" : ""}`}>
                    <Ms n="currency_rupee" />
                    <input
                      id="sl-price"
                      type="text"
                      inputMode="numeric"
                      placeholder="Price (₹)"
                      value={formatINR(price)}
                      onChange={(e) => setPrice(e.target.value.replace(/\D/g, "").slice(0, 12))}
                    />
                  </div>
                  <FieldError msg={err("price")} />
                </div>
                <div>
                  <label className="fl">
                    Price Negotiable <i>*</i>
                  </label>
                  <div className="yn" role="radiogroup">
                    {(["Yes", "No"] as const).map((v) => (
                      <div
                        key={v}
                        className={`opt${negotiable === v ? " on" : ""}`}
                        {...press(() => setNegotiable(v))}
                        role="radio"
                        aria-checked={negotiable === v}
                      >
                        <span className="dot" />
                        {v}
                      </div>
                    ))}
                  </div>
                  <FieldError msg={err("negotiable")} />
                </div>
                <div>
                  <label className="fl" htmlFor="sl-facing">
                    Facing <i>*</i>
                  </label>
                  <div className={`field sel${err("facing") ? " err" : ""}`}>
                    <Ms n="explore" />
                    <select
                      id="sl-facing"
                      className={facing ? "" : "ph"}
                      value={facing}
                      onChange={(e) => setFacing(e.target.value)}
                    >
                      <option value="" disabled>
                        Select
                      </option>
                      {PROPERTY_FACINGS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <FieldError msg={err("facing")} />
                </div>
                <div className="full">
                  <label className="fl" htmlFor="sl-desc">
                    Description (Optional)
                  </label>
                  <div className="field area">
                    <textarea
                      id="sl-desc"
                      placeholder="Description (Optional)"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* photos and documents */}
            <div className="card pad" id="focus-photos">
              <div className="sec-t">
                <span className="ibox s">
                  <Ms n="photo_library" />
                </span>
                <div className="h4">Photos and documents</div>
              </div>
              <div className="stack g20">
                <div>
                  <label className="fl">
                    Property Images <i>*</i>
                  </label>
                  <FilePicker accept="image/*" onFiles={addImages}>
                    {(open) =>
                      images.length === 0 ? (
                        <UploadBox
                          icon="add_photo_alternate"
                          title="Upload Property Images"
                          sub="JPG or PNG"
                          err={!!err("images")}
                          onOpen={open}
                        />
                      ) : (
                        <Thumbs
                          files={images}
                          addLabel="Add more"
                          onAdd={open}
                          onRemove={(i) => removeAt(setImages, images, i)}
                          onBroken={(i) => {
                            removeAt(setImages, images, i);
                            showToast(IMAGE_FAILED, "bad");
                          }}
                        />
                      )
                    }
                  </FilePicker>
                  <FieldError msg={err("images")} />
                </div>
                <div>
                  <label className="fl">Layout Image (Optional)</label>
                  <FilePicker accept="image/*" onFiles={addLayouts}>
                    {(open) => <UploadBox icon="map" title="Upload Layout Image" sub="Optional" onOpen={open} />}
                  </FilePicker>
                  {layouts.map((f, i) => (
                    <FileRow key={`${f.name}-${i}`} file={f} onRemove={() => removeAt(setLayouts, layouts, i)} />
                  ))}
                </div>
                <div>
                  <label className="fl">Documents (PDF, JPG - Optional)</label>
                  <FilePicker
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    onFiles={(l) => setDocuments((prev) => [...prev, ...Array.from(l ?? [])])}
                  >
                    {(open) => (
                      <UploadBox icon="description" title="Upload Documents" sub="PDF or JPG, optional" onOpen={open} />
                    )}
                  </FilePicker>
                  {documents.map((f, i) => (
                    <FileRow
                      key={`${f.name}-${i}`}
                      file={f}
                      onRemove={() => setDocuments((prev) => prev.filter((_, idx) => idx !== i))}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="acts">
              <button type="button" className="btn g" onClick={() => setModal("exit")}>
                Cancel
              </button>
              <div className="r">
                <button type="button" className="btn p l" onClick={onSubmitClick}>
                  Submit Property
                  <Ms n="arrow_forward" />
                </button>
              </div>
            </div>
          </div>

          {/* side column */}
          <div className="sticky sl-col">
            <PreviewCard
              lbl={previewTitle ? "Listing preview" : undefined}
              img={images[0] ? fileUrl(images[0]) : undefined}
              emptyIcon="image"
              pill={listingTypeValue}
              photos={images.length}
              title={previewTitle}
              titlePh="Your property name"
              loc={location.trim()}
              locPh="Location"
              tags={tags}
              price={price ? formatINR(price) : ""}
            />
            <Checklist title="Mandatory fields" items={checklist} />
            <div className="card pad">
              <div className="lbl" style={{ marginBottom: 14 }}>
                What happens next
              </div>
              <div className="nx">
                <div>
                  <b>1</b>You review your listing before it is sent.
                </div>
                <div>
                  <b>2</b>We will verify your property and reach out to you shortly.
                </div>
                <div>
                  <b>3</b>Track it any time under My Submissions.
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {toast}

      {modal === "exit" && (
        <ResultModal
          icon="warning"
          tone="wait"
          title="Exit Listing?"
          text="All your changes will be lost. Are you sure you want to exit?"
          onClose={() => setModal(null)}
          actions={
            <>
              <button type="button" className="btn g" onClick={() => setModal(null)}>
                Continue
              </button>
              <button type="button" className="btn r" onClick={() => router.push("/")}>
                Exit
              </button>
            </>
          }
        />
      )}

      {modal === "processed" && (
        <ResultModal
          icon="check_circle"
          tone="ok"
          title="Request Processed"
          text={PROCESSED_TEXT}
          onClose={() => setModal(null)}
          actions={
            <button type="button" className="btn p" onClick={() => router.push("/")}>
              OK
            </button>
          }
        />
      )}

      {modal === "review" && (
        <Modal onClose={() => !submitting && setModal(null)} label="Review Your Listing">
          <div className="mh">
            <span className="ibox">
              <Ms n="fact_check" />
            </span>
            <div>
              <div className="h3">Review Your Listing</div>
              <div className="muted small">Please confirm the details are correct before submitting.</div>
            </div>
            <span className="x" aria-label="Close" {...press(() => !submitting && setModal(null))}>
              <Ms n="close" />
            </span>
          </div>
          <div className="mb">
            <div className="rv-thumbs" style={{ margin: "0 0 8px", flexWrap: "wrap" }}>
              {images.map((f, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={`${f.name}-${i}`} src={fileUrl(f)} alt="" />
              ))}
            </div>
            <div className="kv">
              <span>Category</span>
              <b>{category}</b>
            </div>
            <div className="kv">
              <span>Name</span>
              <b>{name.trim()}</b>
            </div>
            <div className="kv">
              <span>Location</span>
              <b>{location.trim()}</b>
            </div>
            <div className="kv">
              <span>Size</span>
              <b>
                {size.trim()} {unit}
              </b>
            </div>
            <div className="kv">
              <span>Price</span>
              <b>₹{formatINR(price)}</b>
            </div>
            <div className="kv">
              <span>Negotiable</span>
              <b>{negotiable}</b>
            </div>
            <div className="kv">
              <span>Facing</span>
              <b>{facing}</b>
            </div>
            <div className="kv">
              <span>Images</span>
              <b>{images.length} selected</b>
            </div>
          </div>
          <div className="mf full">
            <button type="button" className="btn g" disabled={submitting} onClick={() => setModal(null)}>
              <Ms n="edit" />
              Edit
            </button>
            <button type="button" className="btn p" disabled={submitting} onClick={submit}>
              {submitting ? (
                <>
                  <Ms n="progress_activity" className="sl-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  Submit
                  <Ms n="send" />
                </>
              )}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

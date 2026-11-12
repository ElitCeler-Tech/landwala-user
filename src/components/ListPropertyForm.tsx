"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { propertySubmissionApi, PROPERTY_FACINGS } from "@/lib/api";
import { SUBMIT_LOGIN_NOTE, useRequireAuth } from "@/hooks/useRequireAuth";
import { useFormDraft } from "@/hooks/useFormDraft";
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
} from "@/components/v2/sell/shared";

/* "Post for Free": the four step listing flow (the app's listpropertyscreen). */

const UNIT_OPTIONS = ["Sq.Yards", "Sq.Ft", "Guntas", "Acres", "Cents"];
const LISTING_TYPES = [
  ["Sell (New)", "sell", "A new property for sale"],
  ["Resale (Old)", "replay", "A property you already own"],
] as const;
const STEPS = [
  ["Basic Info", "Type, size, price"],
  ["Location", "Plot location"],
  ["Photos and Docs", "Images and files"],
  ["Review", "Check and post"],
] as const;

type Step = 1 | 2 | 3 | 4;

/* The backend needs a category; this flow has no picker, so land measured in
   agricultural units is filed as Agriculture Land and the rest as Open Plots. */
function categoryFor(unit: string) {
  return ["Guntas", "Acres", "Cents"].includes(unit) ? "Agriculture Land" : "Open Plots";
}

export default function ListPropertyForm() {
  const router = useRouter();
  const { requireAuth } = useRequireAuth();
  const { toast, showToast } = useToast();

  const [step, setStep] = useState<Step>(1);
  const [listingType, setListingType] = useState("");
  const [name, setName] = useState("");
  const [size, setSize] = useState("");
  const [unit, setUnit] = useState("");
  const [price, setPrice] = useState("");
  const [negotiable, setNegotiable] = useState<"" | "Yes" | "No">("");
  const [facings, setFacings] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [plotLocation, setPlotLocation] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [layouts, setLayouts] = useState<File[]>([]);
  const [documents, setDocuments] = useState<File[]>([]);

  const [tried, setTried] = useState<Record<1 | 2 | 3, boolean>>({ 1: false, 2: false, 3: false });
  const [facingsOpen, setFacingsOpen] = useState(false);
  const [draftFacings, setDraftFacings] = useState<string[]>([]);
  const [modal, setModal] = useState<null | "processed" | "success">(null);
  const [submitting, setSubmitting] = useState(false);

  /* ---------- validation, in the app's order ---------- */
  const e1 = {
    name: !name.trim() ? "Please enter the property name" : "",
    listingType: !listingType ? "Please select a listing type" : "",
    size: !size.trim()
      ? "Please enter the plot size"
      : !(parseFloat(size) > 0)
        ? "Plot size must be more than zero"
        : !unit
          ? "Please select a unit"
          : "",
    facings: facings.length === 0 ? "Please select at least one facing direction" : "",
    price: !price ? "Please enter the price" : !(Number(price) > 0) ? "Price must be more than zero" : "",
  };
  const e2 = { plotLocation: !plotLocation.trim() ? "Please enter the plot location" : "" };
  const e3 = { images: images.length === 0 ? "Please upload at least one property image" : "" };
  const firstError = (e: Record<string, string>) => Object.values(e).find(Boolean) || "";
  const stepError = (s: 1 | 2 | 3) => firstError(s === 1 ? e1 : s === 2 ? e2 : e3);

  const show1 = (k: keyof typeof e1) => (tried[1] ? e1[k] : "");

  const st = (ok: boolean, s: 1 | 2 | 3): CheckState => (ok ? "ok" : tried[s] ? "bad" : "");
  const checklist = [
    {
      label: "Listing type, name, size and price",
      state: st(!e1.listingType && !e1.name && !e1.size && !e1.price, 1),
    },
    { label: "Facing selected", state: st(!e1.facings, 1) },
    { label: "Plot location", state: st(!e2.plotLocation, 2) },
    { label: "At least one property image", state: st(!e3.images, 3) },
    { label: "Layout image (optional)", state: (layouts.length > 0 ? "ok" : "") as CheckState },
  ];

  /* ---------- navigation ---------- */
  const go = (s: Step) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };

  /** Moves forward through each step in turn, stopping at the first one with missing fields. */
  const goTo = (target: Step) => {
    if (target <= step) return go(target);
    for (let s = step; s < target; s++) {
      const msg = stepError(s as 1 | 2 | 3);
      if (msg) {
        setTried((t) => ({ ...t, [s]: true }));
        showToast(msg, "red");
        if (s !== step) go(s as Step);
        return;
      }
    }
    go(target);
  };

  /* ---------- files ---------- */
  const addImages = (list: FileList | null, setter: typeof setImages) => {
    const { ok, failed } = acceptImages(list);
    if (failed) showToast(IMAGE_FAILED, "bad");
    if (ok.length) setter((prev) => [...prev, ...ok].slice(0, MAX_IMAGES));
  };
  const removeAt = (setter: typeof setImages, list: File[], i: number) => {
    releaseFile(list[i]);
    setter(list.filter((_, idx) => idx !== i));
  };

  /* ---------- keep typed values across the login detour (files cannot be kept) ---------- */
  type Draft = {
    listingType: string;
    name: string;
    size: string;
    unit: string;
    price: string;
    negotiable: "" | "Yes" | "No";
    facings: string[];
    description: string;
    plotLocation: string;
  };
  const saveDraft = useFormDraft<Draft>("list-property", (d) => {
    setListingType(d.listingType || "");
    setName(d.name || "");
    setSize(d.size || "");
    setUnit(d.unit || "");
    setPrice(d.price || "");
    setNegotiable(d.negotiable || "");
    setFacings(Array.isArray(d.facings) ? d.facings : []);
    setDescription(d.description || "");
    setPlotLocation(d.plotLocation || "");
  });

  /* ---------- submit ---------- */
  const reset = () => {
    images.forEach(releaseFile);
    layouts.forEach(releaseFile);
    setStep(1);
    setListingType("");
    setName("");
    setSize("");
    setUnit("");
    setPrice("");
    setNegotiable("");
    setFacings([]);
    setDescription("");
    setPlotLocation("");
    setImages([]);
    setLayouts([]);
    setDocuments([]);
    setTried({ 1: false, 2: false, 3: false });
  };

  const addPlot = async () => {
    for (const s of [1, 2, 3] as const) {
      const msg = stepError(s);
      if (msg) {
        setTried((t) => ({ ...t, [s]: true }));
        showToast(msg, "red");
        go(s);
        return;
      }
    }
    if (!requireAuth(SUBMIT_LOGIN_NOTE)) {
      saveDraft({ listingType, name, size, unit, price, negotiable, facings, description, plotLocation });
      return;
    }
    if (exceedsSizeLimit(size, unit)) {
      setModal("processed");
      return;
    }
    setSubmitting(true);
    try {
      await propertySubmissionApi.submit({
        title: name.trim(),
        category: categoryFor(unit),
        listingType,
        size: size.trim(),
        unit,
        facing: facings.join(","),
        price,
        priceNegotiable: negotiable === "Yes" ? "Yes" : "No",
        description: description.trim() || undefined,
        location: plotLocation.trim(),
        plotLocation: plotLocation.trim(),
        image: images,
        layoutImage: layouts,
        documents,
      });
      setModal("success");
    } catch (e) {
      console.error("Submission failed", e);
      showToast(submitErrorMessage(e), "red");
    } finally {
      setSubmitting(false);
    }
  };

  /* ---------- shared bits ---------- */
  const priceText = price ? formatINR(price) : "";
  const sizeText = size.trim() && unit ? `${size.trim()} ${unit}` : "";
  const tags = [sizeText, facings.join(", "), negotiable === "Yes" ? "Negotiable" : ""].filter(Boolean);
  const hasBasics = !!name.trim();

  const openFacings = () => {
    setDraftFacings(facings);
    setFacingsOpen(true);
  };

  return (
    <>
      <div className="ph-band">
        <div className="wrap">
          <div className="crumb">
            <Link href="/">Home</Link>
            <Ms n="chevron_right" />
            <Link href="/sell-property">Sell</Link>
            <Ms n="chevron_right" />
            <span>Post for Free</span>
          </div>
          <div className="sl-head">
            <div>
              <span className="pill orange">
                <Ms n="sell" f />
                Post for Free
              </span>
              <div className="h1" style={{ marginTop: 10 }}>
                Post your property for FREE!
              </div>
              <div className="muted">Reach thousands of buyers instantly</div>
            </div>
            <Link className="btn g" href="/my-listings">
              <Ms n="list_alt" />
              My Submissions
            </Link>
          </div>
        </div>
      </div>

      <main className="wrap sl-main">
        <div className="stack g20">
          <div className="stepper">
            {STEPS.map(([b, small], i) => {
              const n = (i + 1) as Step;
              const cls = n === step ? "on" : n < step ? "done" : "";
              return (
                <button
                  key={b}
                  type="button"
                  className={`st ${cls}`}
                  aria-current={n === step ? "step" : undefined}
                  onClick={() => goTo(n)}
                >
                  <span className="n">{n < step ? <Ms n="check" /> : n}</span>
                  <span>
                    <b>{b}</b>
                    <small>{small}</small>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="split">
            <div className="sl-col">
              {step === 1 && (
                <div className="card pad">
                  <div className="sec-t">
                    <span className="ibox s">
                      <Ms n="info" />
                    </span>
                    <div>
                      <div className="h4">Basic Info</div>
                      <div className="muted">Step 1 of 4</div>
                    </div>
                  </div>
                  <div className="stack g20">
                    <div>
                      <label className="fl">
                        Listing Type <i>*</i>
                      </label>
                      <div className="tcards" role="radiogroup">
                        {LISTING_TYPES.map(([t, icon, d]) => (
                          <div
                            key={t}
                            className={`tcard${listingType === t ? " on" : ""}`}
                            {...press(() => setListingType(t))}
                            role="radio"
                            aria-checked={listingType === t}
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
                      <FieldError msg={show1("listingType")} />
                    </div>

                    <div className="fgrid">
                      <div className="full">
                        <label className="fl" htmlFor="lp-name">
                          Name <i>*</i>
                        </label>
                        <div className={`field${show1("name") ? " err" : ""}`}>
                          <input
                            id="lp-name"
                            type="text"
                            placeholder="Enter property name"
                            value={name}
                            onChange={(e) => {
                              // Letters and spaces only, matching the app's name validation
                              if (/[^a-zA-Z\s]/.test(e.target.value)) return;
                              setName(e.target.value);
                            }}
                          />
                        </div>
                        <FieldError msg={show1("name")} />
                      </div>

                      <div>
                        <label className="fl" htmlFor="lp-size">
                          Plot Size <i>*</i>
                        </label>
                        <div className={`field${tried[1] && !size.trim() ? " err" : ""}`}>
                          <input
                            id="lp-size"
                            type="text"
                            inputMode="decimal"
                            placeholder="Enter size (in units)"
                            value={size}
                            onChange={(e) => {
                              if (e.target.value !== "" && !/^\d*\.?\d*$/.test(e.target.value)) return;
                              setSize(e.target.value);
                            }}
                          />
                        </div>
                        <div className={`unit${tried[1] && !unit ? " err" : ""}`}>
                          {UNIT_OPTIONS.map((u) => (
                            <span key={u} className={unit === u ? "on" : ""} {...press(() => setUnit(u))}>
                              {u}
                            </span>
                          ))}
                        </div>
                        <FieldError msg={show1("size")} />
                      </div>

                      <div>
                        <label className="fl" htmlFor="lp-price">
                          Price <i>*</i>
                        </label>
                        <div className={`field${show1("price") ? " err" : ""}`}>
                          <Ms n="currency_rupee" />
                          <input
                            id="lp-price"
                            type="text"
                            inputMode="numeric"
                            placeholder="Enter price (₹)"
                            value={priceText}
                            onChange={(e) => setPrice(e.target.value.replace(/\D/g, "").slice(0, 12))}
                          />
                        </div>
                        <FieldError msg={show1("price")} />
                      </div>

                      <div>
                        <label className="fl">
                          Price Negotiable? <i>*</i>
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
                      </div>

                      <div>
                        <label className="fl">
                          Facing <i>*</i>
                        </label>
                        {facings.length > 0 ? (
                          <div className="field sel pick" style={{ gap: 6 }} {...press(openFacings)}>
                            <Ms n="explore" />
                            <span className="pills">
                              {facings.map((f) => (
                                <span key={f} className="pill soft">
                                  {f}
                                </span>
                              ))}
                            </span>
                          </div>
                        ) : (
                          <div className={`field sel ph pick${show1("facings") ? " err" : ""}`} {...press(openFacings)}>
                            <Ms n="explore" />
                            Select Facings
                          </div>
                        )}
                        <FieldError msg={show1("facings")} />
                      </div>

                      <div className="full">
                        <label className="fl" htmlFor="lp-desc">
                          Description (Optional)
                        </label>
                        <div className="field area">
                          <textarea
                            id="lp-desc"
                            placeholder="Description (Optional)"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="card pad">
                  <div className="sec-t">
                    <span className="ibox s">
                      <Ms n="location_on" />
                    </span>
                    <div>
                      <div className="h4">Location</div>
                      <div className="muted">Step 2 of 4</div>
                    </div>
                  </div>
                  <div>
                    <label className="fl" htmlFor="lp-loc">
                      Plot Location <i>*</i>
                    </label>
                    <div className={`field${tried[2] && e2.plotLocation ? " err" : ""}`}>
                      <Ms n="location_on" />
                      <input
                        id="lp-loc"
                        type="text"
                        placeholder="Enter plot location / landmark"
                        value={plotLocation}
                        onChange={(e) => setPlotLocation(e.target.value)}
                      />
                    </div>
                  </div>
                  {tried[2] && e2.plotLocation ? (
                    <FieldError msg={e2.plotLocation} />
                  ) : (
                    <div className="fhelp" style={{ marginTop: 10 }}>
                      Add a landmark buyers can find, like a road, exit or village name.
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="card pad">
                  <div className="sec-t">
                    <span className="ibox s">
                      <Ms n="photo_library" />
                    </span>
                    <div>
                      <div className="h4">Photos and Documents</div>
                      <div className="muted">Step 3 of 4</div>
                    </div>
                  </div>
                  <div className="stack g20">
                    <div>
                      <label className="fl">
                        Image <i>*</i>
                      </label>
                      <FilePicker accept="image/*" onFiles={(l) => addImages(l, setImages)}>
                        {(open) => (
                          <Thumbs
                            files={images}
                            addLabel="Upload Property Images"
                            onAdd={open}
                            onRemove={(i) => removeAt(setImages, images, i)}
                            onBroken={(i) => {
                              removeAt(setImages, images, i);
                              showToast(IMAGE_FAILED, "bad");
                            }}
                          />
                        )}
                      </FilePicker>
                      <FieldError msg={tried[3] && e3.images} />
                    </div>
                    <div>
                      <label className="fl">Layout Image (Optional)</label>
                      <FilePicker accept="image/*" onFiles={(l) => addImages(l, setLayouts)}>
                        {(open) => <UploadBox icon="map" title="Upload Layout Image" sub="JPG or PNG" onOpen={open} />}
                      </FilePicker>
                      {layouts.map((f, i) => (
                        <FileRow key={`${f.name}-${i}`} file={f} onRemove={() => removeAt(setLayouts, layouts, i)} />
                      ))}
                    </div>
                    <div>
                      <label className="fl">Upload Documents (PDF, Images, Docs)</label>
                      <FilePicker
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        onFiles={(l) => setDocuments((prev) => [...prev, ...Array.from(l ?? [])])}
                      >
                        {(open) => (
                          <UploadBox icon="description" title="Upload PDF / Documents" sub="Optional" onOpen={open} />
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
              )}

              {step === 4 && (
                <div className="card pad">
                  <div className="sec-t">
                    <span className="ibox s">
                      <Ms n="fact_check" />
                    </span>
                    <div>
                      <div className="h4">Review Your Listing</div>
                      <div className="muted">Please confirm the details are correct before submitting.</div>
                    </div>
                  </div>
                  <div className="rv-sec">
                    <div className="rv-h">
                      <span className="lbl">Basic Info</span>
                      <a {...press(() => go(1))}>
                        <Ms n="edit" />
                        Edit
                      </a>
                    </div>
                    <Kv k="Listing Type" v={listingType} />
                    <Kv k="Name" v={name.trim()} />
                    <Kv k="Plot Size" v={sizeText} />
                    <Kv k="Price" v={priceText && `₹ ${priceText}`} />
                    <Kv k="Price Negotiable?" v={negotiable || "No"} />
                    <Kv k="Facing" v={facings.join(", ")} />
                  </div>
                  <div className="rv-sec">
                    <div className="rv-h">
                      <span className="lbl">Location</span>
                      <a {...press(() => go(2))}>
                        <Ms n="edit" />
                        Edit
                      </a>
                    </div>
                    <Kv k="Plot Location" v={plotLocation.trim()} />
                  </div>
                  <div className="rv-sec">
                    <div className="rv-h">
                      <span className="lbl">Photos and Documents</span>
                      <a {...press(() => go(3))}>
                        <Ms n="edit" />
                        Edit
                      </a>
                    </div>
                    <Kv k="Images" v={`${images.length} selected`} />
                    <Kv
                      k="Layout Image"
                      v={layouts.length ? layouts.map((f) => f.name).join(", ") : "Not added"}
                    />
                    <Kv
                      k="Documents"
                      v={documents.length ? documents.map((f) => f.name).join(", ") : "Not added"}
                    />
                    {images.length > 0 && (
                      <div className="rv-thumbs" style={{ flexWrap: "wrap" }}>
                        {images.map((f, i) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={`${f.name}-${i}`} src={fileUrl(f)} alt="" />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="acts">
                {step === 1 ? (
                  <span />
                ) : (
                  <button type="button" className="btn g" onClick={() => go((step - 1) as Step)}>
                    Back
                  </button>
                )}
                <div className="r">
                  {step < 4 ? (
                    <button type="button" className="btn p l" onClick={() => goTo((step + 1) as Step)}>
                      Continue
                      <Ms n="arrow_forward" />
                    </button>
                  ) : (
                    <button type="button" className="btn p l" disabled={submitting} onClick={addPlot}>
                      {submitting ? (
                        <>
                          <Ms n="progress_activity" className="sl-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          Add Plot
                          <Ms n="add_circle" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="sticky sl-col">
              <PreviewCard
                lbl="Live preview"
                img={images[0] ? fileUrl(images[0]) : undefined}
                emptyIcon={tried[1] && !hasBasics ? "image" : "add_photo_alternate"}
                pill={listingType || undefined}
                photos={images.length}
                title={name.trim()}
                titlePh="Your property name"
                loc={plotLocation.trim()}
                locPh="Plot location"
                locFaint
                tags={tags}
                price={priceText}
              />
              <Checklist title="Ready to post" items={checklist} />
            </div>
          </div>
        </div>
      </main>

      {toast}

      {facingsOpen && (
        <Modal onClose={() => setFacingsOpen(false)} label="Select Facings">
          <div className="mh">
            <span className="ibox">
              <Ms n="explore" />
            </span>
            <div>
              <div className="h3">Select Facings</div>
              <div className="muted small">Pick every side the plot faces. {draftFacings.length} selected</div>
            </div>
            <span className="x" aria-label="Close" {...press(() => setFacingsOpen(false))}>
              <Ms n="close" />
            </span>
          </div>
          <div className="mb">
            <div className="grid2" style={{ gap: 10 }}>
              {PROPERTY_FACINGS.map((f) => {
                const on = draftFacings.includes(f);
                return (
                  <div
                    key={f}
                    className={`opt${on ? " on" : ""}`}
                    {...press(() =>
                      setDraftFacings((d) => (on ? d.filter((x) => x !== f) : [...d, f])),
                    )}
                    role="checkbox"
                    aria-checked={on}
                  >
                    <span className={`check${on ? " on" : ""}`} />
                    {f}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mf full">
            <button type="button" className="btn g" onClick={() => setDraftFacings([])}>
              Clear
            </button>
            <button
              type="button"
              className="btn p"
              onClick={() => {
                setFacings(PROPERTY_FACINGS.filter((f) => draftFacings.includes(f)));
                setFacingsOpen(false);
              }}
            >
              Done
            </button>
          </div>
        </Modal>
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

      {modal === "success" && (
        <ResultModal
          icon="check_circle"
          tone="ok"
          title="Your Request has been sent"
          text="Your request has been sent successfully. We will reach out to you shortly."
          onClose={() => {
            setModal(null);
            reset();
          }}
          actions={
            <button
              type="button"
              className="btn p"
              onClick={() => {
                reset();
                router.push("/my-listings");
              }}
            >
              Close
            </button>
          }
        />
      )}
    </>
  );
}

function Kv({ k, v }: { k: string; v: string }) {
  return (
    <div className="kv">
      <span>{k}</span>
      <b>{v}</b>
    </div>
  );
}

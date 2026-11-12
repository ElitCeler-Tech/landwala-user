"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { layoutsApi, Layout, LayoutSlot, enquiriesApi } from "@/lib/api";
import { SUBMIT_LOGIN_NOTE, useRequireAuth } from "@/hooks/useRequireAuth";
import { Crumb, HelpCard, Ms, Overlay, Spinner, Toast } from "@/components/v2/services2/svcUi";
import type { ToastState } from "@/components/v2/services2/svcUi";
import { useLayoutWishlist } from "@/components/v2/services2/useLayoutWishlist";

/* Layout detail (plotview.dart): Layout view (the uploaded SVG plan, or a plan drawn from
   the slots when there is none) and Plots view (search + tiles). Plot Details sits in the
   side card on desktop and in a sheet on phones; sold plots open a sheet with the request
   disabled. Request Details posts an enquiry. */

const short = (n: string) => n.replace(/^plot\s*/i, "").trim() || n;
const norm = (n: string) => n.toString().toLowerCase().trim();
const statusText = (s: LayoutSlot["status"]) => (s === "available" ? "Available" : s === "sold" ? "Sold" : "Not Available");
const statusPill = (s: LayoutSlot["status"]) => (s === "available" ? "green" : s === "sold" ? "red" : "grey");
const areaText = (s: LayoutSlot) => (s.width && s.height ? `${s.width} X ${s.height} (${s.area})` : s.area);

function PlotKv({ slot }: { slot: LayoutSlot }) {
  return (
    <>
      <div className="kv">
        <span>Plot No</span>
        <b>{short(slot.plotNumber)}</b>
      </div>
      <div className="kv">
        <span>Area</span>
        <b>{areaText(slot)}</b>
      </div>
      <div className="kv">
        <span>Facing</span>
        <b>{slot.facing}</b>
      </div>
      <div className="kv">
        <span>Price</span>
        <b>{slot.priceFormatted}</b>
      </div>
      <div className="kv">
        <span>Status</span>
        <b>
          <span className={`pill ${statusPill(slot.status)}`}>{statusText(slot.status)}</span>
        </b>
      </div>
    </>
  );
}

function RequestBlock({ slot, loading, onRequest }: { slot: LayoutSlot; loading: boolean; onRequest: () => void }) {
  const open = slot.status === "available";
  return (
    <>
      <button type="button" className={`btn p block l${open ? "" : " is-off"}`} disabled={!open || loading} onClick={onRequest}>
        {loading ? (
          <>
            <Spinner />
            Sending...
          </>
        ) : (
          "Request Details"
        )}
      </button>
      <p className="small muted" style={{ textAlign: "center", marginTop: 8 }}>
        {open ? "Sends an enquiry for this plot. It shows up in My Requests." : slot.status === "sold" ? "This plot is sold." : "This plot is not available."}
      </p>
    </>
  );
}

export default function LayoutDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const layoutId = params.id as string;
  const { requireAuth } = useRequireAuth();
  const wish = useLayoutWishlist();

  const [layout, setLayout] = useState<Layout | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<LayoutSlot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enquiryLoading, setEnquiryLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [tab, setTab] = useState<"layout" | "plots">("layout");
  const [svgContent, setSvgContent] = useState<string | null>(null);
  const [svgLoading, setSvgLoading] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sheet, setSheet] = useState<LayoutSlot | null>(null);
  const [q, setQ] = useState("");
  const [toast, setToast] = useState<ToastState>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const svgHost = useRef<HTMLDivElement>(null);
  const svgHostFull = useRef<HTMLDivElement>(null);

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.25, 0.5));
  const handleZoomReset = () => setZoomLevel(1);

  useEffect(() => {
    const fetchLayout = async () => {
      if (!layoutId) return;
      try {
        setLoading(true);
        const data = await layoutsApi.getLayoutById(layoutId);
        setLayout(data);
      } catch (err) {
        console.error("Error fetching layout:", err);
        setError("Failed to load layout details");
      } finally {
        setLoading(false);
      }
    };
    fetchLayout();
  }, [layoutId]);

  /* Fetch the uploaded SVG through the proxy and tag the "plot N" groups so they can be
     hovered and tapped. */
  useEffect(() => {
    const fetchAndProcessSvg = async () => {
      if (!layout?.layoutImageUrl) return;
      try {
        setSvgLoading(true);
        const proxyUrl = `/api/proxy-svg?url=${encodeURIComponent(layout.layoutImageUrl)}`;
        const response = await fetch(proxyUrl);
        const svgText = await response.text();
        const parser = new DOMParser();
        const svgDoc = parser.parseFromString(svgText, "image/svg+xml");
        const svgElement = svgDoc.querySelector("svg");
        if (svgElement) {
          svgElement.querySelectorAll("g[id]").forEach((group) => {
            const id = group.getAttribute("id");
            const inkscapeLabel = group.getAttribute("inkscape:label");
            const idMatches = id && /^g\d+$/.test(id);
            const labelMatches = inkscapeLabel && /^plot\s*\d+$/i.test(inkscapeLabel);
            if (idMatches && labelMatches) {
              group.classList.add("svg-plot-group");
              group.setAttribute("data-plot-label", inkscapeLabel.toLowerCase().trim());
            }
          });
          svgElement.setAttribute("width", "100%");
          svgElement.setAttribute("height", "auto");
          svgElement.style.maxWidth = "100%";
          setSvgContent(new XMLSerializer().serializeToString(svgElement));
        }
      } catch (err) {
        console.error("Error fetching SVG:", err);
        setSvgContent(null);
      } finally {
        setSvgLoading(false);
      }
    };
    fetchAndProcessSvg();
  }, [layout?.layoutImageUrl]);

  /* keep the SVG highlight in step with the selected plot, whichever view picked it */
  useEffect(() => {
    [svgHost.current, svgHostFull.current].forEach((host) => {
      if (!host) return;
      host.querySelectorAll(".svg-plot-group.selected").forEach((el) => el.classList.remove("selected"));
      if (!selectedSlot) return;
      host.querySelectorAll(".svg-plot-group").forEach((el) => {
        const lb = el.getAttribute("data-plot-label") || "";
        if (lb === norm(selectedSlot.plotNumber) || short(lb) === norm(short(selectedSlot.plotNumber))) el.classList.add("selected");
      });
    });
  }, [selectedSlot, svgContent, isFullscreen, tab]);

  useEffect(() => {
    if (!isFullscreen) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [isFullscreen]);

  const isPhone = () => typeof window !== "undefined" && window.innerWidth <= 1080;

  const pickSlot = useCallback((slot: LayoutSlot) => {
    setSelectedSlot(slot);
    if (slot.status !== "available" || isPhone()) setSheet(slot);
  }, []);

  const handleSvgClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const plotGroup = (event.target as Element).closest(".svg-plot-group");
      if (!plotGroup || !layout) return;
      const plotLabel = plotGroup.getAttribute("data-plot-label") || "";
      const slot =
        layout.slots.find((s) => norm(s.plotNumber) === plotLabel) ||
        layout.slots.find((s) => norm(short(s.plotNumber)) === norm(short(plotLabel)));
      setIsFullscreen(false);
      if (slot) pickSlot(slot);
    },
    [layout, pickSlot],
  );

  const handleEnquiry = async (slot: LayoutSlot) => {
    if (enquiryLoading || !layout) return;
    if (!requireAuth(SUBMIT_LOGIN_NOTE)) return;
    try {
      setEnquiryLoading(true);
      await enquiriesApi.submit({
        type: "LAYOUT",
        layoutId: layout.id,
        slotId: slot.id,
        message: "I'd like to know more.",
      });
      setSheet(null);
      setShowSuccessModal(true);
    } catch (err) {
      console.error("Error submitting enquiry:", err);
      setToast({ msg: "Failed to submit request", icon: "error", bad: true });
    } finally {
      setEnquiryLoading(false);
    }
  };

  const sections = useMemo(() => {
    if (!layout) return [] as [string, LayoutSlot[]][];
    const bySec = layout.slotsBySection && Object.keys(layout.slotsBySection).length ? layout.slotsBySection : { "": layout.slots };
    return Object.entries(bySec);
  }, [layout]);

  const rowSection = useMemo(() => {
    if (!sections.length) return null;
    if (selectedSlot) {
      const hit = sections.find(([, slots]) => slots.some((s) => s.id === selectedSlot.id));
      if (hit) return hit;
    }
    return sections[0];
  }, [sections, selectedSlot]);

  const query = norm(short(q));
  const filtered = useMemo(
    () =>
      sections
        .map(([sec, slots]) => [sec, query ? slots.filter((s) => norm(short(s.plotNumber)).includes(query)) : slots] as [string, LayoutSlot[]])
        .filter(([, slots]) => slots.length > 0),
    [sections, query],
  );
  const foundCount = filtered.reduce((n, [, s]) => n + s.length, 0);

  if (loading) {
    return (
      <>
        <Header />
        <main className="wrap">
          <div className="card" style={{ marginTop: 28 }}>
            <div className="empty">
              <Spinner />
              <p className="muted small">Loading layout details...</p>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (error || !layout) {
    return (
      <>
        <Header />
        <main className="wrap">
          <div className="card" style={{ marginTop: 28 }}>
            <div className="empty">
              <span className="ibox">
                <Ms n="error" />
              </span>
              <div className="h4">{error || "Layout not found"}</div>
              <Link href="/layouts/explore" className="btn g s" style={{ marginTop: 8 }}>
                Back to Layouts
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const soldCount = layout.slots.filter((s) => s.status === "sold").length;
  const saved = wish.favIds.has(layout.id);

  const zoomCtl = (
    <div className="zoom">
      <button type="button" onClick={handleZoomIn} aria-label="Zoom in">
        <Ms n="add" />
      </button>
      <button type="button" onClick={handleZoomOut} aria-label="Zoom out">
        <Ms n="remove" />
      </button>
      <button type="button" onClick={handleZoomReset} aria-label="Reset zoom" className="pct">
        {Math.round(zoomLevel * 100)}%
      </button>
      <button type="button" onClick={() => setIsFullscreen((v) => !v)} aria-label={isFullscreen ? "Exit full screen" : "Full screen"}>
        <Ms n={isFullscreen ? "close_fullscreen" : "open_in_full"} />
      </button>
    </div>
  );

  const svgPlan = (full: boolean) => (
    <div className="plan">
      <div className="plan-svg">
        <div
          ref={full ? svgHostFull : svgHost}
          className="svg-in"
          onClick={handleSvgClick}
          style={{ transform: `scale(${zoomLevel})` }}
          dangerouslySetInnerHTML={{ __html: svgContent || "" }}
        />
      </div>
      <div className="foot">
        <span className="small muted" style={{ fontWeight: 700 }}>
          Tap a plot to see its details
        </span>
        {zoomCtl}
      </div>
    </div>
  );

  const drawnPlan = (
    <div className="plan">
      {sections.map(([sec, slots]) => (
        <div key={sec || "all"}>
          {sec && <div className="road">{sec}</div>}
          <div className="pr">
            {slots.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`pl${s.status !== "available" ? " sold" : ""}${selectedSlot?.id === s.id ? " sel" : ""}`}
                onClick={() => pickSlot(s)}
              >
                {short(s.plotNumber)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <Header />
      <div className="ph-band">
        <div className="wrap">
          <Crumb items={[{ label: "Home", href: "/" }, { label: "Layouts", href: "/layouts/explore" }, { label: layout.title }]} />
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap" }}>
            <div>
              <h1 className="h1">{layout.title}</h1>
              <div className="row" style={{ gap: 4, marginTop: 4, color: "var(--ink-2)" }}>
                <Ms n="location_on" />
                {layout.location}
              </div>
              <div className="row" style={{ gap: 8, marginTop: 14, flexWrap: "wrap" }}>
                <span className="pill grey">Total: {layout.totalSlots}</span>
                <span className="pill green">Available: {layout.availableSlots}</span>
                <span className="pill red">Sold: {soldCount}</span>
              </div>
            </div>
            <div className="row">
              <button type="button" className="btn g s" onClick={() => wish.toggle(layout.id)} disabled={wish.busy.has(layout.id)}>
                <Ms n="favorite" f={saved} style={saved ? { color: "var(--red)" } : undefined} />
                {saved ? "Saved" : "Save"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <main className="wrap">
        <div className="split" style={{ marginTop: 28 }}>
          <div className="stack g16">
            <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
              <div className="seg" role="tablist">
                <a href="#layout" role="tab" aria-selected={tab === "layout"} className={tab === "layout" ? "on" : ""} onClick={(e) => { e.preventDefault(); setTab("layout"); }}>
                  <Ms n="map" />
                  Layout
                </a>
                <a href="#plots" role="tab" aria-selected={tab === "plots"} className={tab === "plots" ? "on" : ""} onClick={(e) => { e.preventDefault(); setTab("plots"); }}>
                  <Ms n="grid_view" />
                  Plots
                </a>
              </div>
              {tab === "layout" && <span className="small muted">Tap a plot to see its details</span>}
            </div>

            {tab === "layout" ? (
              <>
                <div className="card pad">
                  {svgLoading ? (
                    <div className="plan">
                      <div className="empty" style={{ padding: 40 }}>
                        <Spinner />
                      </div>
                    </div>
                  ) : svgContent ? (
                    svgPlan(false)
                  ) : (
                    drawnPlan
                  )}
                  <div className="legend">
                    <span>
                      <i />
                      Available
                    </span>
                    <span>
                      <i className="s" />
                      Sold
                    </span>
                    <span>
                      <i className="c" />
                      Selected
                    </span>
                  </div>
                </div>
                {rowSection && rowSection[1].length > 0 && (
                  <div className="stack g12">
                    {rowSection[0] && <div className="h4">{rowSection[0]}</div>}
                    <div className="prows">
                      {rowSection[1].map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          className={`prow${s.status !== "available" ? " sold" : ""}${selectedSlot?.id === s.id ? " sel" : ""}`}
                          onClick={() => pickSlot(s)}
                        >
                          <span className="no">{short(s.plotNumber)}</span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600 }}>
                              {s.area} • {s.facing}
                            </div>
                            <div className="pp">{s.priceFormatted}</div>
                          </div>
                          <span className={`pill ${statusPill(s.status)}`}>{statusText(s.status)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="card pad">
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                  }}
                >
                  <div className="field" style={{ flex: 1 }}>
                    <Ms n="search" />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Enter plot number" aria-label="Enter plot number" />
                  </div>
                  <button type="submit" className="btn p" style={{ height: 50 }} aria-label="Search">
                    <Ms n="search" />
                  </button>
                </form>
                {foundCount === 0 ? (
                  <div className="empty">
                    <span className="ibox">
                      <Ms n="search_off" />
                    </span>
                    <div className="h4">{q.trim() ? `No plots matching "${q.trim()}"` : "No plots in this layout"}</div>
                    {q.trim() && (
                      <>
                        <p className="muted small">Check the plot number and try again.</p>
                        <button type="button" className="btn g s" style={{ marginTop: 8 }} onClick={() => setQ("")}>
                          Clear search
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="small muted" style={{ marginTop: 10, fontWeight: 700 }}>
                      {foundCount} plot(s) found
                    </div>
                    {filtered.map(([sec, slots]) => (
                      <div key={sec || "all"}>
                        <div className="h4" style={{ margin: "18px 0 10px" }}>
                          {sec || "Plots"}
                        </div>
                        <div className="tiles">
                          {slots.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              className={`tile${s.status !== "available" ? " sold" : ""}${selectedSlot?.id === s.id ? " sel" : ""}`}
                              onClick={() => pickSlot(s)}
                            >
                              <b>{short(s.plotNumber)}</b>
                              <span className={`pill ${s.status === "available" ? "green" : "grey"}`} style={{ marginTop: 6 }}>
                                {s.status === "available" ? "Open" : s.status === "sold" ? "Sold" : "N/A"}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <aside className="sticky stack g16">
            {selectedSlot ? (
              <div className="card pad">
                <div className="row" style={{ marginBottom: 6 }}>
                  <div className="h3">Plot Details</div>
                  <span className="pill soft" style={{ marginLeft: "auto" }}>
                    Plot {short(selectedSlot.plotNumber)}
                  </span>
                </div>
                <PlotKv slot={selectedSlot} />
                <div style={{ marginTop: 16 }}>
                  <RequestBlock slot={selectedSlot} loading={enquiryLoading} onRequest={() => handleEnquiry(selectedSlot)} />
                </div>
              </div>
            ) : (
              <div className="card">
                <div className="empty" style={{ padding: "40px 22px" }}>
                  <span className="ibox">
                    <Ms n="touch_app" />
                  </span>
                  <div className="h4">Tap a plot to see its details</div>
                  <p className="muted small">Available plots have a navy outline. Sold plots are grey.</p>
                </div>
              </div>
            )}
            <HelpCard title="Questions about this layout?" />
          </aside>
        </div>
      </main>
      <Footer />

      {/* full screen plan */}
      {isFullscreen && svgContent && (
        <div
          className="plan-full"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsFullscreen(false);
          }}
        >
          {svgPlan(true)}
        </div>
      )}

      {/* Plot Details sheet (phone) and Sold plot */}
      <Overlay open={!!sheet} onClose={() => setSheet(null)}>
        {sheet && (
          <div className="modal xs">
            <div className="mh">
              <span className="ibox">{sheet.status === "available" ? <Ms n="crop_square" f /> : <Ms n="block" />}</span>
              <div>
                <div className="h3">Plot Details</div>
                <div className="muted small">{layout.title}</div>
              </div>
              <button type="button" className="x" aria-label="Close" onClick={() => setSheet(null)}>
                <Ms n="close" />
              </button>
            </div>
            <div className="mb">
              <PlotKv slot={sheet} />
            </div>
            <div className="mf" style={{ flexDirection: "column", alignItems: "stretch" }}>
              <RequestBlock slot={sheet} loading={enquiryLoading} onRequest={() => handleEnquiry(sheet)} />
            </div>
          </div>
        )}
      </Overlay>

      {/* Request Submitted Successfully ! */}
      <Overlay open={showSuccessModal} onClose={() => setShowSuccessModal(false)}>
        <div className="modal center xs">
          <div className="mb">
            <div className="result-ic ok">
              <Ms n="task_alt" f />
            </div>
            <div className="h3">Request Submitted Successfully !</div>
          </div>
          <div className="mf full">
            <button
              type="button"
              className="btn p"
              onClick={() => {
                setShowSuccessModal(false);
                router.push("/profile");
              }}
            >
              OK
            </button>
          </div>
        </div>
      </Overlay>

      <Toast toast={toast || wish.toast} onDone={toast ? clearToast : wish.clearToast} />
    </>
  );
}

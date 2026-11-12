"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { propertySubmissionApi, PropertySubmissionListItem } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Modal, Ms, ResultModal, press, priceLabel, useToast } from "./shared";

type Filter = "all" | "pending" | "reviewed" | "approved" | "rejected";
const FILTERS: [Filter, string][] = [
  ["all", "All"],
  ["pending", "Pending"],
  ["reviewed", "Reviewed"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
];

function statusOf(status: string) {
  const s = (status || "").toLowerCase();
  switch (s) {
    case "pending":
      return { key: s, label: "Pending", pill: "amber", icon: "schedule" };
    case "reviewed":
      return { key: s, label: "Reviewed", pill: "soft", icon: "visibility" };
    case "approved":
      return { key: s, label: "Approved", pill: "green", icon: "check_circle" };
    case "rejected":
      return { key: s, label: "Rejected", pill: "red", icon: "cancel" };
    default:
      return { key: s, label: status || "Unknown", pill: "grey", icon: "info" };
  }
}

const sizeOf = (s: PropertySubmissionListItem) => `${s.size ?? ""} ${s.unit ?? ""}`.trim();

export default function MySubmissions() {
  const { isAuthenticated } = useAuthStore();
  const { toast, showToast } = useToast();
  const [items, setItems] = useState<PropertySubmissionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [viewing, setViewing] = useState<PropertySubmissionListItem | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setItems(await propertySubmissionApi.listMine({ limit: 50 }));
      setError(false);
    } catch (err) {
      console.error("Failed to load submissions", err);
      setError(true);
      showToast("Failed to load submissions", "bad");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    load();
  }, [isAuthenticated, load]);

  const handleDelete = async () => {
    if (!confirmId) return;
    try {
      setDeleting(true);
      await propertySubmissionApi.remove(confirmId);
      setItems((cur) => cur.filter((s) => s.id !== confirmId));
      setConfirmId(null);
      setViewing(null);
      showToast("Property deleted");
    } catch (err) {
      console.error("Failed to delete submission", err);
      setConfirmId(null);
      showToast("Failed to delete property", "bad");
    } finally {
      setDeleting(false);
    }
  };

  const count = (f: Filter) => (f === "all" ? items.length : items.filter((s) => statusOf(s.status).key === f).length);
  const shown = filter === "all" ? items : items.filter((s) => statusOf(s.status).key === filter);

  let body;
  if (!isAuthenticated) {
    body = (
      <div className="card">
        <div className="empty">
          <span className="ibox">
            <Ms n="lock" />
          </span>
          <div className="h3">My Submissions</div>
          <div className="muted">Sign in to see the properties you have submitted.</div>
          <div className="row" style={{ marginTop: 14, flexWrap: "wrap", justifyContent: "center" }}>
            <Link className="btn p" href="/login?redirect=/my-listings">
              Login
            </Link>
          </div>
        </div>
      </div>
    );
  } else if (loading) {
    body = (
      <div className="card sub-list" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div className="sub" key={i}>
            <div className="im" />
            <div className="nm">
              <div className="sk" style={{ width: "70%" }} />
              <div className="sk" style={{ width: "40%", marginTop: 8, height: 10 }} />
            </div>
            <div className="sz">
              <div className="sk" style={{ width: "60%" }} />
            </div>
            <div className="pr d">
              <div className="sk" style={{ width: "60%" }} />
            </div>
            <div className="stc">
              <div className="sk" style={{ width: 70, height: 25, borderRadius: 999 }} />
            </div>
            <div className="ac" />
          </div>
        ))}
      </div>
    );
  } else if (error) {
    body = (
      <div className="card">
        <div className="empty">
          <span className="ibox">
            <Ms n="cloud_off" />
          </span>
          <div className="h3">Failed to load submissions</div>
          <div className="muted">Please check your connection and try again</div>
          <button type="button" className="btn g" style={{ marginTop: 14 }} onClick={load}>
            <Ms n="refresh" />
            Try again
          </button>
        </div>
      </div>
    );
  } else if (items.length === 0) {
    body = (
      <div className="card">
        <div className="empty">
          <span className="ibox">
            <Ms n="inventory_2" />
          </span>
          <div className="h3">No submission available</div>
          <div className="muted">Start by submitting your first property</div>
          <div className="row" style={{ marginTop: 14, flexWrap: "wrap", justifyContent: "center" }}>
            <Link className="btn p" href="/list-property">
              <Ms n="add_circle" f />
              Post for Free
            </Link>
            <Link className="btn g" href="/sell-property">
              Sell Property
            </Link>
          </div>
        </div>
      </div>
    );
  } else {
    body = (
      <div className="stack g16">
        <div className="seg" role="tablist">
          {FILTERS.map(([f, label]) => (
            <span
              key={f}
              className={filter === f ? "on" : ""}
              aria-selected={filter === f}
              {...press(() => setFilter(f))}
              role="tab"
            >
              {label} <b>{count(f)}</b>
            </span>
          ))}
        </div>
        <div className="card sub-list">
          <div className="sub head">
            <span />
            <span>Property</span>
            <span className="sz">Type</span>
            <span className="pr d">Price</span>
            <span>Status</span>
            <span style={{ textAlign: "right" }}>Actions</span>
          </div>
          {shown.map((s) => {
            const st = statusOf(s.status);
            const price = priceLabel(s.price);
            const type = s.listingType || s.category || "";
            return (
              <div className="sub" key={s.id}>
                <div className="im">
                  {s.imageUrls?.[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.imageUrls[0]} alt="" />
                  )}
                </div>
                <div className="nm">
                  <b>{s.title}</b>
                  <small>{sizeOf(s)}</small>
                </div>
                <div className="sz muted">{type}</div>
                <div className="pr d">{price}</div>
                <div className="meta meta-d">
                  <b className="pr" style={{ color: "var(--navy)" }}>
                    {price}
                  </b>{" "}
                  {type && <span className="faint">· {type}</span>}
                </div>
                <div className="stc">
                  <span className={`pill ${st.pill}`}>{st.label}</span>
                </div>
                <div className="ac">
                  <span aria-label={`View ${s.title}`} {...press(() => setViewing(s))}>
                    <Ms n="visibility" />
                  </span>
                  <span className="del" aria-label={`Delete ${s.title}`} {...press(() => setConfirmId(s.id))}>
                    <Ms n="delete" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const v = viewing;
  const vs = v ? statusOf(v.status) : null;

  return (
    <>
      <div className="ph-band">
        <div className="wrap">
          <div className="crumb">
            <Link href="/">Home</Link>
            <Ms n="chevron_right" />
            <Link href="/sell-property">Sell</Link>
            <Ms n="chevron_right" />
            <span>My Submissions</span>
          </div>
          <div className="sl-head">
            <div>
              <div className="h1">My Submissions</div>
              <div className="muted">Submitted Properties</div>
            </div>
            <div className="row" style={{ flexWrap: "wrap" }}>
              <Link className="btn g" href="/sell-property">
                <Ms n="sell" />
                Sell Property
              </Link>
              <Link className="btn o" href="/list-property">
                <Ms n="add_circle" f />
                Post for Free
              </Link>
            </div>
          </div>
        </div>
      </div>
      <main className="wrap sl-main">{body}</main>

      {toast}

      {v && vs && !confirmId && (
        <Modal onClose={() => setViewing(null)} label={v.title}>
          <div className="mh">
            <div style={{ minWidth: 0 }}>
              <span className={`pill ${vs.pill}`}>
                <Ms n={vs.icon} />
                {vs.label}
              </span>
              <div className="h3" style={{ marginTop: 8 }}>
                {v.title}
              </div>
            </div>
            <span className="x" aria-label="Close" {...press(() => setViewing(null))}>
              <Ms n="close" />
            </span>
          </div>
          <div className="mb">
            {v.imageUrls?.length > 0 && (
              <div className="rv-thumbs" style={{ margin: "0 0 8px", flexWrap: "wrap" }}>
                {v.imageUrls.map((u) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={u} src={u} alt="" />
                ))}
              </div>
            )}
            {(
              [
                ["Category", v.category],
                ["Type", v.listingType],
                ["Size", sizeOf(v)],
                ["Price", priceLabel(v.price)],
                ["Negotiable", v.priceNegotiable],
                ["Facing", v.facing?.split(",").join(", ")],
                ["Location", v.plotLocation || v.location],
                ["Description", v.description],
              ] as [string, string | null | undefined][]
            )
              .filter(([, val]) => !!val)
              .map(([k, val]) => (
                <div className="kv" key={k}>
                  <span>{k}</span>
                  <b>{val}</b>
                </div>
              ))}
          </div>
          <div className="mf full">
            <button type="button" className="btn g" onClick={() => setConfirmId(v.id)}>
              <Ms n="delete" />
              Delete
            </button>
            <button type="button" className="btn p" onClick={() => setViewing(null)}>
              Close
            </button>
          </div>
        </Modal>
      )}

      {confirmId && (
        <ResultModal
          icon="delete"
          tone="fail"
          title="Delete Property"
          text="Are you sure you want to delete this property?"
          onClose={() => !deleting && setConfirmId(null)}
          actions={
            <>
              <button type="button" className="btn g" disabled={deleting} onClick={() => setConfirmId(null)}>
                Cancel
              </button>
              <button type="button" className="btn r" disabled={deleting} onClick={handleDelete}>
                {deleting && <Ms n="progress_activity" className="sl-spin" />}
                Delete
              </button>
            </>
          }
        />
      )}
    </>
  );
}

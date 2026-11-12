"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import ServiceShell, { HelpCard, Loading, Ms } from "@/components/v2/services/ServiceShell";
import {
  landProtectionApi,
  LandProtectionRequestDetail,
  LandProtectionComment,
  CustomerLandVisit,
} from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

const STATUS_PILL: Record<string, string> = {
  PENDING: "amber",
  QUOTED: "soft",
  ACCEPTED: "green",
  REJECTED: "red",
  COMPLETED: "green",
};

function formatStatus(status: string) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export default function LandProtectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  const [request, setRequest] = useState<LandProtectionRequestDetail | null>(
    null,
  );
  const [visits, setVisits] = useState<CustomerLandVisit[]>([]);
  const [comments, setComments] = useState<LandProtectionComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [commentText, setCommentText] = useState("");
  const [posting, setPosting] = useState(false);
  const [confirmingVisitId, setConfirmingVisitId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  const loadAll = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [req, visitList, commentList] = await Promise.all([
        landProtectionApi.getRequestById(id),
        landProtectionApi.getInspectionVisits(id).catch(() => []),
        landProtectionApi.getComments(id).catch(() => []),
      ]);
      setRequest(req);
      setVisits(visitList);
      setComments(commentList);
      setError(false);
    } catch (err) {
      console.error("Failed to load land protection request", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Confirm that the customer reviewed this visit's approved media. The app
  // exposes the same action on its My Requests visit list.
  const handleConfirmVisit = async (visitId: string) => {
    if (!id) return;
    try {
      setConfirmingVisitId(visitId);
      const { customerConfirmedAt } = await landProtectionApi.confirmVisit(
        id,
        visitId,
      );
      setVisits((prev) =>
        prev.map((visit) =>
          visit.id === visitId ? { ...visit, customerConfirmedAt } : visit,
        ),
      );
    } catch (err) {
      console.error("Failed to confirm visit", err);
    } finally {
      setConfirmingVisitId(null);
    }
  };

  const handlePostComment = async () => {
    const message = commentText.trim();
    if (!message || !id) return;
    try {
      setPosting(true);
      const created = await landProtectionApi.addComment(id, message);
      setComments((prev) => [...prev, created]);
      setCommentText("");
    } catch (err) {
      console.error("Failed to post comment", err);
    } finally {
      setPosting(false);
    }
  };

  const fmtDate = (v: string) =>
    new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <ServiceShell>
      <div className="ph-band">
        <div className="wrap">
          <div className="crumb">
            <Link href="/">Home</Link>
            <Ms n="chevron_right" />
            <Link href="/profile">My Requests</Link>
            <Ms n="chevron_right" />
            <span style={{ color: "var(--ink)" }}>Land Protection</span>
          </div>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap" }}>
            <div style={{ minWidth: 0 }}>
              <h1 className="h1">{request?.landLocation || "Land Protection"}</h1>
              {request && (
                <p className="muted row" style={{ marginTop: 4, gap: 4 }}>
                  <Ms n="location_on" />
                  {request.location} - {request.pincode}
                </p>
              )}
            </div>
            <div className="row">
              {request && (
                <span className={`pill ${STATUS_PILL[request.status] ?? "grey"}`}>
                  {formatStatus(request.status)}
                </span>
              )}
              <button type="button" className="btn g s" onClick={() => router.back()}>
                <Ms n="arrow_back" />
                Back
              </button>
            </div>
          </div>
        </div>
      </div>

      <main className="wrap" style={{ paddingTop: 28 }}>
        {loading ? (
          <Loading text="Loading your request..." />
        ) : error || !request ? (
          <div className="card">
            <div className="empty">
              <span className="ibox" style={{ background: "var(--red-soft)", color: "var(--red)" }}>
                <Ms n="error" />
              </span>
              <div className="h3">Failed to load this request. Please try again later.</div>
            </div>
          </div>
        ) : (
          <div className="split">
            <div className="stack g16">
              {visits.length > 0 && (
                <div className="sec-h" style={{ marginBottom: 0 }}>
                  <h2 className="h3">Photos and Visit History</h2>
                </div>
              )}
              {visits.map((visit) => (
                <div className="card visit" key={visit.id}>
                  <div className="vh">
                    <span className="ibox s">
                      <Ms n="event" />
                    </span>
                    <div className="h4">Visited on {fmtDate(visit.visitDate)}</div>
                    {visit.customerConfirmedAt && (
                      <span className="pill green" style={{ marginLeft: "auto" }}>
                        <Ms n="check_circle" f />
                        Reviewed
                      </span>
                    )}
                  </div>
                  {visit.photos.length > 0 && (
                    <div className="photos">
                      {visit.photos.map((photo, i) => (
                        <div className="photo" key={i}>
                          <div className="im">
                            <Image src={photo.imageUrl} alt={photo.category} fill unoptimized style={{ objectFit: "cover" }} />
                          </div>
                          <div className="cap">
                            <b>{photo.category}</b>
                            <span>{fmtDate(photo.capturedAt)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {visit.videoUrls?.length > 0 && (
                    <div className="vids">
                      {visit.videoUrls.map((url) => (
                        <video
                          key={url}
                          src={url}
                          controls
                          playsInline
                          style={{ width: 260, maxWidth: "100%", borderRadius: 14, background: "#000" }}
                        />
                      ))}
                    </div>
                  )}
                  {visit.remarks && (
                    <div className="remarks">
                      <div className="lbl" style={{ marginBottom: 4 }}>
                        Remarks
                      </div>
                      {visit.remarks}
                    </div>
                  )}
                  <div className="vf">
                    {visit.customerConfirmedAt ? (
                      <span className="muted small">Reviewed on {fmtDate(visit.customerConfirmedAt)}</span>
                    ) : (
                      <button
                        type="button"
                        className="btn p s"
                        onClick={() => handleConfirmVisit(visit.id)}
                        disabled={confirmingVisitId === visit.id}
                      >
                        {confirmingVisitId === visit.id ? "Confirming..." : "Confirm Reviewed"}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <div className="card pad">
                <h2 className="h3" style={{ marginBottom: 16 }}>
                  Comments
                </h2>
                {comments.length === 0 ? (
                  <p className="muted small" style={{ marginBottom: 16 }}>
                    No comments yet.
                  </p>
                ) : (
                  <div className="stack g12" style={{ marginBottom: 16 }}>
                    {comments.map((comment) => {
                      const mine = !comment.user?.name;
                      return (
                        <div className={`cm${mine ? " me" : ""}`} key={comment.id}>
                          <div style={{ maxWidth: "85%" }}>
                            <div className="bub" style={{ maxWidth: "100%", whiteSpace: "pre-line" }}>
                              {!mine && <b style={{ display: "block", fontSize: 12.5 }}>{comment.user?.name}</b>}
                              {comment.message}
                            </div>
                            <div className="when" style={{ textAlign: mine ? "right" : "left" }}>
                              {new Date(comment.createdAt).toLocaleString("en-IN")}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="row">
                  <div className="field" style={{ flex: 1 }}>
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !posting) handlePostComment();
                      }}
                      placeholder="Write a comment..."
                      maxLength={2000}
                      aria-label="Write a comment"
                    />
                  </div>
                  <button
                    type="button"
                    className="btn p"
                    aria-label="Send comment"
                    onClick={handlePostComment}
                    disabled={posting || !commentText.trim()}
                  >
                    <Ms n={posting ? "progress_activity" : "send"} className={posting ? "v2-spin" : undefined} />
                  </button>
                </div>
              </div>
            </div>

            <aside className="sticky stack g16">
              <div className="card pad">
                <div className="lbl" style={{ marginBottom: 4 }}>
                  Request details
                </div>
                <div className="kv">
                  <span>Land Area</span>
                  <b>{request.landArea}</b>
                </div>
                {request.planTitle && (
                  <div className="kv">
                    <span>Plan</span>
                    <b>
                      {request.planTitle}
                      {request.planAmount != null && ` (₹${request.planAmount.toLocaleString("en-IN")})`}
                    </b>
                  </div>
                )}
                {request.visitFrequency && (
                  <div className="kv">
                    <span>Visit Frequency</span>
                    <b>{formatStatus(request.visitFrequency)}</b>
                  </div>
                )}
                {request.quotedAmount != null && (
                  <div className="kv">
                    <span>Quoted Amount</span>
                    <b>₹{request.quotedAmount.toLocaleString("en-IN")}</b>
                  </div>
                )}
                <div className="kv">
                  <span>Submitted On</span>
                  <b>{fmtDate(request.createdAt)}</b>
                </div>
              </div>
              {request.adminNotes && (
                <div className="note grey">
                  <Ms n="info" />
                  <span>
                    <b>Note from admin: </b>
                    {request.adminNotes}
                  </span>
                </div>
              )}
              <HelpCard title="Need help with Land Protection?" className="card pad help" />
            </aside>
          </div>
        )}
      </main>
    </ServiceShell>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ServiceShell, { HelpCard, Loading, Ms } from "@/components/v2/services/ServiceShell";
import { useAuthStore } from "@/store/authStore";
import {
  contentApi,
  landProtectionApi,
  FaqItem,
  LandProtectionVideo,
} from "@/lib/api";

/**
 * Land Protection walkthrough, mirroring the app's videos screen: an
 * admin-managed video carousel with skip/next, a Continue that hands off to
 * the quote form, and the land-protection FAQ list underneath.
 */
export default function LandProtectionVideosPage() {
  const router = useRouter();
  const [videos, setVideos] = useState<LandProtectionVideo[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // GET /land-protection/videos needs a signed-in user, as in the app.
  useEffect(() => {
    if (mounted && !isAuthenticated) {
      router.push("/login?redirect=%2Fland-protection%2Fvideos");
    }
  }, [mounted, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const load = async () => {
      try {
        const items = await landProtectionApi.getVideos();
        setVideos([...items].sort((a, b) => a.displayOrder - b.displayOrder));
      } catch (err) {
        console.error("Failed to load land protection videos", err);
        setVideos([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAuthenticated]);

  useEffect(() => {
    const load = async () => {
      try {
        setFaqs(await contentApi.getFaqs("land-protection"));
      } catch {
        setFaqs([]);
      }
    };
    load();
  }, []);

  // Restart playback when the carousel moves, matching the app's behaviour of
  // pausing the outgoing video and playing the incoming one.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    el.play().catch(() => {
      // Autoplay can be blocked; the viewer can press play.
    });
  }, [current]);

  const isLast = current >= videos.length - 1;
  const goToForm = () => router.push("/land-protection-quote");
  const next = () => {
    if (isLast) goToForm();
    else setCurrent((c) => c + 1);
  };

  const sortedFaqs = [...faqs].sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <ServiceShell>
      <div className="ph-band">
        <div className="wrap">
          <div className="crumb">
            <Link href="/">Home</Link>
            <Ms n="chevron_right" />
            <Link href="/land-protection">Land Protection</Link>
            <Ms n="chevron_right" />
            Videos
          </div>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap" }}>
            <div>
              <h1 className="h1">See how Land Protection works</h1>
              <p className="muted" style={{ marginTop: 4 }}>
                Short videos from our team, then the FAQs, before you register.
              </p>
            </div>
            <button type="button" className="btn g" onClick={goToForm}>
              Skip
              <Ms n="skip_next" />
            </button>
          </div>
        </div>
      </div>

      <main className="wrap" style={{ paddingTop: 28 }}>
        {loading ? (
          <Loading text="Loading videos..." />
        ) : videos.length === 0 ? (
          <div className="card">
            <div className="empty">
              <span className="ibox">
                <Ms n="play_circle" />
              </span>
              <div className="h3">No walkthrough videos are available right now.</div>
              <button type="button" className="btn p l" style={{ marginTop: 12 }} onClick={goToForm}>
                Continue to quote
                <Ms n="arrow_forward" />
              </button>
            </div>
          </div>
        ) : (
          <div className="player">
            <div className="vbox">
              <video
                ref={videoRef}
                key={videos[current].id}
                src={videos[current].videoUrl}
                controls
                playsInline
                autoPlay
                muted
                onEnded={next}
                style={{ width: "100%", height: "100%", objectFit: "contain", background: "#0F1B2D" }}
              />
            </div>
            <div className="stack g16">
              <div>
                <div className="lbl">
                  Video {current + 1} of {videos.length}
                </div>
                <div className="h2" style={{ marginTop: 4 }}>
                  {videos[current].title}
                </div>
              </div>
              {videos.length > 1 && (
                <div className="vlist" role="tablist" aria-label="Videos">
                  {videos.map((video, index) => (
                    <button
                      key={video.id}
                      type="button"
                      role="tab"
                      aria-selected={index === current}
                      className={`vitem${index === current ? " on" : ""}`}
                      style={{ textAlign: "left", width: "100%" }}
                      onClick={() => setCurrent(index)}
                    >
                      <span className="th">
                        <Ms n={index === current ? "pause" : "play_arrow"} f />
                      </span>
                      <span style={{ minWidth: 0 }}>
                        <b style={{ display: "block" }}>{video.title}</b>
                        <span className="muted small">Video {index + 1}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <div className="row" style={{ flexWrap: "wrap" }}>
                <button type="button" className="btn p l" onClick={next}>
                  {isLast ? "Continue to quote" : "Next"}
                  <Ms n="arrow_forward" />
                </button>
                {!isLast && (
                  <button type="button" className="btn g l" onClick={goToForm}>
                    Skip to quote
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <section className="sec">
          <div className="split">
            {sortedFaqs.length > 0 ? (
              <div className="card pad">
                <div className="sec-h" style={{ marginBottom: 6 }}>
                  <h2 className="h3">FAQs - Land Protection</h2>
                  <Link className="more" href="/faqs">
                    All FAQs
                    <Ms n="chevron_right" />
                  </Link>
                </div>
                {sortedFaqs.map((faq) => (
                  <div className="faq" key={faq.id}>
                    <button
                      type="button"
                      className="q"
                      style={{ width: "100%", textAlign: "left" }}
                      aria-expanded={openFaqId === faq.id}
                      onClick={() => setOpenFaqId(openFaqId === faq.id ? null : faq.id)}
                    >
                      {faq.question}
                      <Ms n={openFaqId === faq.id ? "remove" : "add"} />
                    </button>
                    {openFaqId === faq.id && (
                      <div className="a" style={{ whiteSpace: "pre-line" }}>
                        {faq.answer}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div />
            )}
            <HelpCard title="Need help with Land Protection?" className="card pad help" />
          </div>
        </section>
      </main>
    </ServiceShell>
  );
}

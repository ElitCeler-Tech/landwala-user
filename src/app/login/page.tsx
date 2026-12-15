"use client";

import { AxiosError } from "axios";
import Link from "next/link";
import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { nextFromParams } from "@/lib/safeRedirect";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { WhatsAppIcon } from "@/components/v2/BrandIcons";
import { PLAY_STORE_URL, WHATSAPP_URL } from "@/components/home/links";

/*
 * Sign in (login redesign v3, approved 15 Dec 2026).
 * One box takes a mobile number or an email; the backend sends a 4 digit OTP.
 * Icons are inline SVG so the page never waits for the icon font.
 */

const RESEND_SECONDS = 30;

const PATHS: Record<string, React.ReactNode> = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" strokeWidth="2.2" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" strokeWidth="2.2" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c1.4-3.6 4.2-5.5 7.5-5.5s6.1 1.9 7.5 5.5" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.6v.1" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V13M12 16.4v.1" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </>
  ),
  edit: <path d="M4 20h4L19 9l-4-4L4 16z" />,
  grid: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  ),
  doc: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 14l2 2 4-4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z" />
      <path d="m8.8 12 2.2 2.2 4.4-4.4" />
    </>
  ),
  newuser: (
    <>
      <circle cx="10" cy="8" r="4" />
      <path d="M3 20.5c1.2-3.4 3.8-5.5 7-5.5 1.5 0 2.8.4 3.9 1.1M18 14v6M15 17h6" />
    </>
  ),
};

function Ic({ n }: { n: keyof typeof PATHS }) {
  return (
    <span className="ic" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {PATHS[n]}
      </svg>
    </span>
  );
}

const SERVICES = [
  { icon: "grid", title: "Plots and layouts", text: "Browse, shortlist and enquire in one place" },
  { icon: "doc", title: "Legal verification", text: "Documents checked before you buy" },
  { icon: "shield", title: "Land protection", text: "Geo tagged updates every 15 days" },
] as const;

const PERKS = [
  { icon: "grid", text: "Save and enquire on plots" },
  { icon: "doc", text: "Track legal checks" },
  { icon: "shield", text: "See protection visits" },
] as const;

type Problem =
  | { where: "id" | "otp"; text: string }
  | { where: "server"; title: string; text: string };

/** Reads the box: an email if it has an @, otherwise a 10 digit Indian mobile. */
function readId(raw: string): { kind: "email" | "phone"; value: string; ok: boolean } {
  const v = raw.trim();
  if (v.includes("@")) {
    return { kind: "email", value: v, ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) };
  }
  let d = v.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return { kind: "phone", value: d, ok: /^[6-9]\d{9}$/.test(d) };
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = nextFromParams(searchParams);
  const { login, isAuthenticated, setLoading, isLoading, user } = useAuthStore();

  const [idText, setIdText] = useState("");
  const [sentTo, setSentTo] = useState<{ kind: "email" | "phone"; value: string } | null>(null);
  const [otp, setOtp] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [noAccount, setNoAccount] = useState<"email" | "phone" | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [busy, setBusy] = useState<"send" | "verify" | null>(null);
  const idRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAuthenticated && !user?.isNewUser) router.push(redirectPath);
  }, [isAuthenticated, user, router, redirectPath]);

  // Desktop opens with the cursor in the box; phones wait for a tap so the
  // keyboard does not cover the page on arrival.
  useEffect(() => {
    if (window.matchMedia("(min-width: 821px)").matches) idRef.current?.focus();
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const apiMessage = (err: unknown, fallback: string) =>
    (err as AxiosError<{ message: string | string[] }>).response?.data?.message?.toString() ||
    fallback;

  const sendOtp = async (to: { kind: "email" | "phone"; value: string }) => {
    try {
      setLoading(true);
      setBusy("send");
      setProblem(null);
      setNoAccount(null);
      const res =
        to.kind === "email"
          ? await authApi.requestEmailOtp(to.value)
          : await authApi.requestPhoneOtp(to.value);
      if (!res.accountExists) {
        setNoAccount(to.kind);
        return;
      }
      setSentTo(to);
      setOtp("");
      setResendIn(RESEND_SECONDS);
    } catch (err: unknown) {
      setProblem({
        where: "server",
        title: "Could not send the OTP",
        text: apiMessage(err, "Please check your connection and try again."),
      });
    } finally {
      setLoading(false);
      setBusy(null);
    }
  };

  const onGetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = readId(idText);
    if (!idText.trim() || !id.ok) {
      setProblem({
        where: "id",
        text:
          id.kind === "email"
            ? "Please enter a valid email address."
            : "Please enter a valid 10 digit mobile number.",
      });
      return;
    }
    await sendOtp(id);
  };

  const verify = async (code: string) => {
    if (!sentTo) return;
    if (code.length !== 4) {
      setProblem({ where: "otp", text: "Please enter the 4 digit OTP." });
      return;
    }
    try {
      setLoading(true);
      setBusy("verify");
      setProblem(null);
      const res =
        sentTo.kind === "email"
          ? await authApi.verifyEmailOtp(sentTo.value, code)
          : await authApi.verifyPhoneOtp(sentTo.value, code);
      login(res.user, {
        accessToken: res.tokens.accessToken,
        refreshToken: res.tokens.refreshToken,
        expiresIn: res.tokens.expiresIn,
      });
      router.push(
        res.user.isNewUser
          ? `/signup?complete=true&redirect=${encodeURIComponent(redirectPath)}`
          : redirectPath,
      );
    } catch (err: unknown) {
      setProblem({ where: "otp", text: apiMessage(err, "That OTP is not right. Please check and try again.") });
    } finally {
      setLoading(false);
      setBusy(null);
    }
  };

  const backToId = () => {
    setSentTo(null);
    setOtp("");
    setProblem(null);
    setResendIn(0);
  };

  const signupHref = `/signup?redirect=${encodeURIComponent(redirectPath)}`;
  const shownTo =
    sentTo?.kind === "phone"
      ? `+91 ${sentTo.value.slice(0, 5)} ${sentTo.value.slice(5)}`
      : sentTo?.value ?? "";
  const idErr = problem?.where === "id" ? problem.text : "";
  const otpErr = problem?.where === "otp" ? problem.text : "";
  const serverErr = problem?.where === "server" ? problem : null;

  const spinner = (label: string) => (
    <>
      <span className="lg-spin" aria-hidden="true" />
      {label}
    </>
  );

  const enterStep = (
    <>
      <h2 className="t">Sign in to LandWalaa</h2>
      <p className="s">Use your mobile number or email. We send a 4 digit OTP, no password needed.</p>
      <form className="lg-form" onSubmit={onGetOtp} noValidate>
        <label className="lg-lbl" htmlFor="lg-id">
          Mobile number or email
        </label>
        <div className={`lg-fld${idErr ? " bad" : ""}${busy === "send" ? " off" : ""}`}>
          <span className="pre">
            <Ic n="user" />
          </span>
          <input
            id="lg-id"
            ref={idRef}
            type="text"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="98765 43210 or you@email.com"
            value={idText}
            disabled={isLoading}
            aria-invalid={!!idErr}
            aria-describedby="lg-id-hint"
            onChange={(e) => {
              setIdText(e.target.value);
              setNoAccount(null);
              if (problem) setProblem(null);
            }}
          />
        </div>
        <p id="lg-id-hint" className={`lg-hint${idErr ? " bad" : ""}`} role={idErr ? "alert" : undefined}>
          <Ic n={idErr ? "alert" : "info"} />
          <span className="msg">{idErr || "We will send a 4 digit OTP by SMS or email."}</span>
        </p>

        {noAccount && (
          <div className="lg-alert new" role="status">
            <Ic n="newuser" />
            <div>
              <b>New to LandWalaa?</b>
              There is no account with this {noAccount === "email" ? "email" : "number"} yet.{" "}
              <Link href={signupHref}>Create your account</Link> in under a minute, or try another{" "}
              {noAccount === "email" ? "email" : "number"}.
            </div>
          </div>
        )}
        {serverErr && (
          <div className="lg-alert bad" role="alert">
            <Ic n="alert" />
            <div>
              <b>{serverErr.title}</b>
              {serverErr.text}
            </div>
          </div>
        )}

        <button type="submit" className="lg-btn" disabled={isLoading}>
          {busy === "send" ? (
            spinner("Sending OTP")
          ) : (
            <>
              {serverErr ? "Try again" : "Get OTP"}
              <Ic n="arrow" />
            </>
          )}
        </button>
      </form>
      <p className="lg-trust">
        <Ic n="lock" />
        <span>No passwords. Your number is only used to sign you in and to reach you about your enquiries.</span>
      </p>
      <p className="lg-alt">
        New to LandWalaa? <Link href={signupHref}>Create an account</Link>
      </p>
    </>
  );

  const otpStep = (
    <>
      <button type="button" className="lg-back" onClick={backToId}>
        <Ic n="back" />
        Back
      </button>
      <h2 className="t">Enter the OTP</h2>
      <p className="s">
        Sent to <b>{shownTo}</b>
        <button type="button" className="lg-chg" onClick={backToId}>
          <Ic n="edit" />
          Change
        </button>
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          verify(otp);
        }}
        noValidate
      >
        <div className={`lg-otp${otpErr ? " bad" : ""}`}>
          <input
            id="lg-otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={4}
            value={otp}
            disabled={isLoading}
            aria-label="4 digit OTP"
            aria-invalid={!!otpErr}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").slice(0, 4);
              setOtp(v);
              if (problem) setProblem(null);
              if (v.length === 4) verify(v);
            }}
          />
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              aria-hidden="true"
              className={otp[i] ? "on" : i === otp.length || (otp.length === 4 && i === 3) ? "cur" : ""}
            >
              {otp[i] ?? ""}
            </span>
          ))}
        </div>
        {otpErr && (
          <p className="lg-hint bad" role="alert">
            <Ic n="alert" />
            <span className="msg">{otpErr}</span>
          </p>
        )}
        <button type="submit" className="lg-btn" disabled={isLoading}>
          {busy === "verify" ? (
            spinner("Verifying")
          ) : busy === "send" ? (
            spinner("Sending OTP")
          ) : (
            <>
              Verify and continue
              <Ic n="arrow" />
            </>
          )}
        </button>
      </form>
      <p className="lg-rs">
        Did not get it?{" "}
        {resendIn > 0 ? (
          <>
            Resend in <b>0:{String(resendIn).padStart(2, "0")}</b>
          </>
        ) : (
          <button type="button" disabled={isLoading} onClick={() => sentTo && sendOtp(sentTo)}>
            Resend OTP
          </button>
        )}
      </p>
    </>
  );

  return (
    <main className="lg">
      <div className="lg-band">
        <div className="in">
          <Link href="/" className="lg-chip" aria-label="LandWalaa home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/v2/logo.png" alt="LandWalaa" />
          </Link>
          <a className="wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label="Need help? Chat on WhatsApp">
            <WhatsAppIcon size={18} />
          </a>
        </div>
        <h2>Welcome to LandWalaa</h2>
        <p>Plots, legal checks and land protection across Telangana</p>
      </div>

      <section className="lg-vis">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/v2/login-aerial.jpg" alt="" />
        <div className="in">
          <Link href="/" className="lg-chip" aria-label="LandWalaa home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/v2/logo.png" alt="LandWalaa" />
          </Link>
          <h1>
            Land you can trust, from <em>search</em> to registration.
          </h1>
          <p className="lead">
            Find open plots and layouts, get the papers verified, and keep an eye on your land from wherever you live.
          </p>
          <div className="lg-svc">
            {SERVICES.map((s) => (
              <div key={s.title}>
                <Ic n={s.icon} />
                <b>{s.title}</b>
                <small>{s.text}</small>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lg-main">
        <div className="top">
          <a className="lg-help" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={18} />
            Need help? Chat on WhatsApp
          </a>
        </div>
        <div className="mid">
          <div className="lg-box">
            <p className="lg-ontop">Your LandWalaa account</p>
            <div className="lg-card lg-fm">{sentTo ? otpStep : enterStep}</div>
            <div className="lg-perks">
              {PERKS.map((p) => (
                <div key={p.text}>
                  <Ic n={p.icon} />
                  {p.text}
                </div>
              ))}
            </div>
            <a className="lg-app" href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">
              <div>
                <b>LandWalaa on your phone</b>
                <span className="s">Use the same account on the Android app</span>
              </div>
              <span className="gp">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#34A853" d="M3.6 2.3 13.4 12l-9.8 9.7c-.4-.2-.6-.6-.6-1.1V3.4c0-.5.2-.9.6-1.1z" />
                  <path fill="#FBBC04" d="m16.9 8.5-3.5 3.5 3.5 3.5 3.9-2.2c1-.6 1-1.9 0-2.5z" />
                  <path fill="#4285F4" d="M3.6 2.3c.3-.2.8-.2 1.2 0l12.1 6.2-3.5 3.5z" />
                  <path fill="#EA4335" d="m13.4 12 3.5 3.5-12.1 6.2c-.4.2-.9.2-1.2 0z" />
                </svg>
                Google Play
              </span>
            </a>
          </div>
        </div>
        <div className="lg-pperks">
          {PERKS.map((p) => (
            <div key={p.text}>
              <Ic n={p.icon} />
              {p.text}
            </div>
          ))}
        </div>
        <div className="lg-foot">
          <span>© LandWalaa</span>
          <Link href="/terms-of-service">Terms of use</Link>
          <Link href="/privacy-policy">Privacy policy</Link>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

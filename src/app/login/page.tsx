"use client";

import { AxiosError } from "axios";
import Link from "next/link";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { nextFromParams } from "@/lib/safeRedirect";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { WhatsAppIcon } from "@/components/v2/BrandIcons";
import { WHATSAPP_URL } from "@/components/home/links";

type Method = "mobile" | "email";

/**
 * What went wrong, if anything. Field level mistakes show under the field in
 * red; problems from the server show as a message above the fields.
 */
type Problem =
  | { where: "phone" | "otp" | "email" | "password"; text: string }
  | { where: "server"; title: string; text: string; retry?: boolean };

const RESEND_SECONDS = 30;

const Ms = ({ n }: { n: string }) => (
  <span className="ms" aria-hidden="true">
    {n}
  </span>
);

const GoogleLogo = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
);

const FEATURES = [
  {
    icon: "grid_view",
    title: "Open plots and approved layouts",
    text: "Browse, shortlist and enquire in one place",
  },
  {
    icon: "task",
    title: "Legal verification",
    text: "Have the documents checked before you buy",
  },
  {
    icon: "verified_user",
    title: "Land protection",
    text: "Geo tagged photo and video updates every 15 days",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = nextFromParams(searchParams);
  const { login, isAuthenticated, setLoading, isLoading, user } =
    useAuthStore();

  // Mobile first, as in the app's login screen.
  const [method, setMethod] = useState<Method>("mobile");
  const [problem, setProblem] = useState<Problem | null>(null);

  // Email + password
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Mobile number + OTP
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [noAccount, setNoAccount] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  // Which request is running, for the button label.
  const [busy, setBusy] = useState<"send" | "verify" | "email" | "google" | null>(null);

  // Redirect if already authenticated (and user is not new)
  useEffect(() => {
    if (isAuthenticated && !user?.isNewUser) {
      router.push(redirectPath);
    }
  }, [isAuthenticated, user, router, redirectPath]);

  // Desktop opens with the cursor in the number field; phones wait for a tap
  // so the keyboard does not cover the page on arrival.
  useEffect(() => {
    if (window.matchMedia("(min-width: 861px)").matches) {
      document.getElementById("phone")?.focus();
    }
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const switchMethod = (m: Method) => {
    setMethod(m);
    setProblem(null);
    setNoAccount(false);
  };

  type Session = Awaited<ReturnType<typeof authApi.login>>;

  const finishLogin = (response: Session) => {
    login(response.user, {
      accessToken: response.tokens.accessToken,
      refreshToken: response.tokens.refreshToken,
      expiresIn: response.tokens.expiresIn,
    });
    if (response.user.isNewUser) {
      router.push(
        `/signup?complete=true&redirect=${encodeURIComponent(redirectPath)}`,
      );
    } else {
      router.push(redirectPath);
    }
  };

  const apiMessage = (err: unknown, fallback: string) =>
    (err as AxiosError<{ message: string | string[] }>).response?.data
      ?.message?.toString() || fallback;

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setBusy("google");
      setProblem(null);
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      finishLogin(await authApi.googleAuth(idToken));
    } catch (err: unknown) {
      console.error("Google login error:", err);
      setProblem({
        where: "server",
        title: "Could not sign in with Google",
        text: apiMessage(err, "Please try again."),
      });
    } finally {
      setLoading(false);
      setBusy(null);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setProblem({
        where: email ? "password" : "email",
        text: "Please enter both email and password",
      });
      return;
    }
    try {
      setLoading(true);
      setBusy("email");
      setProblem(null);
      finishLogin(await authApi.login({ email, password }));
    } catch (err: unknown) {
      console.error("Login error:", err);
      setProblem({
        where: "server",
        title: "Could not sign you in",
        text: apiMessage(err, "Failed to login. Please try again."),
      });
    } finally {
      setLoading(false);
      setBusy(null);
    }
  };

  const sendOtp = async () => {
    if (phone.length !== 10) {
      setProblem({ where: "phone", text: "Enter a valid 10 digit mobile number" });
      return;
    }
    try {
      setLoading(true);
      setBusy("send");
      setProblem(null);
      setNoAccount(false);
      const res = await authApi.requestPhoneOtp(phone);
      if (!res.accountExists) {
        setNoAccount(true);
        return;
      }
      setOtpSent(true);
      setOtp("");
      setResendIn(RESEND_SECONDS);
    } catch (err: unknown) {
      setProblem({
        where: "server",
        title: "Could not send the OTP",
        text: apiMessage(err, "Please check your connection and try again."),
        retry: true,
      });
    } finally {
      setLoading(false);
      setBusy(null);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSent) {
      await sendOtp();
      return;
    }
    if (otp.length !== 4) {
      setProblem({ where: "otp", text: "Enter the 4 digit OTP" });
      return;
    }
    try {
      setLoading(true);
      setBusy("verify");
      setProblem(null);
      finishLogin(await authApi.verifyPhoneOtp(phone, otp));
    } catch (err: unknown) {
      setProblem({
        where: "server",
        title: "Could not verify the OTP",
        text: apiMessage(err, "Invalid or expired OTP"),
      });
    } finally {
      setLoading(false);
      setBusy(null);
    }
  };

  const changeNumber = () => {
    setOtpSent(false);
    setOtp("");
    setProblem(null);
    setResendIn(0);
  };

  const fieldError = (where: Problem["where"]) =>
    problem && problem.where === where ? problem.text : "";

  const serverAlert =
    problem && problem.where === "server" ? (
      <div className="lgn-alert bad" role="alert">
        <Ms n="error" />
        <div>
          <b>{problem.title}</b>
          {problem.text}
        </div>
      </div>
    ) : null;

  const fieldErrorEl = (text: string) =>
    text ? (
      <div className="lgn-ferr" role="alert">
        <Ms n="error" />
        {text}
      </div>
    ) : null;

  const spinner = (label: string) => (
    <>
      <span className="lgn-spin" aria-hidden="true" />
      {label}
    </>
  );

  const signupHref = `/signup?redirect=${encodeURIComponent(redirectPath)}`;
  const phoneShown = `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`.trim();
  const phoneErr = fieldError("phone");
  const otpErr = fieldError("otp");
  const emailErr = fieldError("email");
  const passwordErr = fieldError("password");
  const sendFailed = problem?.where === "server" && problem.retry && !otpSent;

  const phoneForm = (
    <form onSubmit={handlePhoneSubmit} noValidate className="lgn-fb">
      {serverAlert}
      {!otpSent ? (
        <>
          <div>
            <label htmlFor="phone" className="lgn-fl">
              Mobile number
            </label>
            <div
              className={`lgn-field${phoneErr ? " err" : ""}${busy === "send" ? " off" : ""}`}
            >
              <span className="pre">
                <span className="flag" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                +91
              </span>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98765 43210"
                value={phoneShown.slice(4)}
                disabled={isLoading}
                aria-invalid={!!phoneErr}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                  setNoAccount(false);
                  if (problem?.where === "phone") setProblem(null);
                }}
              />
              {phone.length === 10 && !phoneErr && (
                <span className="end ok">
                  <Ms n="check_circle" />
                </span>
              )}
            </div>
            {phoneErr ? (
              fieldErrorEl(phoneErr)
            ) : (
              !noAccount &&
              !problem &&
              !isLoading && (
                <div className="lgn-fhelp">
                  <Ms n="info" />
                  We will send a 4 digit OTP to this number.
                </div>
              )
            )}
          </div>

          {noAccount && (
            <div className="lgn-alert warn" role="status">
              <Ms n="info" />
              <div>
                <b>No account found for this number</b>
                <Link href={signupHref}>Create an account</Link> in under a
                minute, or try another number.
              </div>
            </div>
          )}

          <button type="submit" disabled={isLoading} className="lgn-btn">
            {busy === "send" ? (
              spinner("Sending OTP")
            ) : sendFailed ? (
              <>
                <Ms n="refresh" />
                Try again
              </>
            ) : (
              <>
                Send OTP
                <Ms n="arrow_forward" />
              </>
            )}
          </button>
        </>
      ) : (
        <>
          <div>
            <label htmlFor="otp" className="lgn-fl">
              4 digit OTP
            </label>
            <div className={`lgn-otp${otpErr ? " err" : ""}`}>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={4}
                value={otp}
                disabled={isLoading}
                aria-invalid={!!otpErr}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 4));
                  if (problem?.where === "otp") setProblem(null);
                }}
              />
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={
                    otp[i]
                      ? "fill"
                      : i === otp.length || (otp.length === 4 && i === 3)
                        ? "cur"
                        : ""
                  }
                >
                  {otp[i] ?? ""}
                </span>
              ))}
            </div>
            {fieldErrorEl(otpErr)}
          </div>

          <div className="lgn-resend">
            {resendIn > 0 ? (
              <span className="tm">
                <Ms n="schedule" />
                Resend OTP in&nbsp;
                <b>0:{String(resendIn).padStart(2, "0")}</b>
              </span>
            ) : (
              <span className="tm">
                <Ms n="schedule" />
                Did not get the code?
              </span>
            )}
            <button
              type="button"
              onClick={sendOtp}
              disabled={isLoading || resendIn > 0}
            >
              Resend OTP
            </button>
          </div>

          <button type="submit" disabled={isLoading} className="lgn-btn">
            {busy === "verify"
              ? spinner("Verifying")
              : busy === "send"
                ? spinner("Sending OTP")
                : "Verify and sign in"}
          </button>
        </>
      )}
    </form>
  );

  const emailForm = (
    <form onSubmit={handleEmailLogin} noValidate className="lgn-fb">
      {serverAlert}
      <div>
        <label htmlFor="email" className="lgn-fl">
          Email address
        </label>
        <div className={`lgn-field${emailErr ? " err" : ""}`}>
          <Ms n="mail" />
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            disabled={isLoading}
            aria-invalid={!!emailErr}
            onChange={(e) => {
              setEmail(e.target.value);
              if (problem?.where === "email") setProblem(null);
            }}
          />
        </div>
        {fieldErrorEl(emailErr)}
      </div>

      <div>
        <div className="lgn-fl">
          <label htmlFor="password">Password</label>
          <Link
            href={`/forgot-password?redirect=${encodeURIComponent(redirectPath)}`}
          >
            Forgot password?
          </Link>
        </div>
        <div className={`lgn-field${passwordErr ? " err" : ""}`}>
          <Ms n="lock" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            disabled={isLoading}
            aria-invalid={!!passwordErr}
            onChange={(e) => {
              setPassword(e.target.value);
              if (problem?.where === "password") setProblem(null);
            }}
          />
          <button
            type="button"
            className="end"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            <Ms n={showPassword ? "visibility_off" : "visibility"} />
          </button>
        </div>
        {fieldErrorEl(passwordErr)}
      </div>

      <button type="submit" disabled={isLoading} className="lgn-btn">
        {busy === "email" ? (
          spinner("Signing in")
        ) : (
          <>
            Sign in
            <Ms n="arrow_forward" />
          </>
        )}
      </button>
    </form>
  );

  const helpLink = (className: string) => (
    <a
      className={className}
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      <WhatsAppIcon size={18} />
      Need help? Chat on WhatsApp
    </a>
  );

  return (
    <main className="lgn">
      <section className="lgn-vis">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bg" src="/hero.png" alt="" />
        <div className="scrim" />
        <div className="in">
          <Link href="/" className="lgn-chip" aria-label="LandWalaa home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/v2/logo.png" alt="LandWalaa" />
          </Link>
          <div className="copy">
            <span className="lgn-pill">
              <Ms n="location_on" />
              Plots and land services across Telangana
            </span>
            <h1>Land you can trust, from search to registration.</h1>
            <p>
              Find open plots and layouts, get the papers verified, and keep an
              eye on your land from wherever you live.
            </p>
            <ul className="lgn-feat">
              {FEATURES.map((f) => (
                <li key={f.title}>
                  <span className="ic">
                    <Ms n={f.icon} />
                  </span>
                  <span>
                    <b>{f.title}</b>
                    <small>{f.text}</small>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="lgn-main">
        <div className="top">{helpLink("lgn-help")}</div>
        <div className="mid">
          <div className={`lgn-fm${busy === "send" ? " busy" : ""}`}>
            {otpSent && method === "mobile" ? (
              <>
                <div className="eyebrow">Step 2 of 2</div>
                <h2 className="t">Enter the OTP</h2>
                <p className="s">
                  We sent a 4 digit code to <b>{phoneShown}</b>.{" "}
                  <button type="button" onClick={changeNumber}>
                    <Ms n="edit" />
                    Change number
                  </button>
                </p>
              </>
            ) : (
              <>
                <div className="eyebrow">Welcome back</div>
                <h2 className="t">Sign in to LandWalaa</h2>
                <p className="s">Use your mobile number or email to continue.</p>
                <div role="tablist" className="lgn-tabs">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={method === "mobile"}
                    disabled={isLoading}
                    onClick={() => switchMethod("mobile")}
                  >
                    <Ms n="smartphone" />
                    Mobile number
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={method === "email"}
                    disabled={isLoading}
                    onClick={() => switchMethod("email")}
                  >
                    <Ms n="mail" />
                    Email
                  </button>
                </div>
              </>
            )}

            {method === "mobile" ? phoneForm : emailForm}

            <div className="lgn-or">
              <i />
              or
              <i />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="lgn-gbtn"
            >
              <GoogleLogo />
              Continue with Google
            </button>

            <div className="lgn-alt">
              New to LandWalaa?
              <Link href={signupHref}>Create an account</Link>
            </div>
          </div>
          {helpLink("lgn-help-m")}
        </div>
        <div className="foot">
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

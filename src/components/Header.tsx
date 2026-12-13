"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { notificationsApi } from "@/lib/api";
import BuyMenu from "@/components/home/BuyMenu";
import { WhatsAppIcon } from "@/components/v2/BrandIcons";
import { CALL_NUMBER, CALL_URL, WHATSAPP_URL } from "@/components/home/links";

/** Site routes for the v2 header, footer and dock. */
export const ROUTES = {
  home: "/",
  buy: "/explore-plot",
  sell: "/sell-property",
  post: "/list-property",
  protect: "/land-protection",
  layouts: "/layouts",
  wishlist: "/wishlist",
  notifications: "/notifications",
  profile: "/profile",
  login: "/login",
  signup: "/signup",
};

export const SERVICES: [string, string, string, string][] = [
  ["/legal-verification", "gavel", "Legal Verification", "Title and documents checked"],
  ["/land-registration", "approval", "Land Registration", "Registration support end to end"],
  ["/loan-eligibility", "account_balance", "Loan Eligibility", "See how much you can borrow"],
  ["/layouts", "grid_view", "Layouts", "RERA and builder verified layouts"],
  ["/land-pricing", "sell", "Land Pricing", "Land Protection plan pricing"],
];

type Section = "home" | "buy" | "sell" | "layouts" | "protect" | "services" | "wishlist" | "profile" | "";

/** Which nav item a path belongs to (the design's data-page). */
export function sectionFor(path: string): Section {
  if (path === "/") return "home";
  const p = (prefixes: string[]) => prefixes.some((x) => path === x || path.startsWith(x + "/"));
  if (p(["/explore-plot", "/explore-results", "/property-details", "/latest-listings"])) return "buy";
  if (p(["/sell-property", "/list-property", "/my-listings"])) return "sell";
  if (p(["/land-protection", "/land-protection-quote", "/quote-success"])) return "protect";
  if (p(["/layouts"])) return "layouts";
  if (p(["/legal-verification", "/land-registration", "/land-registration-form", "/loan-eligibility", "/check-loan-eligibility", "/land-pricing"])) return "services";
  if (p(["/wishlist"])) return "wishlist";
  if (p(["/profile", "/settings", "/my-reports"])) return "profile";
  return "";
}

const noopSubscribe = () => () => {};

/** True only after hydration, so the persisted auth state never mismatches the server HTML. */
export function useMounted() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

export function displayName(user: { fullName?: string; name?: string; email?: string } | null) {
  const full = (user?.fullName || user?.name || "").trim();
  if (full) return full;
  return user?.email ? user.email.split("@")[0] : "";
}

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const Ms = ({ n, f }: { n: string; f?: boolean }) => (
  <span className={f ? "ms f" : "ms"}>{n}</span>
);

export default function Header() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const mounted = useMounted();
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [buyWanted, setBuyWanted] = useState(false);

  const signedIn = mounted && isAuthenticated;
  const page = sectionFor(pathname);
  const on = (k: Section) => (page === k ? "on" : "");
  const name = displayName(user);
  const first = name.split(/\s+/)[0] || "Account";

  // Unread badge on the bell, from the same GET /notifications the page uses.
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    notificationsApi
      .getNotifications(50, 0)
      .then((groups) => {
        if (cancelled) return;
        const count = groups.reduce(
          (n, g) => n + (g.items ?? []).filter((i) => !i.isRead).length,
          0,
        );
        setUnread(count);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [signedIn, pathname]);

  // Close the phone menu on navigation and lock the page behind it.
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    router.push(ROUTES.home);
  };

  const close = () => setMenuOpen(false);

  return (
    <>
      <div className="util">
        <div className="wrap">
          <span className="u"><Ms n="verified" f />Verified listings across Telangana</span>
          <a className="u" href={CALL_URL}><Ms n="call" />{CALL_NUMBER}</a>
          <a className="u" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"><span className="wa"><WhatsAppIcon size={17} /></span>WhatsApp us</a>
          <span className="sp" />
          <Link className="u" href="/faqs"><Ms n="help" />FAQs</Link>
          <Link className="u" href="/#get-app"><Ms n="smartphone" />Get the app</Link>
        </div>
      </div>
      <header className="hd v3">
        <div className="wrap">
          <Link className="logo" href={ROUTES.home} aria-label="LandWalaa home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/v2/logo.png" alt="LandWalaa" />
          </Link>
          <nav className="nav">
            <div
              className="dd buymenu"
              onMouseEnter={() => setBuyWanted(true)}
              onFocus={() => setBuyWanted(true)}
            >
              <Link href={ROUTES.buy} className={on("buy")}>
                Buy<Ms n="expand_more" />
              </Link>
              <BuyMenu active={buyWanted} />
            </div>
            <Link href={ROUTES.sell} className={on("sell")}>Sell</Link>
            <Link href={ROUTES.layouts} className={on("layouts")}>Layouts</Link>
            <Link href={ROUTES.protect} className={on("protect")}>Land Protection</Link>
            <div className="dd">
              <span className={on("services")} tabIndex={0}>
                Services<Ms n="expand_more" />
              </span>
              <div className="dd-m">
                {SERVICES.map((s) => (
                  <Link key={s[0]} href={s[0]}>
                    <span className="ibox s"><Ms n={s[1]} /></span>
                    <span><b>{s[2]}</b><small>{s[3]}</small></span>
                  </Link>
                ))}
              </div>
            </div>
          </nav>
          <div className="right">
            <Link className="ib hide-m" href={ROUTES.wishlist} aria-label="Saved" title="Saved">
              <Ms n="favorite" />
            </Link>
            {signedIn ? (
              <>
                <Link className="ib" href={ROUTES.notifications} aria-label="Notifications">
                  <Ms n="notifications" />
                  {unread > 0 && <span className="b">{unread > 99 ? "99+" : unread}</span>}
                </Link>
                <div className="dd acct hide-m">
                  <Link className="me" href={ROUTES.profile}>
                    <span className="av">{initials(name) || <Ms n="person" />}</span>
                    {first}
                    <Ms n="expand_more" />
                  </Link>
                  <div className="dd-m">
                    <div className="who">
                      <b style={{ display: "block" }}>{name || "Your account"}</b>
                      {user?.email && <small>{user.email}</small>}
                    </div>
                    <Link href={ROUTES.profile}><span className="ibox s"><Ms n="person" /></span><span><b>Profile</b></span></Link>
                    <Link href="/my-listings"><span className="ibox s"><Ms n="inventory_2" /></span><span><b>My Submissions</b></span></Link>
                    <Link href={ROUTES.wishlist}><span className="ibox s"><Ms n="favorite" /></span><span><b>Wishlist</b></span></Link>
                    <Link href="/settings"><span className="ibox s"><Ms n="settings" /></span><span><b>Settings</b></span></Link>
                    <button type="button" className="out" onClick={handleLogout}>
                      <span className="ibox s"><Ms n="logout" /></span><span><b>Log out</b></span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <span className="login hide-m">
                <Ms n="account_circle" />
                <Link href={ROUTES.login}>Log in</Link>
                <span className="su"><em>/</em><Link href={ROUTES.signup}>Sign up</Link></span>
              </span>
            )}
            <button
              type="button"
              className="ib burger"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Ms n="menu" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="ov has-drawer" onClick={close}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Menu">
            <div className="mh">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/v2/logo.png" alt="LandWalaa" style={{ height: 30, width: "auto" }} />
              <button type="button" className="x" onClick={close} aria-label="Close menu">
                <Ms n="close" />
              </button>
            </div>
            <div className="mb">
              {signedIn && (
                <Link className="row" href={ROUTES.profile} onClick={close} style={{ marginBottom: 16 }}>
                  <span className="av" style={{ background: "var(--navy)", color: "#fff" }}>
                    {initials(name) || <Ms n="person" />}
                  </span>
                  <span>
                    <b style={{ display: "block" }}>{name || "Your account"}</b>
                    <span className="faint small">View profile</span>
                  </span>
                </Link>
              )}
              <div className="menu">
                <Link href={ROUTES.home} className={on("home")} onClick={close}><span className="ibox"><Ms n="home" /></span>Home</Link>
                <Link href={ROUTES.buy} className={on("buy")} onClick={close}><span className="ibox"><Ms n="search" /></span>Buy</Link>
                <Link href={ROUTES.sell} className={on("sell")} onClick={close}><span className="ibox"><Ms n="sell" /></span>Sell</Link>
                <Link href={ROUTES.layouts} className={on("layouts")} onClick={close}><span className="ibox"><Ms n="holiday_village" /></span>Layouts</Link>
                <Link href={ROUTES.protect} className={on("protect")} onClick={close}><span className="ibox"><Ms n="shield" /></span>Land Protection</Link>
                <Link href={ROUTES.wishlist} className={on("wishlist")} onClick={close}><span className="ibox"><Ms n="favorite" /></span>Saved</Link>
              </div>
              <div className="lbl mlabel">Services</div>
              <div className="menu">
                {SERVICES.filter((s) => s[0] !== ROUTES.layouts).map((s) => (
                  <Link key={s[0]} href={s[0]} onClick={close} className={pathname.startsWith(s[0]) ? "on" : ""}>
                    <span className="ibox"><Ms n={s[1]} /></span>
                    <span><b style={{ display: "block" }}>{s[2]}</b><span className="faint small" style={{ fontWeight: 500 }}>{s[3]}</span></span>
                  </Link>
                ))}
              </div>
              {signedIn && (
                <>
                  <div className="lbl mlabel">Account</div>
                  <div className="menu">
                    <Link href="/my-listings" onClick={close}><span className="ibox"><Ms n="inventory_2" /></span>My Submissions</Link>
                    <Link href={ROUTES.notifications} onClick={close}><span className="ibox"><Ms n="notifications" /></span>Notifications{unread > 0 && <span className="pill red end">{unread}</span>}</Link>
                    <Link href="/settings" onClick={close}><span className="ibox"><Ms n="settings" /></span>Settings</Link>
                  </div>
                </>
              )}
            </div>
            <div className="mf">
              {signedIn ? (
                <>
                  <button type="button" className="btn g" onClick={handleLogout}><Ms n="logout" />Log out</button>
                  <Link className="btn o" href={ROUTES.post} onClick={close}><Ms n="add_circle" />Post property</Link>
                </>
              ) : (
                <>
                  <Link className="btn g" href={ROUTES.login} onClick={close}>Log in</Link>
                  <Link className="btn p" href={ROUTES.signup} onClick={close}>Sign up</Link>
                  <Link className="btn o" href={ROUTES.post} onClick={close}><Ms n="add_circle" />Post property</Link>
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

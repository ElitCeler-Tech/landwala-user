"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { ROUTES, sectionFor, useMounted } from "@/components/Header";
import { AppleIcon, GooglePlayIcon, WhatsAppIcon } from "@/components/v2/BrandIcons";
import { APP_STORE_URL, CALL_NUMBER, CALL_URL, PLAY_STORE_URL, WHATSAPP_NUMBER, WHATSAPP_URL } from "@/components/home/links";

const Ms = ({ n, f }: { n: string; f?: boolean }) => (
  <span className={f ? "ms f" : "ms"}>{n}</span>
);

export default function Footer() {
  const { isAuthenticated } = useAuthStore();
  const mounted = useMounted();
  const pathname = usePathname() || "/";
  const page = sectionFor(pathname);
  const on = (k: string) => (page === k ? "on" : "");
  const signedIn = mounted && isAuthenticated;

  return (
    <>
      <footer className="ft">
        <div className="wrap">
          <div className="ft-grid">
            <div className="ft-brand">
              <span className="lt">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/v2/logo.png" alt="LandWalaa" />
              </span>
              <p style={{ marginTop: 16, fontSize: 14, maxWidth: 320 }}>
                Buy, sell and protect land with verified listings, legal verification and on ground inspections across Telangana.
              </p>
              <div className="stores">
                <a href={PLAY_STORE_URL} aria-label="Get it on Google Play"><GooglePlayIcon /><span>GET IT ON<b>Google Play</b></span></a>
                <a href={APP_STORE_URL} aria-label="Download on the App Store"><AppleIcon /><span>Download on the<b>App Store</b></span></a>
              </div>
            </div>
            <div>
              <h5>Explore</h5>
              <ul>
                <li><Link href={ROUTES.buy}>Buy Plots</Link></li>
                <li><Link href={ROUTES.sell}>Sell Property</Link></li>
                <li><Link href="/latest-listings">Latest Listings</Link></li>
                <li><Link href="/layouts">Layouts</Link></li>
              </ul>
            </div>
            <div>
              <h5>Services</h5>
              <ul>
                <li><Link href={ROUTES.protect}>Land Protection</Link></li>
                <li><Link href="/legal-verification">Legal Verification</Link></li>
                <li><Link href="/land-registration">Land Registration</Link></li>
                <li><Link href="/loan-eligibility">Loan Eligibility</Link></li>
              </ul>
            </div>
            <div>
              <h5>Company</h5>
              <ul>
                <li><Link href="/why-choose-us">Why Choose Us</Link></li>
                <li><Link href="/faqs">FAQs</Link></li>
                <li><Link href="/privacy-policy">Privacy Policy</Link></li>
                <li><Link href="/terms-of-service">Terms and Conditions</Link></li>
              </ul>
            </div>
            <div>
              <h5>Contact</h5>
              <ul>
                <li><span className="ci call"><Ms n="call" f /></span><a href={CALL_URL}>{CALL_NUMBER}</a></li>
                <li><span className="ci wa"><WhatsAppIcon size={15} /></span><a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">{WHATSAPP_NUMBER} (WhatsApp)</a></li>
                <li><span className="ci"><Ms n="location_on" f /></span>Hyderabad, Telangana</li>
              </ul>
            </div>
          </div>
          <div className="ft-b">
            <span>© {new Date().getFullYear()} LandWalaa. All rights reserved.</span>
            <span>Made for land owners across Telangana</span>
          </div>
        </div>
      </footer>

      {signedIn && (
        <>
          <nav className="dock" aria-label="Quick navigation">
            <Link href={ROUTES.home} className={on("home")}><Ms n="home" />Home</Link>
            <Link href={ROUTES.buy} className={on("buy")}><Ms n="travel_explore" />Explore</Link>
            <Link href={ROUTES.post} className={`post-d ${on("sell")}`}><Ms n="add" />Post</Link>
            <Link href={ROUTES.wishlist} className={on("wishlist")}><Ms n="favorite" />Wishlist</Link>
            <Link href={ROUTES.profile} className={on("profile")}><Ms n="person" />Profile</Link>
          </nav>
          <div className="dock-space" aria-hidden="true" />
        </>
      )}
    </>
  );
}

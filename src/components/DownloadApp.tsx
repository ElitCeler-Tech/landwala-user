import { PLAY_STORE_URL, APP_STORE_URL } from "@/components/home/links";
import { AppleIcon, GooglePlayIcon } from "@/components/v2/BrandIcons";

/** B4: app download band. */
export default function DownloadApp() {
  return (
    <section className="sec">
      <div className="card pad app-band">
        <div className="row">
          <span className="ibox"><span className="ms">smartphone</span></span>
          <div>
            <div className="h3">Get the LandWalaa app</div>
            <div className="muted">New plot alerts and inspection reports on your phone.</div>
          </div>
        </div>
        <div className="row" style={{ flexWrap: "wrap" }}>
          <a className="store-badge" href={PLAY_STORE_URL} aria-label="Get it on Google Play"><GooglePlayIcon size={24} /><span>GET IT ON<b>Google Play</b></span></a>
          <a className="store-badge" href={APP_STORE_URL} aria-label="Download on the App Store"><AppleIcon size={24} /><span>Download on the<b>App Store</b></span></a>
        </div>
      </div>
    </section>
  );
}

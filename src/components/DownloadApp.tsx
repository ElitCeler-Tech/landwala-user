import { PLAY_STORE_URL, APP_STORE_URL } from "@/components/home/links";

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
          <a className="btn p" href={PLAY_STORE_URL}><span className="ms">shop</span>Google Play</a>
          <a className="btn g" href={APP_STORE_URL}><span className="ms">phone_iphone</span>App Store</a>
        </div>
      </div>
    </section>
  );
}

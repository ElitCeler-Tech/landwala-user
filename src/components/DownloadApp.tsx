"use client";

import { AppleIcon, GooglePlayIcon } from "@/components/v2/BrandIcons";
import { useSoonToast } from "@/components/home/SoonToast";

/** Get the app: store badges (both say coming soon for now) and a floating phone. */
export default function DownloadApp() {
  const { say, toast } = useSoonToast();

  return (
    <div className="app">
      <div className="app-tx">
        <h2 className="hh2">Get the LandWalaa app</h2>
        <p>Everything on this site, plus alerts on your phone.</p>
        <ul>
          <li><span className="ms f">notifications</span>New plot alerts in your area</li>
          <li><span className="ms f">description</span>Inspection reports for your land</li>
          <li><span className="ms f">favorite</span>Your saved plots, everywhere</li>
        </ul>
        <div className="stores2">
          <button type="button" className="store" onClick={() => say("Google Play app is coming soon. We will let you know.")} aria-label="Google Play, coming soon">
            <GooglePlayIcon size={24} />
            <span><small>GET IT ON</small><b>Google Play</b></span>
          </button>
          <button type="button" className="store" onClick={() => say("App Store app is coming soon. We will let you know.")} aria-label="App Store, coming soon">
            <AppleIcon size={24} />
            <span><small>Download on the</small><b>App Store</b></span>
          </button>
        </div>
        <div className="soonline"><span className="ms f">schedule</span>Both apps are coming soon</div>
      </div>
      <div className="phone" aria-hidden="true">
        <div className="scr">
          <span className="isl" />
          <div className="sb2"><span>9:41</span><span className="ms f">signal_cellular_alt</span></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="ah"><img src="/v2/logo.png" alt="" /><span className="ms f">notifications</span></div>
          <div className="as"><span className="ms">search</span>Search plots near you</div>
          <div className="nt"><span className="ms f">notifications</span><div><b>New plot in Uppal</b><small>200 Sq. Yards · ₹ 35 L</small></div></div>
          <div className="nt"><span className="ms f" style={{ color: "var(--green)" }}>check_circle</span><div><b>Inspection done</b><small>Your land, Chevella</small></div></div>
          <div className="sv2">
            <small>Saved plots</small>
            <div>
              {["l_tukkuguda.jpg", "l_kollur.jpg", "l_shadnagar.jpg"].map((f) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={f} src={`/v2/home/${f}`} alt="" />
              ))}
            </div>
          </div>
          <div className="nav2"><span className="ms f" style={{ color: "var(--navy)" }}>home</span><span className="ms">search</span><span className="ms">favorite</span><span className="ms">person</span></div>
        </div>
      </div>
      {toast}
    </div>
  );
}

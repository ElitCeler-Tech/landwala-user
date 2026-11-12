"use client";

import { useCallback, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { displayName, useMounted } from "@/components/Header";
import { DEFAULT_PLACE, Place, useHomeLocation } from "@/components/home/homeLocation";
import LocationModal from "@/components/home/LocationModal";

/** Home greeting and location pill (app: Hello name, LocationShower). */
export default function Hero() {
  const { isAuthenticated, user } = useAuthStore();
  const mounted = useMounted();
  const storedPlace = useHomeLocation((s) => s.place);
  const setPlace = useHomeLocation((s) => s.setPlace);
  const [open, setOpen] = useState(false);

  const place = mounted ? storedPlace : DEFAULT_PLACE;
  const first = mounted && isAuthenticated ? displayName(user).split(/\s+/)[0] : "";

  const close = useCallback(() => setOpen(false), []);
  const pick = (p: Place) => {
    setPlace(p);
    setOpen(false);
  };

  return (
    <>
      <div className="hi">
        <div>
          <div className="h1">{first ? `Hello ${first}` : "Hello there"}</div>
          <div className="muted" style={{ marginTop: 4 }}>Find plots, layouts and farm land near you</div>
        </div>
        <button type="button" className="loc" onClick={() => setOpen(true)} aria-label="Change location">
          <span className="ms f">location_on</span>
          {place.name}, {place.region}
          <span className="ms" style={{ color: "var(--ink-2)", fontSize: 18 }}>expand_more</span>
        </button>
      </div>
      {open && <LocationModal onPick={pick} onClose={close} />}
    </>
  );
}

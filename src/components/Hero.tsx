"use client";

import { useCallback, useState } from "react";
import { useMounted } from "@/components/Header";
import { DEFAULT_PLACE, Place, useHomeLocation } from "@/components/home/homeLocation";
import LocationModal from "@/components/home/LocationModal";

/** Top row of the home search card: headline and the location pill (app: LocationShower). */
export default function Hero() {
  const mounted = useMounted();
  const storedPlace = useHomeLocation((s) => s.place);
  const setPlace = useHomeLocation((s) => s.setPlace);
  const [open, setOpen] = useState(false);

  const place = mounted ? storedPlace : DEFAULT_PLACE;

  const close = useCallback(() => setOpen(false), []);
  const pick = (p: Place) => {
    setPlace(p);
    setOpen(false);
  };

  return (
    <>
      <div className="hrow">
        <div>
          <h1 className="h3t">Find plots, homes and <em>farm land</em> <br />you can trust</h1>
          <p className="sh">Verified listings with papers checked by Landwalaa</p>
        </div>
        <button type="button" className="loc" onClick={() => setOpen(true)} aria-label="Change location">
          <span className="ms f">location_on</span>
          {place.name}, {place.region}
          <span className="ms" style={{ fontSize: 18, color: "#fff" }}>expand_more</span>
        </button>
      </div>
      {open && <LocationModal onPick={pick} onClose={close} />}
    </>
  );
}

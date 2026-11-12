"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PLACES, Place, nearestPlace } from "./homeLocation";

/** Home, change location (design: f-home-location.html). */
export default function LocationModal({
  onPick,
  onClose,
}: {
  onPick: (place: Place) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PLACES.slice(1, 7);
    return PLACES.filter(
      (p) =>
        p.name.toLowerCase().startsWith(q) ||
        p.district.toLowerCase().includes(q),
    ).slice(0, 8);
  }, [query]);

  const useCurrent = () => {
    setGeoError("");
    if (!navigator.geolocation) {
      setGeoError("Location is not available on this device. Pick a place from the list.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onPick(nearestPlace(pos.coords.latitude, pos.coords.longitude));
      },
      () => {
        setLocating(false);
        setGeoError("Location access was blocked. Pick a place from the list.");
      },
      { timeout: 10000, maximumAge: 300000 },
    );
  };

  return (
    <div className="ov" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Your location" onClick={(e) => e.stopPropagation()}>
        <div className="mh">
          <span className="ibox"><span className="ms f" style={{ color: "var(--orange)" }}>location_on</span></span>
          <div>
            <div className="h3">Your location</div>
            <div className="muted small">We show plots close to this place first.</div>
          </div>
          <button type="button" className="x" onClick={onClose} aria-label="Close"><span className="ms">close</span></button>
        </div>
        <div className="mb stack g12">
          <label className={`field${query ? " focus" : ""}`}>
            <span className="ms">search</span>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search area or town"
              style={{ flex: 1, minWidth: 0, border: 0, outline: 0, background: "none", font: "inherit", color: "var(--ink)" }}
            />
          </label>
          {matches.length > 0 ? (
            <div className="menu">
              {matches.map((p) => (
                <a
                  key={p.name}
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    onPick(p);
                  }}
                >
                  <span className="ibox s"><span className="ms">location_on</span></span>
                  <span>
                    <b style={{ display: "block" }}>{p.name}</b>
                    <span className="faint small">{p.district}</span>
                  </span>
                </a>
              ))}
            </div>
          ) : (
            <div className="muted small" style={{ padding: "6px 2px" }}>No places match &quot;{query.trim()}&quot;.</div>
          )}
          {geoError && <div className="ferr"><span className="ms" style={{ fontSize: 16 }}>error</span>{geoError}</div>}
          <button type="button" className="btn g block" onClick={useCurrent} disabled={locating}>
            <span className="ms">my_location</span>
            {locating ? "Finding you..." : "Use my current location"}
          </button>
        </div>
      </div>
    </div>
  );
}

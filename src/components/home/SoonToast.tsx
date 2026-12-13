"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** "Coming soon" toast for the store badges (design: .toast). */
export function useSoonToast() {
  const [text, setText] = useState("");
  const [show, setShow] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = useCallback((msg: string) => {
    setText(msg);
    setShow(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setShow(false), 2400);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const toast = (
    <div className={`soon-toast${show ? " show" : ""}`} role="status" aria-live="polite">
      <span className="ms f">schedule</span>
      <span>{text || "Coming soon"}</span>
    </div>
  );

  return { say, toast };
}

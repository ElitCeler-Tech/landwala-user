"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

/**
 * Floating "Post property FREE" button, bottom right of every page. It rides
 * up with the footer so it always stops just above it. Hidden where it would
 * get in the way (the post form itself, sign in), and on phones for signed in
 * visitors, whose bottom dock already has Post.
 */
export default function PostFab({ hidden, docked }: { hidden?: boolean; docked?: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (hidden) return;
    let raf = 0;
    const place = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const gap = window.innerWidth <= 640 ? 14 : 22;
      const footer = document.querySelector("footer.ft");
      const top = footer ? footer.getBoundingClientRect().top : Infinity;
      const lift = Math.max(0, window.innerHeight - top);
      el.style.bottom = `${gap + lift}px`;
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };
    place();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [hidden]);

  if (hidden) return null;

  return (
    <Link ref={ref} className={`fab${docked ? " docked" : ""}`} href="/list-property" aria-label="Post property for free">
      <span className="fi"><span className="ms">add</span></span>
      <span className="ft-x">
        <b>Post property</b>
        <small>List your plot in 2 minutes</small>
      </span>
      <i>FREE</i>
    </Link>
  );
}

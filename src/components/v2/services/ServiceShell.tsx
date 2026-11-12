"use client";

import { ReactNode, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./services-v2.css";
import { WhatsAppIcon } from "@/components/v2/BrandIcons";

export const HELP_PHONE = "+91 99487 64666";
export const HELP_WA = "https://wa.me/919948764666";

/** Page chrome shared by the services and land protection screens. */
export default function ServiceShell({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  );
}

export function Ms({ n, f, className }: { n: string; f?: boolean; className?: string }) {
  return <span className={`ms${f ? " f" : ""}${className ? ` ${className}` : ""}`}>{n}</span>;
}

export function HelpCard({ title, className = "card pad-s help-c" }: { title: string; className?: string }) {
  return (
    <div className={className}>
      <span className="ibox wa-i">
        <WhatsAppIcon size={22} />
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="h4">{title}</div>
        <div className="muted small">{HELP_PHONE}</div>
      </div>
      <a className="btn wa s" href={HELP_WA} target="_blank" rel="noopener noreferrer">
        <WhatsAppIcon size={16} />
        Chat
      </a>
    </div>
  );
}

export function Loading({ text }: { text: string }) {
  return (
    <div className="v2-load">
      <Ms n="progress_activity" className="v2-spin" />
      {text}
    </div>
  );
}

/** A .ov overlay with a .modal inside; Escape and a backdrop click close it. */
export function Modal({
  className = "modal xs",
  onClose,
  children,
}: {
  className?: string;
  onClose?: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="ov"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={className} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>
  );
}

export function Toast({ text, bad }: { text: string; bad?: boolean }) {
  return (
    <div className={`toast${bad ? " bad" : ""}`} role="status">
      <Ms n={bad ? "error" : "check_circle"} f />
      {text}
    </div>
  );
}

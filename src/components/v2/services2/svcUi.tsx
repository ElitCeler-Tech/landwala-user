"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { ReactNode, MouseEvent } from "react";
import "./services2.css";
import { WhatsAppIcon } from "@/components/v2/BrandIcons";

/* Shared building blocks for the v2 services flows. Markup and class names follow the
   approved HTML in "Landwalaa Website Redesign v2/source" (lw.css + svc.css). */

export const HELP_PHONE = "+91 99487 64666";
export const HELP_WA = "https://wa.me/919948764666";

export function Ms({ n, f, className, style }: { n: string; f?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <span className={`ms${f ? " f" : ""}${className ? ` ${className}` : ""}`} style={style} aria-hidden="true">
      {n}
    </span>
  );
}

export function Spinner() {
  return <Ms n="progress_activity" className="svc-spin" />;
}

/* Breadcrumb. Items with href are links; onNav lets a form intercept the click (Leave page?). */
export function Crumb({
  items,
  onNav,
}: {
  items: { label: string; href?: string }[];
  onNav?: (href: string, e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <div className="crumb">
      {items.map((it, i) => (
        <span key={i} style={{ display: "contents" }}>
          {i > 0 && <Ms n="chevron_right" />}
          {it.href ? (
            <Link href={it.href} onClick={onNav ? (e) => onNav(it.href as string, e) : undefined}>
              {it.label}
            </Link>
          ) : (
            <span style={{ color: "var(--ink)" }}>{it.label}</span>
          )}
        </span>
      ))}
    </div>
  );
}

export function Stepper({ labels, current }: { labels: string[]; current: number }) {
  /* current: 0 based; labels.length means every step is done */
  return (
    <div className="stepper">
      {labels.map((lb, i) => {
        const done = i < current;
        const on = i === current;
        return (
          <span key={lb} style={{ display: "contents" }}>
            {i > 0 && <span className={`ln${i <= current ? " done" : ""}`} />}
            <div className={`st${on ? " on" : ""}${done ? " done" : ""}`}>
              <span className="n">{done ? <Ms n="check" /> : i + 1}</span>
              <span className="lb">{lb}</span>
            </div>
          </span>
        );
      })}
    </div>
  );
}

export function PhBand({
  crumb,
  title,
  sub,
  stepper,
  right,
  onNav,
}: {
  crumb: { label: string; href?: string }[];
  title: string;
  sub?: string;
  stepper?: ReactNode;
  right?: ReactNode;
  onNav?: (href: string, e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <div className="ph-band">
      <div className="wrap">
        <Crumb items={crumb} onNav={onNav} />
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap" }}>
          <div>
            <h1 className="h1">{title}</h1>
            {sub && (
              <p className="muted" style={{ marginTop: 4 }}>
                {sub}
              </p>
            )}
          </div>
          {right}
        </div>
        {stepper}
      </div>
    </div>
  );
}

export function HelpCard({ title }: { title: string }) {
  return (
    <div className="card pad-s help-c">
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

/* Text input inside the v2 .field shell, with the inline error under it. */
export function TextField({
  label,
  required,
  value,
  onChange,
  placeholder,
  error,
  icon,
  prefix,
  type = "text",
  inputMode,
  maxLength,
  className,
  help,
  name,
  autoComplete,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  icon?: string;
  prefix?: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  maxLength?: number;
  className?: string;
  help?: string;
  name?: string;
  autoComplete?: string;
}) {
  return (
    <div className={className}>
      <label className="fl">
        {label} {required && <i>*</i>}
      </label>
      <div className={`field${error ? " err" : ""}`}>
        {icon && <Ms n={icon} />}
        {prefix && <span className="pre">{prefix}</span>}
        <input
          type={type}
          name={name}
          value={value}
          placeholder={placeholder}
          inputMode={inputMode}
          maxLength={maxLength}
          autoComplete={autoComplete}
          aria-label={label}
          aria-invalid={!!error}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {error && (
        <div className="ferr">
          <Ms n="error" />
          {error}
        </div>
      )}
      {help && !error && <div className="fhelp">{help}</div>}
    </div>
  );
}

/* A .field.sel that opens an option picker modal. */
export function SelectField({
  label,
  required,
  value,
  placeholder,
  onOpen,
  error,
  className,
}: {
  label: string;
  required?: boolean;
  value: string;
  placeholder: string;
  onOpen: () => void;
  error?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="fl">
        {label} {required && <i>*</i>}
      </label>
      <button type="button" className={`field sel${value ? "" : " ph"}${error ? " err" : ""}`} onClick={onOpen}>
        <span>{value || placeholder}</span>
      </button>
      {error && (
        <div className="ferr">
          <Ms n="error" />
          {error}
        </div>
      )}
    </div>
  );
}

export function Opts({
  options,
  value,
  onChange,
  two,
}: {
  options: string[];
  value: string | null;
  onChange: (v: string) => void;
  two?: boolean;
}) {
  return (
    <div className={`opts${two ? " two" : ""}`} role="radiogroup">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          className={`opt${value === o ? " on" : ""}`}
          onClick={() => onChange(o)}
        >
          <span className="dot" />
          {o}
        </button>
      ))}
    </div>
  );
}

export function Consent({ checked, onToggle, text, error }: { checked: boolean; onToggle: () => void; text: string; error?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} className={`consent${error ? " err" : ""}`} onClick={onToggle}>
      <span className={`check${checked ? " on" : ""}`} />
      <span>{text}</span>
    </button>
  );
}

export const ACCEPT_DOCS = ".pdf,.jpg,.jpeg,.png";

/* One document row: Browse Files when empty, file name + Remove when picked. */
export function DocRow({
  label,
  required,
  file,
  onPick,
  onRemove,
  error,
}: {
  label: string;
  required?: boolean;
  file: File | null;
  onPick: (f: File) => void;
  onRemove: () => void;
  error?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className={`doc${file ? " ok" : ""}${!file && error ? " err" : ""}`}>
      <span className="ibox s">{file ? <Ms n="task" f /> : <Ms n="upload_file" />}</span>
      <div className="nm">
        <b>
          {label} {required && <i style={{ color: "var(--red)", fontStyle: "normal" }}>*</i>}
        </b>
        <span>{file ? file.name : error ? "This document is required" : "Accepted formats: PDF, JPG, PNG"}</span>
      </div>
      <input
        ref={ref}
        type="file"
        accept={ACCEPT_DOCS}
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = "";
        }}
      />
      {file ? (
        <button type="button" className="btn t s" onClick={onRemove}>
          <Ms n="delete" />
          Remove
        </button>
      ) : (
        <button type="button" className="btn g s" onClick={() => ref.current?.click()}>
          <Ms n="upload" />
          Browse Files
        </button>
      )}
    </div>
  );
}

/* ---------- popups ---------- */

function useEsc(onClose: () => void, open: boolean) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose, open]);
}

export function Overlay({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useEsc(onClose, open);
  if (!open) return null;
  return (
    <div
      className="ov"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}

export function ErrorListModal({ open, title, errors, onClose }: { open: boolean; title: string; errors: string[]; onClose: () => void }) {
  return (
    <Overlay open={open} onClose={onClose}>
      <div className="modal xs">
        <div className="mh">
          <span className="ibox" style={{ background: "var(--red-soft)", color: "var(--red)" }}>
            <Ms n="error" f />
          </span>
          <div>
            <div className="h3">{title}</div>
          </div>
          <button type="button" className="x" aria-label="Close" onClick={onClose}>
            <Ms n="close" />
          </button>
        </div>
        <div className="mb">
          <div className="errs">
            {errors.map((e) => (
              <div key={e}>
                <Ms n="error" />
                {e}
              </div>
            ))}
          </div>
        </div>
        <div className="mf">
          <button type="button" className="btn p" style={{ minWidth: 120 }} onClick={onClose}>
            OK
          </button>
        </div>
      </div>
    </Overlay>
  );
}

export function LeaveModal({ open, onStay, onLeave }: { open: boolean; onStay: () => void; onLeave: () => void }) {
  return (
    <Overlay open={open} onClose={onStay}>
      <div className="modal center xs">
        <div className="mb">
          <div className="result-ic wait">
            <Ms n="logout" f />
          </div>
          <div className="h3">Leave page?</div>
          <p className="muted" style={{ marginTop: 8 }}>
            All entered details will be lost if you go back.
          </p>
        </div>
        <div className="mf full">
          <button type="button" className="btn g" onClick={onStay}>
            Stay
          </button>
          <button type="button" className="btn r" onClick={onLeave}>
            Leave
          </button>
        </div>
      </div>
    </Overlay>
  );
}

export function PickerModal({
  open,
  title,
  icon,
  options,
  value,
  onSelect,
  onCancel,
  onDone,
}: {
  open: boolean;
  title: string;
  icon: string;
  options: string[];
  value: string | null;
  onSelect: (v: string) => void;
  onCancel: () => void;
  onDone: () => void;
}) {
  return (
    <Overlay open={open} onClose={onCancel}>
      <div className="modal xs">
        <div className="mh">
          <span className="ibox">
            <Ms n={icon} f />
          </span>
          <div>
            <div className="h3">{title}</div>
          </div>
          <button type="button" className="x" aria-label="Close" onClick={onCancel}>
            <Ms n="close" />
          </button>
        </div>
        <div className="mb">
          <div className="stack g8">
            {options.map((o) => (
              <button key={o} type="button" className={`opt${value === o ? " on" : ""}`} onClick={() => onSelect(o)}>
                <span className="dot" />
                {o}
              </button>
            ))}
          </div>
        </div>
        <div className="mf">
          <button type="button" className="btn g" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn p" onClick={onDone}>
            Done
          </button>
        </div>
      </div>
    </Overlay>
  );
}

export type ToastState = { msg: string; icon: string; bad?: boolean } | null;

export function Toast({ toast, onDone }: { toast: ToastState; onDone: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [toast, onDone]);
  if (!toast) return null;
  return (
    <div className={`toast${toast.bad ? " bad" : ""}`} role="status">
      <Ms n={toast.icon} f />
      {toast.msg}
    </div>
  );
}

/* Ask before the tab is closed or reloaded while a form has data. */
export function useBeforeUnload(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [active]);
}

/* Pull the API's message out of an axios error, like the app's snackbar does. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { message?: unknown } } })?.response?.data;
  const msg = data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  return fallback;
}

export const digitsOnly = (s: string) => s.replace(/\D/g, "");

/* 1500000 -> "15,00,000" (Indian grouping) for display */
export function inr(s: string): string {
  const d = digitsOnly(s);
  if (!d) return "";
  return Number(d).toLocaleString("en-IN");
}

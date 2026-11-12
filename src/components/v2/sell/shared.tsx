"use client";

import {
  KeyboardEvent,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { AxiosError } from "axios";
import "./sell-flow.css";

/* ---------- small helpers ---------- */

export function Ms({ n, f, className }: { n: string; f?: boolean; className?: string }) {
  return (
    <span className={`ms${f ? " f" : ""}${className ? ` ${className}` : ""}`} aria-hidden="true">
      {n}
    </span>
  );
}

/** Makes a design element (span/div) behave like a button. */
export function press(fn: () => void) {
  return {
    role: "button" as const,
    tabIndex: 0,
    onClick: fn,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fn();
      }
    },
  };
}

/** "3000000" -> "30,00,000" */
export function formatINR(digits: string | null | undefined) {
  if (!digits) return "";
  const clean = String(digits).replace(/[^\d]/g, "");
  if (!clean) return String(digits);
  return Number(clean).toLocaleString("en-IN");
}

/** Price as the design shows it in lists: "₹30,00,000". Non numeric values pass through. */
export function priceLabel(price: string | null | undefined) {
  if (!price) return "";
  return /^\s*[\d,]+\s*$/.test(price) ? `₹${formatINR(price)}` : price;
}

/** Large land goes to the sales team instead of a listing (same thresholds as the app). */
export function exceedsSizeLimit(sizeText: string, unitText: string) {
  const size = parseFloat(sizeText) || 0;
  if (size <= 0 || !unitText) return false;
  const unit = unitText.toLowerCase();
  if (unit.includes("gunta") && size >= 10) return true;
  if (unit.includes("yard") && size >= 1200) return true;
  if (unit.includes("acre") && size >= 1) return true;
  if (unit.includes("meter") && size >= 1003) return true;
  if (unit.includes("ft") && size >= 10800) return true;
  if (unit.includes("cent") && size >= 24) return true;
  return false;
}

/** Error text from a failed submission, matching the app's mapping. */
export function submitErrorMessage(err: unknown) {
  let msg = "Failed to submit property. Please try again.";
  const e = err as AxiosError<{ message?: string | string[] }>;
  const data = e?.response?.data;
  if (data?.message) {
    msg = Array.isArray(data.message) ? data.message.join(", ") : data.message;
  }
  if ((e?.response?.status ?? 0) >= 500) {
    msg = "Server is currently unavailable. Please try again later.";
  }
  return msg;
}

/* Object URLs for picked files, created once per File and released on remove. */
const urlCache = new WeakMap<File, string>();
export function fileUrl(file: File) {
  let url = urlCache.get(file);
  if (!url) {
    url = URL.createObjectURL(file);
    urlCache.set(file, url);
  }
  return url;
}
export function releaseFile(file: File) {
  const url = urlCache.get(file);
  if (url) {
    URL.revokeObjectURL(url);
    urlCache.delete(file);
  }
}

export function fileExt(file: File) {
  const m = /\.([a-z0-9]+)$/i.exec(file.name);
  return (m ? m[1] : file.type.split("/")[1] || "file").toUpperCase();
}

/** Keeps only real, non empty images. Returns the accepted files and whether any were dropped. */
export function acceptImages(list: FileList | null) {
  const files = Array.from(list ?? []);
  const ok = files.filter((f) => f.size > 0 && (f.type === "" || f.type.startsWith("image/")));
  return { ok, failed: ok.length !== files.length };
}

/* ---------- toast ---------- */

export type ToastKind = "ok" | "bad" | "red";
export const IMAGE_FAILED = "Failed to load image. Please try again or select a different image.";

export function useToast() {
  const [toast, setToast] = useState<{ msg: string; kind: ToastKind; id: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((msg: string, kind: ToastKind = "ok") => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ msg, kind, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const node = toast ? (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className={`toast${toast.kind === "bad" ? " bad" : ""}${toast.kind === "red" ? " red top" : ""}`}
    >
      <Ms n={toast.kind === "ok" ? "check_circle" : "error"} f />
      {toast.msg}
    </div>
  ) : null;

  return { toast: node, showToast: show };
}

/* ---------- modal ---------- */

export function Modal({
  children,
  onClose,
  className = "",
  label,
}: {
  children: ReactNode;
  onClose: () => void;
  className?: string;
  label?: string;
}) {
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="ov" onClick={onClose}>
      <div
        className={`modal ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

/** The centred result popup used for Request Processed, Request sent, Exit and Delete. */
export function ResultModal({
  icon,
  tone,
  title,
  text,
  onClose,
  actions,
}: {
  icon: string;
  tone: "ok" | "fail" | "wait";
  title: string;
  text: string;
  onClose: () => void;
  actions: ReactNode;
}) {
  return (
    <Modal onClose={onClose} className="xs center" label={title}>
      <div className="mb">
        <div className={`result-ic ${tone}`}>
          <Ms n={icon} f />
        </div>
        <div className="h3">{title}</div>
        <p className="muted" style={{ marginTop: 8 }}>
          {text}
        </p>
      </div>
      <div className="mf full">{actions}</div>
    </Modal>
  );
}

/** The large land popup shared by both listing flows. */
export const PROCESSED_TEXT =
  "Your request has been processed successfully. Our sales/customer support team will reach out to you shortly.";

/* ---------- side column pieces ---------- */

export function PreviewCard({
  lbl,
  img,
  emptyIcon,
  pill,
  photos,
  title,
  titlePh,
  loc,
  locPh,
  locFaint,
  tags,
  price,
}: {
  lbl?: string;
  img?: string;
  emptyIcon: "image" | "add_photo_alternate";
  pill?: string;
  photos: number;
  title?: string;
  titlePh: string;
  loc?: string;
  locPh: string;
  locFaint?: boolean;
  tags: string[];
  price?: string;
}) {
  return (
    <div className="card pv">
      {img ? (
        <div className="img">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img} alt="" />
          {pill && <span className="pill white">{pill}</span>}
          <span className="pill glass cnt">
            <Ms n="photo_camera" />
            {photos} {photos === 1 ? "photo" : "photos"}
          </span>
        </div>
      ) : emptyIcon === "image" ? (
        <div className="img" style={{ display: "grid", placeItems: "center", color: "var(--muted)" }}>
          <Ms n="image" />
        </div>
      ) : (
        <div className="img">
          <div
            style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "var(--muted)" }}
          >
            <Ms n="add_photo_alternate" />
          </div>
          {pill && <span className="pill white">{pill}</span>}
        </div>
      )}
      <div className="bd">
        {lbl && <div className="lbl">{lbl}</div>}
        <div className={`t${title ? "" : " faint"}`} style={lbl ? { marginTop: 6 } : undefined}>
          {title || titlePh}
        </div>
        <div className={`loc${!loc && locFaint ? " faint" : ""}`}>
          <Ms n="location_on" />
          {loc || locPh}
        </div>
        {tags.length > 0 && (
          <div className="tags">
            {tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        )}
        <div className={`pr${price ? "" : " faint"}`}>₹ {price || "Price"}</div>
      </div>
    </div>
  );
}

export type CheckState = "ok" | "bad" | "";

export function Checklist({ title, items }: { title: string; items: { label: string; state: CheckState }[] }) {
  return (
    <div className="card pad">
      <div className="lbl" style={{ marginBottom: 14 }}>
        {title}
      </div>
      <div className="ck">
        {items.map((it) => (
          <div key={it.label} className={it.state}>
            {it.state === "ok" ? (
              <Ms n="check_circle" f />
            ) : it.state === "bad" ? (
              <Ms n="cancel" />
            ) : (
              <Ms n="radio_button_unchecked" />
            )}
            {it.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function FieldError({ msg }: { msg?: string | false | null }) {
  if (!msg) return null;
  return (
    <div className="ferr">
      <Ms n="error" f />
      {msg}
    </div>
  );
}

/* ---------- uploads ---------- */

export function FilePicker({
  accept,
  onFiles,
  children,
}: {
  accept: string;
  onFiles: (files: FileList | null) => void;
  children: (open: () => void) => ReactNode;
}) {
  const id = useId();
  const open = () => document.getElementById(id)?.click();
  return (
    <>
      <input
        id={id}
        type="file"
        multiple
        accept={accept}
        className="sl-file-input"
        onChange={(e) => {
          onFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {children(open)}
    </>
  );
}

export function UploadBox({
  icon,
  title,
  sub,
  err,
  onOpen,
}: {
  icon: string;
  title: string;
  sub: string;
  err?: boolean;
  onOpen: () => void;
}) {
  return (
    <div className={`upload${err ? " err" : ""}`} {...press(onOpen)}>
      <span className="ibox">
        <Ms n={icon} />
      </span>
      <div className="txt">
        <b>{title}</b>
        <span>{sub}</span>
      </div>
      <span className="btn g s">Browse Files</span>
    </div>
  );
}

export function FileRow({ file, onRemove }: { file: File; onRemove: () => void }) {
  const ext = fileExt(file);
  const icon = ext === "PDF" ? "picture_as_pdf" : file.type.startsWith("image/") ? "image" : "description";
  return (
    <div className="file">
      <span className="ibox">
        <Ms n={icon} />
      </span>
      <div style={{ minWidth: 0 }}>
        <b>{file.name}</b>
        <small>{ext}</small>
      </div>
      <span className="x" aria-label={`Remove ${file.name}`} {...press(onRemove)}>
        <Ms n="close" />
      </span>
    </div>
  );
}

export function Thumbs({
  files,
  addLabel,
  onAdd,
  onRemove,
  onBroken,
}: {
  files: File[];
  addLabel: string;
  onAdd: () => void;
  onRemove: (i: number) => void;
  onBroken: (i: number) => void;
}) {
  return (
    <div className="thumbs">
      {files.map((f, i) => (
        <div className="th" key={`${f.name}-${f.lastModified}-${i}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fileUrl(f)} alt="" onError={() => onBroken(i)} />
          {i === 0 && <span className="pill white cover">Cover</span>}
          <span className="rm" aria-label="Remove image" {...press(() => onRemove(i))}>
            <Ms n="close" />
          </span>
        </div>
      ))}
      <div className="add" {...press(onAdd)}>
        <Ms n="add_photo_alternate" />
        {addLabel}
      </div>
    </div>
  );
}

/** Max files the backend accepts per image field. */
export const MAX_IMAGES = 10;

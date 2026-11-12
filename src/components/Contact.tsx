"use client";

import React, { useState } from "react";
import { contactUsApi, ContactUsData } from "@/lib/api";
import { CALL_NUMBER, CALL_URL, WHATSAPP_NUMBER, WHATSAPP_URL } from "@/components/home/links";
import { WhatsAppIcon } from "@/components/v2/BrandIcons";

const EMPTY: ContactUsData = { title: "", description: "", phone: "", location: "", email: "" };

const inputStyle: React.CSSProperties = { width: "100%", outline: 0, font: "inherit", color: "var(--ink)" };

/** B4: WhatsApp help strip (app: whatsapp_support_banner.dart). */
export function WhatsAppHelp() {
  return (
    <section className="sec">
      <div className="card pad wa" style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <span className="ibox" style={{ background: "#E7F7EE", color: "#1FAF5A" }}><WhatsAppIcon size={22} /></span>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div className="h4">Need help? Chat with us on WhatsApp</div>
          <div className="muted small">WhatsApp {WHATSAPP_NUMBER} · Call {CALL_NUMBER}</div>
        </div>
        <div className="row" style={{ flexWrap: "wrap", gap: 10 }}>
          <a className="btn g" href={CALL_URL}><span className="ms f">call</span>Call us</a>
          <a className="btn wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} />Chat now</a>
        </div>
      </div>
    </section>
  );
}

/** Enquiry form (POST /contact), in the v2 card look. Used at the end of inner pages. */
function Contact({ id }: { id?: string }) {
  const [formData, setFormData] = useState<ContactUsData>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const [tried, setTried] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name } = e.target;
    const value = name === "phone" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  /* Same rules as POST /contact, plus a 10 digit Indian mobile number. */
  const fieldErrors = {
    title: !formData.title.trim() ? "Please enter a title" : "",
    email: !formData.email.trim()
      ? "Please enter your email"
      : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formData.email.trim())
        ? "Please enter a valid email address"
        : "",
    phone: !formData.phone ? "Please enter your phone number" : !/^\d{10}$/.test(formData.phone) ? "Enter a valid 10 digit phone number" : "",
    location: !formData.location.trim() ? "Please enter your location" : "",
    description: !formData.description.trim() ? "Please enter a description" : "",
  };
  const valid = Object.values(fieldErrors).every((m) => !m);
  const errFor = (k: keyof typeof fieldErrors) =>
    tried && fieldErrors[k] ? <span className="small" style={{ color: "var(--red)" }}>{fieldErrors[k]}</span> : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!valid || loading) return;
    setLoading(true);
    setError("");
    setSuccess(false);
    try {
      await contactUsApi.submit({
        title: formData.title.trim(),
        description: formData.description.trim(),
        phone: formData.phone,
        location: formData.location.trim(),
        email: formData.email.trim(),
      });
      setTried(false);
      setSuccess(true);
      setFormData(EMPTY);
    } catch (err) {
      console.error("Contact form error:", err);
      setError("Failed to submit enquiry. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id={id} className="wrap sec">
      <div className="card pad" style={{ display: "grid", gap: 20 }}>
        <div className="row" style={{ alignItems: "flex-start" }}>
          <span className="ibox"><span className="ms">mail</span></span>
          <div>
            <div className="h3">Connect With Us</div>
            <div className="muted">
              Stay updated with the latest verified land listings, investment opportunities, and expert insights from LandWalaa.
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="stack g12" noValidate>
          {success && (
            <div className="pill green" style={{ height: "auto", padding: "10px 14px", fontSize: 13.5, whiteSpace: "normal" }}>
              <span className="ms f">check_circle</span>Thank you! Your enquiry has been submitted successfully.
            </div>
          )}
          {error && (
            <div className="pill red" style={{ height: "auto", padding: "10px 14px", fontSize: 13.5, whiteSpace: "normal" }}>
              <span className="ms f">error</span>{error}
            </div>
          )}
          <div className="grid2">
            <div style={{ display: "grid", gap: 4 }}>
              <label className={`field${errFor("title") ? " err" : ""}`}><input style={inputStyle} type="text" name="title" placeholder="Title (e.g., Enquiry about plots)" value={formData.title} onChange={handleChange} maxLength={200} required aria-invalid={Boolean(errFor("title"))} /></label>
              {errFor("title")}
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <label className={`field${errFor("email") ? " err" : ""}`}><input style={inputStyle} type="email" name="email" placeholder="Your Email" value={formData.email} onChange={handleChange} maxLength={255} required aria-invalid={Boolean(errFor("email"))} /></label>
              {errFor("email")}
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <label className={`field${errFor("phone") ? " err" : ""}`}><input style={inputStyle} type="tel" inputMode="numeric" name="phone" placeholder="Phone Number" value={formData.phone} onChange={handleChange} maxLength={10} required aria-invalid={Boolean(errFor("phone"))} /></label>
              {errFor("phone")}
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <label className={`field${errFor("location") ? " err" : ""}`}><input style={inputStyle} type="text" name="location" placeholder="Current Location" value={formData.location} onChange={handleChange} maxLength={255} required aria-invalid={Boolean(errFor("location"))} /></label>
              {errFor("location")}
            </div>
          </div>
          <label className="field area">
            <textarea
              style={{ ...inputStyle, height: "100%", resize: "none" }}
              name="description"
              placeholder="Description (e.g., I am interested in residential plots...)"
              value={formData.description}
              onChange={handleChange}
              maxLength={5000}
              required
              aria-invalid={Boolean(errFor("description"))}
            />
          </label>
          {errFor("description")}
          <div>
            <button type="submit" className="btn p" disabled={loading} style={loading ? { opacity: 0.75 } : undefined}>
              {loading ? "Submitting..." : "Submit Enquiry"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

export default Contact;

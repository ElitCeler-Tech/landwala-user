"use client";

import React, { useState } from "react";
import { contactUsApi, ContactUsData } from "@/lib/api";
import { WHATSAPP_NUMBER, WHATSAPP_URL } from "@/components/home/links";

const EMPTY: ContactUsData = { title: "", description: "", phone: "", location: "", email: "" };

const inputStyle: React.CSSProperties = { width: "100%", outline: 0, font: "inherit", color: "var(--ink)" };

/** B4: WhatsApp help strip (app: whatsapp_support_banner.dart). */
export function WhatsAppHelp() {
  return (
    <section className="sec">
      <div className="card pad wa" style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <span className="ibox" style={{ background: "#E7F7EE", color: "#1FAF5A" }}><span className="ms f">chat</span></span>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div className="h4">Need help? Chat with us on WhatsApp</div>
          <div className="muted small">{WHATSAPP_NUMBER}</div>
        </div>
        <a className="btn wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"><span className="ms f">chat</span>Chat now</a>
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);
    try {
      await contactUsApi.submit(formData);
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
        <form onSubmit={handleSubmit} className="stack g12">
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
            <label className="field"><input style={inputStyle} type="text" name="title" placeholder="Title (e.g., Enquiry about plots)" value={formData.title} onChange={handleChange} required /></label>
            <label className="field"><input style={inputStyle} type="email" name="email" placeholder="Your Email" value={formData.email} onChange={handleChange} required /></label>
            <label className="field"><input style={inputStyle} type="tel" name="phone" placeholder="Phone Number" value={formData.phone} onChange={handleChange} required /></label>
            <label className="field"><input style={inputStyle} type="text" name="location" placeholder="Current Location" value={formData.location} onChange={handleChange} required /></label>
          </div>
          <label className="field area">
            <textarea
              style={{ ...inputStyle, height: "100%", resize: "none" }}
              name="description"
              placeholder="Description (e.g., I am interested in residential plots...)"
              value={formData.description}
              onChange={handleChange}
              required
            />
          </label>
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

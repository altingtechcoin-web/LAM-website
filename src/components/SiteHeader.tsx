"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { PrintMethod, SiteContent } from "@/lib/types";
import { Modal } from "./Modal";

interface SiteHeaderProps {
  site: SiteContent;
  printMethods: PrintMethod[];
  activeTab?: "home" | "collections" | "customise";
  isHomePage?: boolean;
}

export function SiteHeader({
  site,
  printMethods,
  activeTab = "home",
  isHomePage = false,
}: SiteHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [modalMode, setModalMode] = useState<"quote" | "talk" | null>(null);
  const [quoteSubmitted, setQuoteSubmitted] = useState<{
    id: string;
    name: string;
    contact: string;
    garment: string;
    qty: string;
    method: string;
    design: string;
  } | null>(null);
  const [talkSubmitted, setTalkSubmitted] = useState<{
    name: string;
    contact: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    let ticking = false;
    const sync = () => {
      setScrolled(window.scrollY > 12);
      ticking = false;
    };
    sync();
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(sync);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const cleanPhone = (site.phone || "7019344158").replace(/\s+/g, "");

  async function handleQuoteSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const contact = String(fd.get("contact") || "").trim();
    const garment = String(fd.get("garment") || "").trim();
    const qty = String(fd.get("qty") || "25");
    const method = String(fd.get("method") || "");
    const design = String(fd.get("design") || "");
    const notes = String(fd.get("notes") || "").trim();

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "quote",
          customerName: name,
          contact,
          garment,
          quantity: Number(qty) || 1,
          method,
          designOption: design,
          details: { notes },
        }),
      });
      const json = (await res.json()) as { inquiry?: { id: string }; error?: string };
      if (!res.ok) throw new Error(json.error || "Could not submit quote request");
      setQuoteSubmitted({
        id: json.inquiry?.id || "LAM-Q",
        name,
        contact,
        garment,
        qty,
        method,
        design,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not submit quote request");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTalkSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const contact = String(fd.get("contact") || "").trim();
    const topic = String(fd.get("topic") || "");
    const message = String(fd.get("message") || "").trim();

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "lets-talk",
          customerName: name,
          contact,
          method: topic,
          details: { message },
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Could not send message");
      setTalkSubmitted({ name, contact });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not send message");
    } finally {
      setSubmitting(false);
    }
  }

  function closeModal() {
    setModalMode(null);
    setQuoteSubmitted(null);
    setTalkSubmitted(null);
    setFormError("");
  }

  return (
    <>
      <div className="announcement-bar">{site.announcement}</div>
      <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
        <div className="container header-inner">
          <Link href={isHomePage ? "#home" : "/#home"} className="brand-mark" aria-label="LAM Home">
            <span className="brand-mark__logo">{site.brandName || "LAM"}</span>
            <span className="brand-mark__tag">{site.tagline || "Apparel Atelier"}</span>
          </Link>

          <nav aria-label="Primary Navigation">
            <ul className="nav-links" data-nav-links>
              <li>
                <Link
                  href={isHomePage ? "#home" : "/#home"}
                  className={activeTab === "home" ? "active" : undefined}
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href={isHomePage ? "#collections" : "/#collections"}
                  className={activeTab === "collections" ? "active" : undefined}
                >
                  Collections
                </Link>
              </li>
              <li>
                <Link
                  href={isHomePage ? "#customise" : "/#customise"}
                  className={activeTab === "customise" ? "active" : undefined}
                >
                  Customise
                </Link>
              </li>
            </ul>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              data-ask-quote
              onClick={() => {
                setQuoteSubmitted(null);
                setFormError("");
                setModalMode("quote");
              }}
            >
              {site.quoteCta || "Get a Quote"}
            </button>
            <button
              type="button"
              className="btn btn-accent btn-sm"
              data-lets-talk
              onClick={() => {
                setTalkSubmitted(null);
                setFormError("");
                setModalMode("talk");
              }}
            >
              {site.letsTalkCta || "Let's Talk"}
            </button>
          </div>
        </div>
      </header>

      <Modal open={modalMode === "quote"} title="Ask for a Quote" onClose={closeModal}>
        {quoteSubmitted ? (
          <>
            <div className="notice-banner" style={{ marginBottom: "1rem" }}>
              <strong>Quote request received, {quoteSubmitted.name}!</strong>
              <br />
              Reference <strong>{quoteSubmitted.id}</strong> — we&apos;ll reply via{" "}
              <strong>{quoteSubmitted.contact}</strong>.
            </div>
            <div className="summary-box">
              <div className="summary-row">
                <span>Type of Garment</span>
                <strong>{quoteSubmitted.garment}</strong>
              </div>
              <div className="summary-row">
                <span>Quantity</span>
                <strong>{quoteSubmitted.qty} pcs</strong>
              </div>
              <div className="summary-row">
                <span>Method</span>
                <strong>{quoteSubmitted.method}</strong>
              </div>
              <div className="summary-row">
                <span>Design</span>
                <strong>{quoteSubmitted.design}</strong>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={closeModal}>
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <p style={{ color: "var(--ink-muted)", marginTop: 0 }}>
              Tell us what garments, quantities, and printing method you need, and we&apos;ll send your custom quote.
            </p>
            {formError ? (
              <div className="notice-banner" style={{ marginBottom: "1rem", borderColor: "#c96c5b" }}>
                {formError}
              </div>
            ) : null}
            <form onSubmit={handleQuoteSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="hq-name">Your Name</label>
                  <input id="hq-name" name="name" type="text" className="form-control" placeholder="Rohan Verma" required />
                </div>
                <div className="form-group">
                  <label htmlFor="hq-contact">Phone or Email</label>
                  <input
                    id="hq-contact"
                    name="contact"
                    type="text"
                    className="form-control"
                    placeholder="e.g., 7019344158 or rohan@studioindia.in"
                    required
                  />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="hq-garment">Type of Garment</label>
                  <input
                    id="hq-garment"
                    name="garment"
                    type="text"
                    className="form-control"
                    placeholder="e.g., Oversized T-shirts, Hoodies, Polos, Uniforms..."
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="hq-qty">Quantity</label>
                  <input
                    id="hq-qty"
                    name="qty"
                    type="number"
                    min={1}
                    defaultValue={25}
                    className="form-control"
                    required
                  />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="hq-method">Print / Cutting Method</label>
                  <select id="hq-method" name="method" className="form-control">
                    {printMethods.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                    <option value="Ready-Made (No Print)">Ready-Made (No Print)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="hq-design">Design Option</label>
                  <select id="hq-design" name="design" className="form-control">
                    <option value="Client Artwork">I will provide my own logo / design</option>
                    <option value="LAM Design">Ask LAM to create the design</option>
                    <option value="Ready-Made Only">Ready-made only</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="hq-notes">Colours, Sizes &amp; Notes</label>
                <textarea
                  id="hq-notes"
                  name="notes"
                  className="form-control"
                  placeholder="Share garment colours, print placements, or target date..."
                />
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.75rem",
                  flexWrap: "wrap",
                }}
              >
                <a href={`tel:${cleanPhone}`} className="btn btn-outline btn-sm">
                  Call {site.phone}
                </a>
                <button type="submit" className="btn btn-accent btn-sm" disabled={submitting}>
                  {submitting ? "Sending..." : "Request Quote"}
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>

      <Modal open={modalMode === "talk"} title="Let's Talk" onClose={closeModal}>
        {talkSubmitted ? (
          <>
            <div className="notice-banner">
              <strong>Thanks, {talkSubmitted.name}!</strong>
              <br />
              We&apos;ve noted your inquiry and will reach back out via <strong>{talkSubmitted.contact}</strong>. For
              urgent requests, call{" "}
              <a href={`tel:${cleanPhone}`} style={{ textDecoration: "underline" }}>
                {site.phone}
              </a>
              .
            </div>
            <div style={{ textAlign: "right", marginTop: "1rem" }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={closeModal}>
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <p style={{ color: "var(--ink-muted)", marginTop: 0 }}>
              Reach out directly by phone or email, or leave us a quick message about ready-made pieces or custom
              printing.
            </p>
            <div className="summary-box">
              <div className="summary-row">
                <span>Mobile / WhatsApp</span>
                <strong>
                  <a href={`tel:${cleanPhone}`} style={{ textDecoration: "underline", color: "var(--accent)" }}>
                    {site.phone}
                  </a>
                </strong>
              </div>
              <div className="summary-row">
                <span>Email</span>
                <strong>
                  <a href={`mailto:${site.email}`} style={{ textDecoration: "underline" }}>
                    {site.email}
                  </a>
                </strong>
              </div>
              <div className="summary-row">
                <span>Studio Hours</span>
                <strong>{site.hours}</strong>
              </div>
            </div>
            {formError ? (
              <div className="notice-banner" style={{ marginBottom: "1rem", borderColor: "#c96c5b" }}>
                {formError}
              </div>
            ) : null}
            <form onSubmit={handleTalkSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="lt-name">Your Name</label>
                  <input id="lt-name" name="name" type="text" className="form-control" placeholder="Priya Sharma" required />
                </div>
                <div className="form-group">
                  <label htmlFor="lt-contact">Phone or Email</label>
                  <input
                    id="lt-contact"
                    name="contact"
                    type="text"
                    className="form-control"
                    placeholder="e.g., 7019344158 or priya.sharma@gmail.com"
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="lt-topic">What can we help with?</label>
                <select id="lt-topic" name="topic" className="form-control">
                  <option>Custom Printing (Own Logo / Design)</option>
                  <option>Custom Design + Printing by LAM</option>
                  <option>Ready-Made Collections</option>
                  <option>DTF / Vinyl / Sublimation / Screen / Acrylic Laser</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="lt-msg">Message</label>
                <textarea
                  id="lt-msg"
                  name="message"
                  className="form-control"
                  placeholder="Share what garments, quantities, or ideas you have in mind..."
                  required
                />
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.75rem",
                  flexWrap: "wrap",
                }}
              >
                <a href={`tel:${cleanPhone}`} className="btn btn-outline btn-sm">
                  Call {site.phone}
                </a>
                <button type="submit" className="btn btn-accent btn-sm" disabled={submitting}>
                  {submitting ? "Sending..." : "Send Message"}
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>
    </>
  );
}

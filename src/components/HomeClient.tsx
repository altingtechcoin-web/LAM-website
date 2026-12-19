"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { Product, SitePayload } from "@/lib/types";
import { GarmentVisual } from "./GarmentVisual";
import { Modal } from "./Modal";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

interface HomeClientProps {
  initialData: SitePayload;
}

export function HomeClient({ initialData }: HomeClientProps) {
  const { currency, site, colors, products, printMethods } = initialData;

  const [activeTab, setActiveTab] = useState<"home" | "collections" | "customise">("home");
  const [heroColor, setHeroColor] = useState<string>(products[0]?.colors[0] || "#EFECE4");

  // Collections state
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    products.forEach((p) => {
      map[p.id] = p.colors[0] || "#EFECE4";
    });
    return map;
  });
  const [readyOrderProduct, setReadyOrderProduct] = useState<Product | null>(null);
  const [readyOrderConfirmation, setReadyOrderConfirmation] = useState<string | null>(null);
  const [readyOrderSubmitting, setReadyOrderSubmitting] = useState(false);

  // Customise state
  const [designMode, setDesignMode] = useState<"upload" | "design">("upload");
  const [studioProductId, setStudioProductId] = useState<string>(products[0]?.id || "");
  const [studioColor, setStudioColor] = useState<string>(products[0]?.colors[0] || "#EFECE4");
  const [studioMethodId, setStudioMethodId] = useState<string>(printMethods[0]?.id || "dtf");
  const [placement, setPlacement] = useState<"left-chest" | "center-chest" | "full-back" | "sleeve">("left-chest");
  const [sizeQty, setSizeQty] = useState<Record<string, number>>({ S: 3, M: 5, L: 4, XL: 2, "2XL": 1 });
  const [artworkPreviewUrl, setArtworkPreviewUrl] = useState<string>("");
  const [artworkCloudUrl, setArtworkCloudUrl] = useState<string>("");
  const [artworkFileName, setArtworkFileName] = useState<string>("");
  const [uploadingArtwork, setUploadingArtwork] = useState(false);

  const [customModal, setCustomModal] = useState<{ title: string; html: React.ReactNode } | null>(null);
  const [submittingCustom, setSubmittingCustom] = useState(false);

  // Scroll-spy + scroll reveals
  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>("[data-spy-section]");
    const spyObserver =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const id = entry.target.getAttribute("data-spy-section");
                if (id === "home" || id === "collections" || id === "customise") {
                  setActiveTab(id);
                }
              });
            },
            { rootMargin: "-35% 0px -50% 0px", threshold: 0.01 }
          )
        : null;

    sections.forEach((sec) => spyObserver?.observe(sec));

    const reveals = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      reveals.forEach((el) => el.classList.add("is-revealed"));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
      );
      reveals.forEach((el) => revealObserver.observe(el));
      return () => {
        spyObserver?.disconnect();
        revealObserver.disconnect();
      };
    }

    return () => spyObserver?.disconnect();
  }, []);

  const firstProduct = products[0] || null;
  const heroColors = firstProduct?.colors?.length ? firstProduct.colors : ["#EFECE4", "#1E1D1B", "#9E4F34", "#2A3B32"];

  const filteredProducts = useMemo(() => {
    if (activeCategory === "All") return products;
    return products.filter((p) => p.category === activeCategory);
  }, [activeCategory, products]);

  const studioProduct = useMemo(
    () => products.find((p) => p.id === studioProductId) || products[0],
    [products, studioProductId]
  );

  const studioMethod = useMemo(
    () => printMethods.find((m) => m.id === studioMethodId) || printMethods[0],
    [printMethods, studioMethodId]
  );

  const totalUnits = useMemo(
    () => Object.values(sizeQty).reduce((acc, val) => acc + Math.max(0, Number(val) || 0), 0),
    [sizeQty]
  );

  const estimatedTotal = useMemo(() => {
    if (!studioProduct || !studioMethod) return 0;
    const discount = totalUnits >= 100 ? 0.85 : totalUnits >= 50 ? 0.9 : totalUnits >= 25 ? 0.95 : 1;
    const unitCost = (studioProduct.customBasePrice + studioMethod.surcharge) * discount;
    const designFee = designMode === "design" ? Number(site.designServiceFee) || 0 : 0;
    return Math.round(totalUnits * unitCost + designFee);
  }, [studioProduct, studioMethod, totalUnits, designMode, site.designServiceFee]);

  function selectStudioGarment(pid: string, preferredColor?: string) {
    const prod = products.find((p) => p.id === pid) || products[0];
    if (!prod) return;
    setStudioProductId(prod.id);
    if (preferredColor && prod.colors.includes(preferredColor)) {
      setStudioColor(preferredColor);
    } else {
      setStudioColor(prod.colors[0] || "#EFECE4");
    }
  }

  function jumpToCustomise(mode?: "upload" | "design", pid?: string, color?: string) {
    if (mode) setDesignMode(mode);
    if (pid) selectStudioGarment(pid, color);
    document.getElementById("customise")?.scrollIntoView({ behavior: "smooth" });
  }

  async function handleArtworkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setArtworkFileName(file.name);

    // Local preview right away
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === "string") {
        setArtworkPreviewUrl(ev.target.result);
      }
    };
    reader.readAsDataURL(file);

    // Try uploading to Cloudinary via server API
    setUploadingArtwork(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("scope", "artwork");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (res.ok) {
        const json = (await res.json()) as { url?: string };
        if (json.url) setArtworkCloudUrl(json.url);
      }
    } catch {
      // Keep local preview if Cloudinary is not yet configured
    } finally {
      setUploadingArtwork(false);
    }
  }

  async function handleReadyOrderSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!readyOrderProduct) return;
    setReadyOrderSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const size = String(fd.get("size") || "M");
    const qty = Number(fd.get("qty") || 1);
    const email = String(fd.get("email") || "").trim();
    const colorHex = selectedColors[readyOrderProduct.id] || readyOrderProduct.colors[0];
    const colorName = colors.find((c) => c.hex === colorHex)?.name || colorHex;

    try {
      await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "ready-made",
          customerName: email,
          contact: email,
          garment: readyOrderProduct.name,
          quantity: qty,
          method: "Ready-Made",
          designOption: "Ready-Made",
          details: { sku: readyOrderProduct.sku, size, color: colorName },
        }),
      });
      setReadyOrderConfirmation(
        `${qty} × Size ${size} (${colorName}) — confirmation queued for ${email}.`
      );
    } finally {
      setReadyOrderSubmitting(false);
    }
  }

  async function handleCustomOrderSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!studioProduct || !studioMethod) return;

    if (totalUnits < studioProduct.minCustomQty) {
      setCustomModal({
        title: "Minimum Custom Quantity",
        html: (
          <>
            <p style={{ marginTop: 0, color: "var(--ink-muted)" }}>
              The <strong>{studioProduct.name}</strong> has a minimum custom run of{" "}
              <strong>{studioProduct.minCustomQty} units</strong> (you currently selected {totalUnits}).
            </p>
            <p style={{ fontSize: "0.95rem", color: "var(--ink-muted)" }}>
              Please adjust your size breakdown, or use the{" "}
              <a
                href="#collections"
                onClick={() => setCustomModal(null)}
                style={{ textDecoration: "underline", color: "var(--accent)" }}
              >
                Collections
              </a>{" "}
              section for single-unit ready-made orders.
            </p>
            <div style={{ textAlign: "right", marginTop: "1rem" }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setCustomModal(null)}>
                Update Sizes
              </button>
            </div>
          </>
        ),
      });
      return;
    }

    setSubmittingCustom(true);
    const fd = new FormData(e.currentTarget);
    const custName = String(fd.get("custName") || "").trim();
    const custEmail = String(fd.get("custEmail") || "").trim();
    const uploadNotes = String(fd.get("uploadNotes") || "").trim();
    const designStyle = String(fd.get("designStyle") || "");
    const designText = String(fd.get("designText") || "").trim();
    const designBrief = String(fd.get("designBrief") || "").trim();

    const colorName = colors.find((c) => c.hex === studioColor)?.name || studioColor;
    const modeLabel =
      designMode === "upload" ? "Client-supplied artwork" : `LAM Studio Design (${designStyle})`;

    try {
      await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "custom-order",
          customerName: custName,
          contact: custEmail,
          garment: studioProduct.name,
          quantity: totalUnits,
          method: studioMethod.name,
          designOption: modeLabel,
          artworkUrl: artworkCloudUrl || "",
          details: {
            color: colorName,
            placement,
            sizes: sizeQty,
            estimatedTotal: `${currency}${estimatedTotal}`,
            uploadNotes,
            designStyle,
            designText,
            designBrief,
          },
        }),
      });

      setCustomModal({
        title: "Custom Proof & Order Request Received",
        html: (
          <>
            <div className="notice-banner" style={{ marginBottom: "1rem" }}>
              Thank you, <strong>{custName}</strong>. Your custom specification has been logged and our team will
              email a digital placement proof to <strong>{custEmail}</strong>.
            </div>
            <div className="summary-box">
              <div className="summary-row">
                <span>Design Path</span>
                <strong>{modeLabel}</strong>
              </div>
              <div className="summary-row">
                <span>Garment</span>
                <strong>
                  {studioProduct.name} ({colorName})
                </strong>
              </div>
              <div className="summary-row">
                <span>Print &amp; Placement</span>
                <strong>
                  {studioMethod.name} · {placement.replace("-", " ")}
                </strong>
              </div>
              <div className="summary-row">
                <span>Total Quantity</span>
                <strong>{totalUnits} units</strong>
              </div>
              <div className="summary-row total">
                <span>Estimated Quote</span>
                <strong>
                  {currency}
                  {estimatedTotal}
                </strong>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setCustomModal(null)}>
                Close
              </button>
            </div>
          </>
        ),
      });
    } finally {
      setSubmittingCustom(false);
    }
  }

  const studioColorName = colors.find((c) => c.hex === studioColor)?.name || "Custom";

  return (
    <>
      <SiteHeader site={site} printMethods={printMethods} activeTab={activeTab} isHomePage />

      <main>
        {/* ==============================================================
            TAB 1: HOME
            ============================================================== */}
        <section id="home" className="hero" data-spy-section="home">
          <div className="container hero-grid">
            <div>
              <span className="eyebrow">{site.heroEyebrow}</span>
              <h1 className="display-xl" style={{ marginTop: "0.6rem" }}>
                {site.heroTitle}
              </h1>
              <p className="lead" style={{ marginTop: "1.1rem" }}>
                {site.heroSubtitle}
              </p>
              <div className="hero-actions">
                <a href="#collections" className="btn btn-primary">
                  {site.heroPrimaryCta}
                </a>
                <a href="#customise" className="btn btn-accent">
                  {site.heroSecondaryCta}
                </a>
              </div>

              <div className="hero-metrics">
                <div className="hero-metric">
                  <strong>{site.metric1Value}</strong>
                  <span>{site.metric1Label}</span>
                </div>
                <div className="hero-metric">
                  <strong>{site.metric2Value}</strong>
                  <span>{site.metric2Label}</span>
                </div>
                <div className="hero-metric">
                  <strong>{site.metric3Value}</strong>
                  <span>{site.metric3Label}</span>
                </div>
              </div>
            </div>

            <div className="hero-showcase" data-reveal="scale">
              <div className="hero-showcase__canvas">
                <span className="hero-showcase__badge">
                  {firstProduct ? `${firstProduct.name} · ${firstProduct.gsm}` : "Atelier Heavyweight Tee · 260 GSM"}
                </span>
                <div className="garment-float">
                  <GarmentVisual product={firstProduct} fillHex={heroColor} />
                </div>
              </div>
              <div className="hero-showcase__caption">
                <span>Available ready-made or custom printed</span>
                <div style={{ display: "flex", gap: "0.45rem" }} aria-label="Preview colours">
                  {heroColors.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={`swatch${heroColor === hex ? " active" : ""}`}
                      style={{ background: hex }}
                      onClick={() => setHeroColor(hex)}
                      aria-label={`Select colour ${hex}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Core Offerings */}
          <div
            className="container"
            style={{ marginTop: "3.5rem", paddingTop: "3rem", borderTop: "1px solid var(--border)" }}
          >
            <div className="section-header">
              <div>
                <span className="eyebrow">{site.howEyebrow}</span>
                <h2 className="display-lg" style={{ marginTop: "0.4rem" }}>
                  {site.howTitle}
                </h2>
              </div>
              <p className="lead" style={{ margin: 0, maxWidth: "46ch" }}>
                {site.howSubtitle}
              </p>
            </div>

            <div className="grid-2">
              <article className="pillar-card" data-reveal>
                <div>
                  <span className="pillar-num">01</span>
                  <h3>{site.pillar1Title}</h3>
                  <p>{site.pillar1Desc}</p>
                </div>
                <a href="#collections" className="btn btn-primary btn-sm">
                  {site.pillar1Cta}
                </a>
              </article>

              <article className="pillar-card" data-reveal>
                <div>
                  <span className="pillar-num">02</span>
                  <h3>{site.pillar2Title}</h3>
                  <p>{site.pillar2Desc}</p>
                </div>
                <a href="#customise" className="btn btn-accent btn-sm">
                  {site.pillar2Cta}
                </a>
              </article>
            </div>
          </div>

          {/* Custom Printing Overview (Option A & Option B) */}
          <div
            className="container"
            style={{ marginTop: "3.5rem", paddingTop: "3rem", borderTop: "1px solid var(--border)" }}
          >
            <div className="section-header">
              <div>
                <span className="eyebrow">{site.customSectionEyebrow}</span>
                <h2 className="display-lg" style={{ marginTop: "0.4rem" }}>
                  {site.customSectionTitle}
                </h2>
              </div>
              <a href="#customise" className="btn btn-accent">
                Customise Your Clothing
              </a>
            </div>

            <div className="grid-2">
              <div className="card" data-reveal>
                <span className="eyebrow">{site.optionAEyebrow}</span>
                <h3 className="display-md" style={{ margin: "0.5rem 0 0.65rem" }}>
                  {site.optionATitle}
                </h3>
                <p style={{ color: "var(--ink-muted)", marginTop: 0 }}>{site.optionADesc}</p>
                <ul style={{ color: "var(--ink-muted)", paddingLeft: "1.1rem", margin: "1rem 0 1.35rem" }}>
                  {site.optionABullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => jumpToCustomise("upload")}
                >
                  {site.optionACta}
                </button>
              </div>

              <div className="card" data-reveal>
                <span className="eyebrow">{site.optionBEyebrow}</span>
                <h3 className="display-md" style={{ margin: "0.5rem 0 0.65rem" }}>
                  {site.optionBTitle}
                </h3>
                <p style={{ color: "var(--ink-muted)", marginTop: 0 }}>{site.optionBDesc}</p>
                <ul style={{ color: "var(--ink-muted)", paddingLeft: "1.1rem", margin: "1rem 0 1.35rem" }}>
                  {site.optionBBullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() => jumpToCustomise("design")}
                >
                  {site.optionBCta}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ==============================================================
            TAB 2: COLLECTIONS
            ============================================================== */}
        <section id="collections" className="section surface-band" data-spy-section="collections">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">{site.collectionsEyebrow}</span>
                <h2 className="display-lg" style={{ marginTop: "0.4rem" }}>
                  {site.collectionsTitle}
                </h2>
                <p className="lead" style={{ marginTop: "0.65rem" }}>
                  {site.collectionsSubtitle}
                </p>
              </div>
            </div>

            <div className="filter-bar" role="tablist" aria-label="Filter collections">
              {["All", "Tees", "Hoodies & Fleece", "Workwear & Polos", "Accessories"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-pill${activeCategory === cat ? " active" : ""}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat === "All" ? "All Silhouettes" : cat}
                </button>
              ))}
            </div>

            <div className="grid-3">
              {filteredProducts.map((p, idx) => {
                const activeHex = selectedColors[p.id] || p.colors[0] || "#EFECE4";
                return (
                  <article
                    key={p.id}
                    id={p.id}
                    className="product-card fade-in-item"
                    style={{ animationDelay: `${idx * 45}ms` }}
                  >
                    <div className="product-visual">
                      <span className="product-tag">{p.badge}</span>
                      <div>
                        <GarmentVisual product={p} fillHex={activeHex} />
                      </div>
                    </div>
                    <div className="product-body">
                      <div className="product-top">
                        <h3 className="product-title">{p.name}</h3>
                        <span className="product-price">
                          {currency}
                          {p.readyPrice}
                        </span>
                      </div>
                      <p className="product-meta">
                        {p.sku} · {p.gsm} · {p.fit}
                      </p>
                      <p style={{ fontSize: "0.95rem", color: "var(--ink-muted)", margin: 0 }}>{p.description}</p>
                      <div className="swatch-row">
                        {p.colors.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            className={`swatch${hex === activeHex ? " active" : ""}`}
                            style={{ background: hex }}
                            onClick={() => setSelectedColors((prev) => ({ ...prev, [p.id]: hex }))}
                            aria-label={`Select colour ${hex}`}
                          />
                        ))}
                      </div>
                      <div className="product-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setReadyOrderConfirmation(null);
                            setReadyOrderProduct(p);
                          }}
                        >
                          Order Ready-Made
                        </button>
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => jumpToCustomise(undefined, p.id, activeHex)}
                        >
                          Customise Your Clothing
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==============================================================
            TAB 3: CUSTOMISE
            ============================================================== */}
        <section id="customise" className="section" data-spy-section="customise">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">{site.customiseEyebrow}</span>
                <h2 className="display-lg" style={{ marginTop: "0.4rem" }}>
                  {site.customiseTitle}
                </h2>
                <p className="lead" style={{ marginTop: "0.6rem" }}>
                  {site.customiseSubtitle}
                </p>
              </div>
            </div>

            {studioProduct ? (
              <div className="studio-layout">
                <aside className="mockup-stage" aria-label="Live Garment Preview">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "0.9rem",
                    }}
                  >
                    <div>
                      <strong>{studioProduct.name}</strong>
                      <div style={{ fontSize: "0.9rem", color: "var(--ink-muted)" }}>
                        {studioProduct.gsm} · {studioColorName}
                      </div>
                    </div>
                    <span className="product-tag" style={{ position: "static" }}>
                      {designMode === "upload" ? "Own Artwork" : "LAM Designed"}
                    </span>
                  </div>

                  <div className="mockup-canvas">
                    <div className="mockup-garment-wrap">
                      <GarmentVisual product={studioProduct} fillHex={studioColor} />
                      <div className={`mockup-artwork-overlay pos-${placement}`}>
                        {designMode === "upload" && artworkPreviewUrl ? (
                          <img src={artworkPreviewUrl} alt="Uploaded artwork preview" />
                        ) : (
                          <div className="mockup-design-tag">
                            {designMode === "design" ? "LAM Design" : "Your Logo"}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: "1rem" }}>
                    <div style={{ fontSize: "0.9rem", fontWeight: 600, marginBottom: "0.45rem" }}>Garment Colour</div>
                    <div className="swatch-row">
                      {studioProduct.colors.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className={`swatch${hex === studioColor ? " active" : ""}`}
                          style={{ background: hex }}
                          onClick={() => setStudioColor(hex)}
                          aria-label={`Select colour ${hex}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="summary-box" style={{ marginBottom: 0 }}>
                    <div className="summary-row">
                      <span>Print Method</span>
                      <strong>{studioMethod?.name}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Placement</span>
                      <strong>{placement.replace("-", " ")}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Total Units</span>
                      <strong>{totalUnits} pcs</strong>
                    </div>
                    <div className="summary-row total">
                      <span>Estimated Total</span>
                      <strong>
                        {currency}
                        {estimatedTotal}
                        {designMode === "design" && Number(site.designServiceFee) > 0 ? " (incl. studio design)" : ""}
                      </strong>
                    </div>
                  </div>
                  <p style={{ fontSize: "0.86rem", color: "var(--ink-subtle)", margin: "0.6rem 0 0" }}>
                    Volume discounts apply automatically at 25+, 50+, and 100+ units. Final proof sent before printing.
                  </p>
                </aside>

                <form className="form-panel" onSubmit={handleCustomOrderSubmit}>
                  <h3 className="display-md" style={{ marginBottom: "0.9rem" }}>
                    1. Choose how you want to design
                  </h3>

                  <div className="mode-tabs" role="radiogroup" aria-label="Design source">
                    <button
                      type="button"
                      className={`mode-tab${designMode === "upload" ? " active" : ""}`}
                      onClick={() => setDesignMode("upload")}
                    >
                      <strong>A. Provide Your Own Logo / Design</strong>
                      <span>Upload print-ready artwork or logos to place on sourced LAM garments.</span>
                    </button>
                    <button
                      type="button"
                      className={`mode-tab${designMode === "design" ? " active" : ""}`}
                      onClick={() => setDesignMode("design")}
                    >
                      <strong>B. Ask LAM to Design &amp; Print</strong>
                      <span>Share your brief and let LAM&apos;s studio create original artwork for your run.</span>
                    </button>
                  </div>

                  {designMode === "upload" ? (
                    <div className="fade-in-item">
                      <div className="form-group">
                        <label htmlFor="artwork-file">Upload Logo or Design File (PNG, JPG, SVG)</label>
                        <label className="upload-box" htmlFor="artwork-file">
                          <strong style={{ display: "block" }}>
                            {uploadingArtwork ? "Uploading to Cloudinary..." : "Click to upload artwork for live preview"}
                          </strong>
                          <span style={{ fontSize: "0.9rem", color: "var(--ink-muted)" }}>
                            {artworkFileName
                              ? `Uploaded: ${artworkFileName}`
                              : "Recommended: transparent PNG or vector SVG"}
                          </span>
                          <input
                            id="artwork-file"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleArtworkUpload}
                          />
                        </label>
                      </div>
                      <div className="form-group">
                        <label htmlFor="upload-notes">Artwork Notes (Pantone codes, exact dimensions)</label>
                        <input
                          id="upload-notes"
                          name="uploadNotes"
                          type="text"
                          className="form-control"
                          placeholder="e.g., Print white ink on Obsidian, 9cm wide on left chest"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="fade-in-item">
                      <div className="notice-banner" style={{ marginBottom: "1rem" }}>
                        <strong>LAM Studio Design Service:</strong> Tell us what you envision. Our designers send 2
                        concept mockups within 48 hours before any printing starts.
                      </div>
                      <div className="form-grid">
                        <div className="form-group">
                          <label htmlFor="design-style">Visual Direction</label>
                          <select id="design-style" name="designStyle" className="form-control">
                            <option>Minimalist Typography</option>
                            <option>Heritage Crest / Emblem</option>
                            <option>Bold Editorial Graphic</option>
                            <option>Clean Team / Event Style</option>
                          </select>
                        </div>
                        <div className="form-group">
                          <label htmlFor="design-text">Text / Brand Name to Feature</label>
                          <input
                            id="design-text"
                            name="designText"
                            type="text"
                            className="form-control"
                            placeholder="e.g., Malabar Roasters · Est. 2024"
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label htmlFor="design-brief">Describe Your Design Idea &amp; Colours</label>
                        <textarea
                          id="design-brief"
                          name="designBrief"
                          className="form-control"
                          placeholder="Tell us about your brand vibe, symbols, colour preferences, or reference links..."
                        />
                      </div>
                    </div>
                  )}

                  <hr style={{ border: "none", borderTop: "1px solid var(--border)", margin: "1.35rem 0" }} />

                  <h3 className="display-md" style={{ marginBottom: "0.9rem" }}>
                    2. Garment, Print Method &amp; Placement
                  </h3>

                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="garment-select">Sourced Garment</label>
                      <select
                        id="garment-select"
                        className="form-control"
                        value={studioProduct.id}
                        onChange={(e) => selectStudioGarment(e.target.value)}
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.gsm} · from {currency}
                            {p.customBasePrice})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="method-select">Print / Cutting Method</label>
                      <select
                        id="method-select"
                        className="form-control"
                        value={studioMethod?.id || ""}
                        onChange={(e) => setStudioMethodId(e.target.value)}
                      >
                        {printMethods.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} (+{currency}
                            {m.surcharge}/unit)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="placement-select">Print Placement</label>
                    <select
                      id="placement-select"
                      className="form-control"
                      value={placement}
                      onChange={(e) => setPlacement(e.target.value as typeof placement)}
                    >
                      <option value="left-chest">Left Chest (Standard Crest / Logo)</option>
                      <option value="center-chest">Center Chest (Statement Graphic)</option>
                      <option value="full-back">Full Back Print</option>
                      <option value="sleeve">Sleeve Detail</option>
                    </select>
                  </div>

                  <hr style={{ border: "none", borderTop: "1px solid var(--border)", margin: "1.35rem 0" }} />

                  <h3 className="display-md" style={{ marginBottom: "0.65rem" }}>
                    3. Size Breakdown &amp; Contact
                  </h3>
                  <p style={{ fontSize: "0.92rem", color: "var(--ink-muted)", marginTop: 0 }}>
                    Minimum custom run for <strong>{studioProduct.minCustomQty}</strong> units (you can mix sizes).
                  </p>

                  <div className="size-matrix" style={{ marginBottom: "1.15rem" }}>
                    {["S", "M", "L", "XL", "2XL"].map((sz) => (
                      <div key={sz} className="size-cell">
                        <span>{sz}</span>
                        <input
                          type="number"
                          min={0}
                          value={sizeQty[sz]}
                          onChange={(e) =>
                            setSizeQty((prev) => ({ ...prev, [sz]: Math.max(0, Number(e.target.value) || 0) }))
                          }
                        />
                      </div>
                    ))}
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="cust-name">Your Name / Brand</label>
                      <input
                        id="cust-name"
                        name="custName"
                        type="text"
                        className="form-control"
                        placeholder="Rohan Verma / Craft India"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="cust-email">Email Address</label>
                      <input
                        id="cust-email"
                        name="custEmail"
                        type="email"
                        className="form-control"
                        placeholder="rohan@studioindia.in"
                        required
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "0.75rem",
                      justifyContent: "flex-end",
                      alignItems: "center",
                      marginTop: "0.5rem",
                    }}
                  >
                    <button type="submit" className="btn btn-accent" disabled={submittingCustom}>
                      {submittingCustom ? "Submitting..." : "Submit Custom Order & Proof Request"}
                    </button>
                  </div>
                </form>
              </div>
            ) : null}
          </div>
        </section>
      </main>

      <SiteFooter site={site} printMethods={printMethods} showAdminButton />

      {/* Ready-Made Order Modal */}
      <Modal
        open={Boolean(readyOrderProduct)}
        title={readyOrderProduct ? `Ready-Made Order — ${readyOrderProduct.name}` : ""}
        onClose={() => {
          setReadyOrderProduct(null);
          setReadyOrderConfirmation(null);
        }}
      >
        {readyOrderProduct ? (
          readyOrderConfirmation ? (
            <>
              <div className="notice-banner">
                <strong>Request saved for {readyOrderProduct.name}</strong>
                <br />
                {readyOrderConfirmation}
              </div>
              <div style={{ textAlign: "right", marginTop: "1rem" }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setReadyOrderProduct(null);
                    setReadyOrderConfirmation(null);
                  }}
                >
                  Done
                </button>
              </div>
            </>
          ) : (
            <>
              <p style={{ color: "var(--ink-muted)", marginTop: 0 }}>
                {readyOrderProduct.fabric} · {readyOrderProduct.gsm} · {readyOrderProduct.fit}
              </p>
              <div className="summary-box">
                <div className="summary-row">
                  <span>SKU</span>
                  <strong>{readyOrderProduct.sku}</strong>
                </div>
                <div className="summary-row">
                  <span>Colour</span>
                  <strong>
                    {colors.find((c) => c.hex === selectedColors[readyOrderProduct.id])?.name || "Selected"}
                  </strong>
                </div>
                <div className="summary-row">
                  <span>Ready-Made Price</span>
                  <strong>
                    {currency}
                    {readyOrderProduct.readyPrice} / unit
                  </strong>
                </div>
              </div>
              <form onSubmit={handleReadyOrderSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="ro-size">Size</label>
                    <select id="ro-size" name="size" className="form-control" defaultValue="M">
                      <option>S</option>
                      <option>M</option>
                      <option>L</option>
                      <option>XL</option>
                      <option>2XL</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="ro-qty">Quantity</label>
                    <input id="ro-qty" name="qty" type="number" min={1} defaultValue={1} className="form-control" required />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="ro-email">Email for Order Confirmation</label>
                  <input
                    id="ro-email"
                    name="email"
                    type="email"
                    placeholder="priya.sharma@gmail.com"
                    className="form-control"
                    required
                  />
                </div>
                <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      const pid = readyOrderProduct.id;
                      setReadyOrderProduct(null);
                      jumpToCustomise(undefined, pid, selectedColors[pid]);
                    }}
                  >
                    Switch to Custom Print
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={readyOrderSubmitting}>
                    {readyOrderSubmitting ? "Saving..." : "Confirm Ready-Made Request"}
                  </button>
                </div>
              </form>
            </>
          )
        ) : null}
      </Modal>

      {/* Custom Order / Min Qty Modal */}
      <Modal open={Boolean(customModal)} title={customModal?.title || ""} onClose={() => setCustomModal(null)}>
        {customModal?.html}
      </Modal>
    </>
  );
}

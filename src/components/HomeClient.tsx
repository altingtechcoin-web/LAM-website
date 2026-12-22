"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Product, SitePayload } from "@/lib/types";
import { GarmentVisual } from "./GarmentVisual";
import { Modal } from "./Modal";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

interface HomeClientProps {
  initialData: SitePayload;
}

interface QuoteBagItem {
  key: string;
  productId: string;
  sku: string;
  name: string;
  gsm: string;
  colorName: string;
  colorHex: string;
  mode: "Bulk Blank" | "Custom Printed" | "Sample + Bulk";
  method: string;
  placement?: string;
  sizesSummary: string;
  quantity: number;
  unitEstimate: number;
}

type PlacementPreset = "left-chest" | "right-chest" | "center-chest" | "full-back" | "sleeve" | "custom";

const PLACEMENT_PRESETS: Record<
  Exclude<PlacementPreset, "custom">,
  { label: string; x: number; y: number; size: number }
> = {
  "left-chest": { label: "Left Side Chest", x: 38, y: 36, size: 54 },
  "right-chest": { label: "Wearer's Left / Right", x: 62, y: 36, size: 54 },
  "center-chest": { label: "Center Chest", x: 50, y: 42, size: 96 },
  "full-back": { label: "Full Back", x: 50, y: 44, size: 112 },
  sleeve: { label: "Sleeve", x: 19, y: 41, size: 38 },
};

function getTierMultiplier(qty: number): number {
  if (qty >= 100) return 0.85;
  if (qty >= 50) return 0.9;
  if (qty >= 25) return 0.95;
  return 1;
}

export function HomeClient({ initialData }: HomeClientProps) {
  const { currency, site, colors, products, printMethods } = initialData;

  const [activeTab, setActiveTab] = useState<"home" | "collections" | "customise">("home");
  const [heroColor, setHeroColor] = useState<string>(products[0]?.colors[0] || "#EFECE4");

  // Collections e-commerce state
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc" | "moq-asc">("featured");
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    products.forEach((p) => {
      map[p.id] = p.colors[0] || "#EFECE4";
    });
    return map;
  });

  // Product Quick View & Bulk Quote Modal state
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [qvQty, setQvQty] = useState<number>(25);
  const [qvMethod, setQvMethod] = useState<string>("Blank / Unprinted");
  const [qvSizeMix, setQvSizeMix] = useState<string>("Assorted (S–XL)");
  const [qvConfirmation, setQvConfirmation] = useState<string | null>(null);
  const [qvError, setQvError] = useState("");
  const [qvSubmitting, setQvSubmitting] = useState(false);

  // Quote Bag state (no buying/selling — pure bulk quote list)
  const [quoteBag, setQuoteBag] = useState<QuoteBagItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagSubmitting, setBagSubmitting] = useState(false);
  const [bagSubmittedRef, setBagSubmittedRef] = useState<string | null>(null);
  const [bagError, setBagError] = useState("");

  // Customise studio state
  const [designMode, setDesignMode] = useState<"upload" | "design">("upload");
  const [studioProductId, setStudioProductId] = useState<string>(products[0]?.id || "");
  const [studioColor, setStudioColor] = useState<string>(products[0]?.colors[0] || "#EFECE4");
  const [studioMethodId, setStudioMethodId] = useState<string>(printMethods[0]?.id || "dtf");
  const [placement, setPlacement] = useState<PlacementPreset>("left-chest");
  const [logoX, setLogoX] = useState<number>(PLACEMENT_PRESETS["left-chest"].x);
  const [logoY, setLogoY] = useState<number>(PLACEMENT_PRESETS["left-chest"].y);
  const [logoSize, setLogoSize] = useState<number>(PLACEMENT_PRESETS["left-chest"].size);
  const [logoText, setLogoText] = useState<string>("Your Logo");
  const [logoTone, setLogoTone] = useState<"light" | "dark" | "transparent">("light");
  const [editingLogoInline, setEditingLogoInline] = useState<boolean>(false);
  const [isDraggingLogo, setIsDraggingLogo] = useState<boolean>(false);
  const garmentWrapRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startLogoX: number;
    startLogoY: number;
    moved: boolean;
  } | null>(null);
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
  const heroColors = firstProduct?.colors?.length ? firstProduct.colors : ["#EFECE4", "#1E1D1B", "#2A3B32", "#4D5966"];

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const catMatch = activeCategory === "All" || p.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.gsm.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => a.customBasePrice - b.customBasePrice);
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => b.customBasePrice - a.customBasePrice);
    } else if (sortBy === "moq-asc") {
      sorted.sort((a, b) => a.minCustomQty - b.minCustomQty);
    }
    return sorted;
  }, [activeCategory, products, searchQuery, sortBy]);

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
    const discount = getTierMultiplier(totalUnits);
    const unitCost = (studioProduct.customBasePrice + studioMethod.surcharge) * discount;
    const designFee = designMode === "design" ? Number(site.designServiceFee) || 0 : 0;
    return Math.round(totalUnits * unitCost + designFee);
  }, [studioProduct, studioMethod, totalUnits, designMode, site.designServiceFee]);

  const bagTotalUnits = useMemo(() => quoteBag.reduce((acc, item) => acc + item.quantity, 0), [quoteBag]);
  const bagEstimatedValue = useMemo(
    () => quoteBag.reduce((acc, item) => acc + item.quantity * item.unitEstimate, 0),
    [quoteBag]
  );

  function getColorLabel(hex: string): string {
    return colors.find((c) => c.hex.toLowerCase() === hex.toLowerCase())?.name || hex;
  }

  function applyPlacementPreset(next: Exclude<PlacementPreset, "custom">) {
    setPlacement(next);
    setLogoX(PLACEMENT_PRESETS[next].x);
    setLogoY(PLACEMENT_PRESETS[next].y);
    setLogoSize(PLACEMENT_PRESETS[next].size);
  }

  function handleLogoPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (editingLogoInline) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startLogoX: logoX,
      startLogoY: logoY,
      moved: false,
    };
    setIsDraggingLogo(true);
  }

  function handleLogoPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragStateRef.current;
    const wrap = garmentWrapRef.current;
    if (!drag || !drag.active || !wrap) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (Math.hypot(dx, dy) > 4) {
      drag.moved = true;
    }
    if (!drag.moved) return;
    const rect = wrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nextX = Math.round(Math.min(84, Math.max(16, drag.startLogoX + (dx / rect.width) * 100)));
    const nextY = Math.round(Math.min(82, Math.max(16, drag.startLogoY + (dy / rect.height) * 100)));
    setLogoX(nextX);
    setLogoY(nextY);
    setPlacement("custom");
  }

  function handleLogoPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragStateRef.current;
    if (!drag) return;
    try {
      e.currentTarget.releasePointerCapture(drag.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
    const wasTap = !drag.moved;
    dragStateRef.current = null;
    setIsDraggingLogo(false);
    if (wasTap && !(designMode === "upload" && artworkPreviewUrl)) {
      setEditingLogoInline(true);
    }
  }

  function getPlacementDisplay(): string {
    if (placement === "custom") {
      return `Custom (${logoX}%, ${logoY}%)`;
    }
    return PLACEMENT_PRESETS[placement].label;
  }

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

  function openQuickView(prod: Product) {
    setQuickViewProduct(prod);
    setQvQty(Math.max(prod.minCustomQty, 25));
    setQvMethod("Blank / Unprinted");
    setQvSizeMix("Assorted (S–XL)");
    setQvConfirmation(null);
    setQvError("");
  }

  function addItemToQuoteBag(item: Omit<QuoteBagItem, "key">) {
    const key = `${item.productId}::${item.colorHex}::${item.method}::${item.placement || "none"}`;
    setQuoteBag((prev) => {
      const existingIdx = prev.findIndex((x) => x.key === key);
      if (existingIdx >= 0) {
        return prev.map((x, idx) =>
          idx === existingIdx
            ? {
                ...x,
                quantity: x.quantity + item.quantity,
                sizesSummary: item.sizesSummary,
                unitEstimate: item.unitEstimate,
              }
            : x
        );
      }
      return [...prev, { ...item, key }];
    });
  }

  function handleQuickAddToBag() {
    if (!quickViewProduct) return;
    const colorHex = selectedColors[quickViewProduct.id] || quickViewProduct.colors[0] || "#EFECE4";
    const matchedMethod = printMethods.find((m) => m.name === qvMethod);
    const surcharge = matchedMethod ? matchedMethod.surcharge : 0;
    const isBlank = qvMethod === "Blank / Unprinted";
    const base = isBlank && qvQty < quickViewProduct.minCustomQty ? quickViewProduct.readyPrice : quickViewProduct.customBasePrice;
    const unitEstimate = Math.round((base + surcharge) * getTierMultiplier(qvQty));

    addItemToQuoteBag({
      productId: quickViewProduct.id,
      sku: quickViewProduct.sku,
      name: quickViewProduct.name,
      gsm: quickViewProduct.gsm,
      colorName: getColorLabel(colorHex),
      colorHex,
      mode: matchedMethod ? "Custom Printed" : qvQty < quickViewProduct.minCustomQty ? "Sample + Bulk" : "Bulk Blank",
      method: qvMethod,
      sizesSummary: qvSizeMix,
      quantity: Math.max(1, qvQty),
      unitEstimate,
    });
    setQuickViewProduct(null);
    setBagSubmittedRef(null);
    setBagOpen(true);
  }

  function handleAddStudioRunToBag() {
    if (!studioProduct || !studioMethod) return;
    if (totalUnits < studioProduct.minCustomQty) {
      setCustomModal({
        title: "Minimum Bulk Run",
        html: (
          <>
            <p style={{ marginTop: 0, color: "var(--ink-muted)" }}>
              <strong>{studioProduct.name}</strong> has a minimum custom run of{" "}
              <strong>{studioProduct.minCustomQty} units</strong> (currently {totalUnits} pcs).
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

    const sizesSummary = Object.entries(sizeQty)
      .filter(([, count]) => count > 0)
      .map(([sz, count]) => `${sz}:${count}`)
      .join(", ");
    const unitEstimate = Math.round(
      (studioProduct.customBasePrice + studioMethod.surcharge) * getTierMultiplier(totalUnits)
    );

    addItemToQuoteBag({
      productId: studioProduct.id,
      sku: studioProduct.sku,
      name: studioProduct.name,
      gsm: studioProduct.gsm,
      colorName: getColorLabel(studioColor),
      colorHex: studioColor,
      mode: "Custom Printed",
      method: `${studioMethod.name} (${designMode === "upload" ? "Client Art" : "LAM Design"})`,
      placement: `${getPlacementDisplay()} · ${logoX}%×${logoY}% (${logoSize}px)`,
      sizesSummary,
      quantity: totalUnits,
      unitEstimate,
    });
    setBagSubmittedRef(null);
    setBagOpen(true);
  }

  async function handleArtworkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setArtworkFileName(file.name);
    setArtworkCloudUrl("");

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === "string") {
        setArtworkPreviewUrl(ev.target.result);
      }
    };
    reader.readAsDataURL(file);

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

  async function handleQuickQuoteSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!quickViewProduct) return;
    setQvError("");
    setQvSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const custName = String(fd.get("custName") || "").trim();
    const contact = String(fd.get("contact") || "").trim();
    const notes = String(fd.get("notes") || "").trim();
    const colorHex = selectedColors[quickViewProduct.id] || quickViewProduct.colors[0];
    const colorName = getColorLabel(colorHex);

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "quote",
          customerName: custName,
          contact,
          garment: quickViewProduct.name,
          quantity: qvQty,
          method: qvMethod,
          designOption: qvMethod === "Blank / Unprinted" ? "Blank / Sample Inquiry" : "Bulk Custom Quote",
          details: { sku: quickViewProduct.sku, sizeMix: qvSizeMix, color: colorName, notes },
        }),
      });
      const json = (await res.json()) as { inquiry?: { id: string }; error?: string };
      if (!res.ok) throw new Error(json.error || "Failed to log quote request.");
      setQvConfirmation(
        `Quote ${json.inquiry?.id || ""} logged for ${qvQty} × ${quickViewProduct.name} (${colorName}). Our studio will respond via ${contact}.`
      );
    } catch (err) {
      setQvError(err instanceof Error ? err.message : "Could not send quote request.");
    } finally {
      setQvSubmitting(false);
    }
  }

  async function handleSubmitQuoteBag(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!quoteBag.length) return;
    setBagError("");
    setBagSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const customerName = String(fd.get("bagName") || "").trim();
    const contact = String(fd.get("bagContact") || "").trim();
    const notes = String(fd.get("bagNotes") || "").trim();

    const garmentList = quoteBag.map((i) => `${i.quantity}× ${i.name} (${i.colorName})`).join(" | ");
    const methodsSummary = Array.from(new Set(quoteBag.map((i) => i.method))).join(", ");

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "quote",
          customerName,
          contact,
          garment: garmentList,
          quantity: bagTotalUnits,
          method: methodsSummary,
          designOption: "Multi-Item Bulk Quote Bag",
          details: {
            items: quoteBag.map((i) => ({
              sku: i.sku,
              name: i.name,
              color: i.colorName,
              qty: i.quantity,
              method: i.method,
              placement: i.placement || "N/A",
              sizes: i.sizesSummary,
              estUnit: `${currency}${i.unitEstimate}`,
            })),
            estimatedSubtotal: `${currency}${bagEstimatedValue}`,
            notes,
          },
        }),
      });
      const json = (await res.json()) as { inquiry?: { id: string }; error?: string };
      if (!res.ok) throw new Error(json.error || "Failed to submit bulk quote");
      setBagSubmittedRef(json.inquiry?.id || "LAM-BULK");
      setQuoteBag([]);
    } catch (err) {
      setBagError(err instanceof Error ? err.message : "Failed to submit bulk quote");
    } finally {
      setBagSubmitting(false);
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
              Please increase your size breakdown, or use{" "}
              <a
                href="#collections"
                onClick={() => setCustomModal(null)}
                style={{ textDecoration: "underline", color: "var(--ink)" }}
              >
                Collections
              </a>{" "}
              to request sample pieces.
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

    const colorName = getColorLabel(studioColor);
    const modeLabel =
      designMode === "upload" ? "Client-supplied artwork" : `LAM Studio Design (${designStyle})`;

    try {
      const res = await fetch("/api/inquiries", {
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
            placement: getPlacementDisplay(),
            logoText: artworkPreviewUrl ? "(Uploaded image)" : logoText.trim() || "Your Logo",
            logoPosition: `X:${logoX}% Y:${logoY}% · Size:${logoSize}px`,
            sizes: sizeQty,
            estimatedTotal: `${currency}${estimatedTotal}`,
            uploadNotes,
            designStyle,
            designText,
            designBrief,
          },
        }),
      });
      const json = (await res.json()) as { inquiry?: { id: string }; error?: string };
      if (!res.ok) throw new Error(json.error || "Could not submit quote request.");

      setCustomModal({
        title: "Bulk Proof & Quote Request Received",
        html: (
          <>
            <div className="notice-banner" style={{ marginBottom: "1rem" }}>
              Thank you, <strong>{custName}</strong>. Reference <strong>{json.inquiry?.id || "LAM"}</strong> has been
              logged and our team will email a formal quote &amp; digital placement proof to <strong>{custEmail}</strong>.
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
                  {studioMethod.name} · {getPlacementDisplay()}
                </strong>
              </div>
              <div className="summary-row">
                <span>Total Quantity</span>
                <strong>{totalUnits} units</strong>
              </div>
              <div className="summary-row total">
                <span>Estimated Bulk Quote</span>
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
    } catch (err) {
      setCustomModal({
        title: "Could Not Submit Request",
        html: (
          <>
            <div className="notice-banner" style={{ marginBottom: "1rem" }}>
              {err instanceof Error ? err.message : "Network error while saving your request."}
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

  const studioColorName = getColorLabel(studioColor);

  return (
    <>
      <SiteHeader site={site} printMethods={printMethods} activeTab={activeTab} isHomePage />

      <main>
        {/* ==============================================================
            TAB 1: HOME — E-COMMERCE BULK STOREFRONT HERO
            ============================================================== */}
        <section id="home" className="hero" data-spy-section="home">
          <div className="container hero-grid">
            <div>
              <div className="hero-mode-pill">Bulk Quote &amp; Custom Apparel Storefront · No Checkout</div>
              <span className="eyebrow" style={{ display: "block" }}>
                {site.heroEyebrow}
              </span>
              <h1 className="display-xl" style={{ marginTop: "0.45rem" }}>
                {site.heroTitle}
              </h1>
              <p className="lead" style={{ marginTop: "1rem" }}>
                {site.heroSubtitle}
              </p>
              <div className="hero-actions">
                <a href="#collections" className="btn btn-primary">
                  {site.heroPrimaryCta}
                </a>
                <a href="#customise" className="btn btn-outline">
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
                {firstProduct ? (
                  <span className="hero-showcase__price-chip">
                    Bulk from {currency}
                    {firstProduct.customBasePrice}/pc
                  </span>
                ) : null}
              </div>

              <div className="hero-showcase__caption">
                <span>Colourway: {getColorLabel(heroColor)}</span>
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

              {firstProduct ? (
                <div className="hero-showcase__actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setSelectedColors((prev) => ({ ...prev, [firstProduct.id]: heroColor }));
                      openQuickView(firstProduct);
                    }}
                  >
                    Request Bulk Quote
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => jumpToCustomise(undefined, firstProduct.id, heroColor)}
                  >
                    Customise Garment
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {/* E-Commerce Category Navigation Strip */}
          <div className="ecom-category-strip" style={{ marginTop: "2.75rem" }}>
            <div className="container ecom-category-strip__inner">
              <div className="ecom-category-links" aria-label="Shop categories for bulk quote">
                {["All", "Tees", "Hoodies & Fleece", "Workwear & Polos", "Accessories"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`ecom-cat-chip${activeCategory === cat ? " active" : ""}`}
                    onClick={() => {
                      setActiveCategory(cat);
                      document.getElementById("collections")?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    {cat === "All" ? "All Blanks" : cat}
                  </button>
                ))}
              </div>
              <span className="ecom-capabilities-note">
                DTF · Vinyl · Sublimation · Screen Printing · Acrylic Laser Cutting
              </span>
            </div>
          </div>

          {/* Core Offerings */}
          <div className="container" style={{ marginTop: "3rem" }}>
            <div className="section-header">
              <div>
                <span className="eyebrow">{site.howEyebrow}</span>
                <h2 className="display-lg" style={{ marginTop: "0.35rem" }}>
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
                  <span className="pillar-num">01 · READY-MADE &amp; BLANK CATALOG</span>
                  <h3>{site.pillar1Title}</h3>
                  <p>{site.pillar1Desc}</p>
                </div>
                <a href="#collections" className="btn btn-outline btn-sm">
                  {site.pillar1Cta}
                </a>
              </article>

              <article className="pillar-card" data-reveal>
                <div>
                  <span className="pillar-num">02 · BULK CUSTOM PRINTING</span>
                  <h3>{site.pillar2Title}</h3>
                  <p>{site.pillar2Desc}</p>
                </div>
                <a href="#customise" className="btn btn-primary btn-sm">
                  {site.pillar2Cta}
                </a>
              </article>
            </div>
          </div>

          {/* Custom Printing Overview (Option A & Option B) */}
          <div
            className="container"
            style={{ marginTop: "3.25rem", paddingTop: "2.75rem", borderTop: "1px solid var(--border)" }}
          >
            <div className="section-header">
              <div>
                <span className="eyebrow">{site.customSectionEyebrow}</span>
                <h2 className="display-lg" style={{ marginTop: "0.35rem" }}>
                  {site.customSectionTitle}
                </h2>
              </div>
              <a href="#customise" className="btn btn-primary btn-sm">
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
                  className="btn btn-primary btn-sm"
                  onClick={() => jumpToCustomise("design")}
                >
                  {site.optionBCta}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ==============================================================
            TAB 2: COLLECTIONS — E-COMMERCE BULK CATALOG
            ============================================================== */}
        <section id="collections" className="section surface-band" data-spy-section="collections">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">{site.collectionsEyebrow}</span>
                <h2 className="display-lg" style={{ marginTop: "0.35rem" }}>
                  {site.collectionsTitle}
                </h2>
                <p className="lead" style={{ marginTop: "0.6rem" }}>
                  {site.collectionsSubtitle}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setBagSubmittedRef(null);
                  setBagOpen(true);
                }}
              >
                Quote Bag ({quoteBag.length} · {bagTotalUnits} pcs)
              </button>
            </div>

            <div className="ecom-toolbar">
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

              <div className="ecom-toolbar__controls">
                <input
                  type="search"
                  className="ecom-search-input"
                  placeholder="Search SKU, garment, GSM..."
                  aria-label="Search garments"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <select
                  className="ecom-sort-select"
                  aria-label="Sort garments"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Bulk Price: Low to High</option>
                  <option value="price-desc">Bulk Price: High to Low</option>
                  <option value="moq-asc">MOQ: Lowest First</option>
                </select>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="card" style={{ textAlign: "center", padding: "2.5rem" }}>
                <p style={{ color: "var(--ink-muted)", marginTop: 0 }}>
                  No garments matched your filter. Try clearing the search box or switching categories.
                </p>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setActiveCategory("All");
                    setSearchQuery("");
                  }}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid-3">
                {filteredProducts.map((p, idx) => {
                  const activeHex = selectedColors[p.id] || p.colors[0] || "#EFECE4";
                  return (
                    <article
                      key={p.id}
                      id={p.id}
                      className="product-card fade-in-item"
                      style={{ animationDelay: `${idx * 40}ms` }}
                    >
                      <div className="product-visual">
                        {p.badge ? <span className="product-tag">{p.badge}</span> : null}
                        <div>
                          <GarmentVisual product={p} fillHex={activeHex} />
                        </div>
                        <button
                          type="button"
                          className="product-quickview-btn"
                          onClick={() => openQuickView(p)}
                        >
                          Quick View
                        </button>
                      </div>

                      <div className="product-body">
                        <div className="product-kicker">
                          <span>
                            {p.category} · {p.gsm}
                          </span>
                          <span>
                            {p.sku} · MOQ {p.minCustomQty}+
                          </span>
                        </div>

                        <div className="product-top">
                          <h3 className="product-title">{p.name}</h3>
                          <div className="product-price-stack">
                            <span className="product-price">
                              From {currency}
                              {p.customBasePrice}/pc
                            </span>
                            <span className="product-price-sub">
                              Sample {currency}
                              {p.readyPrice}
                            </span>
                          </div>
                        </div>

                        <p className="product-meta">
                          {p.fabric} · {p.fit}
                        </p>
                        <p style={{ fontSize: "0.92rem", color: "var(--ink-muted)", margin: 0 }}>{p.description}</p>

                        <div className="swatch-row">
                          {p.colors.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              className={`swatch${hex === activeHex ? " active" : ""}`}
                              style={{ background: hex }}
                              onClick={() => setSelectedColors((prev) => ({ ...prev, [p.id]: hex }))}
                              aria-label={`Select colour ${getColorLabel(hex)}`}
                            />
                          ))}
                          <span style={{ fontSize: "0.82rem", color: "var(--ink-subtle)", marginLeft: "0.2rem" }}>
                            {getColorLabel(activeHex)}
                          </span>
                        </div>

                        <div className="product-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openQuickView(p)}
                          >
                            Add to Quote
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => jumpToCustomise(undefined, p.id, activeHex)}
                          >
                            Customise
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ==============================================================
            TAB 3: CUSTOMISE — BULK CUSTOM STUDIO
            ============================================================== */}
        <section id="customise" className="section" data-spy-section="customise">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow">{site.customiseEyebrow}</span>
                <h2 className="display-lg" style={{ marginTop: "0.35rem" }}>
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
                      <div style={{ fontSize: "0.88rem", color: "var(--ink-muted)" }}>
                        {studioProduct.sku} · {studioProduct.gsm} · {studioColorName}
                      </div>
                    </div>
                    <span className="product-tag" style={{ position: "static" }}>
                      {designMode === "upload" ? "Own Artwork" : "LAM Designed"}
                    </span>
                  </div>

                  <div className="mockup-canvas">
                    <div ref={garmentWrapRef} className="mockup-garment-wrap">
                      <GarmentVisual product={studioProduct} fillHex={studioColor} />
                      <div
                        className={`mockup-artwork-overlay${isDraggingLogo ? " is-dragging" : ""}`}
                        style={{
                          left: `${logoX}%`,
                          top: `${logoY}%`,
                          width: `${logoSize}px`,
                          height: `${logoSize}px`,
                        }}
                        onPointerDown={handleLogoPointerDown}
                        onPointerMove={handleLogoPointerMove}
                        onPointerUp={handleLogoPointerUp}
                        onPointerCancel={handleLogoPointerUp}
                        title="Drag anywhere on garment or click to edit logo text"
                      >
                        {designMode === "upload" && artworkPreviewUrl ? (
                          <img src={artworkPreviewUrl} alt="Uploaded artwork preview" />
                        ) : editingLogoInline ? (
                          <div className={`mockup-design-tag tone-${logoTone}`}>
                            <input
                              type="text"
                              autoFocus
                              maxLength={28}
                              className="mockup-inline-input"
                              aria-label="Edit logo text"
                              value={logoText}
                              onChange={(e) => setLogoText(e.target.value)}
                              onBlur={() => setEditingLogoInline(false)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  setEditingLogoInline(false);
                                }
                              }}
                            />
                          </div>
                        ) : (
                          <div className={`mockup-design-tag tone-${logoTone}`}>
                            {designMode === "design" && logoText === "Your Logo"
                              ? "LAM Design"
                              : logoText.trim() || "Your Logo"}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <p style={{ fontSize: "0.8rem", color: "var(--ink-muted)", margin: "0.55rem 0 0", textAlign: "center" }}>
                    Drag <strong>Your Logo</strong> anywhere on the garment (e.g. Left Side Chest), or click it to type
                    your brand text.
                  </p>

                  <div className="placement-pills" role="group" aria-label="Quick placement selector">
                    {(Object.keys(PLACEMENT_PRESETS) as Array<Exclude<PlacementPreset, "custom">>).map((key) => (
                      <button
                        key={key}
                        type="button"
                        className={`placement-pill${placement === key ? " active" : ""}`}
                        onClick={() => applyPlacementPreset(key)}
                      >
                        {PLACEMENT_PRESETS[key].label}
                      </button>
                    ))}
                  </div>

                  <div className="mockup-logo-controls">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "0.45rem",
                        marginBottom: "0.55rem",
                      }}
                    >
                      <strong style={{ fontSize: "0.84rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        Edit Your Logo &amp; Position
                      </strong>
                      <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                        <label
                          htmlFor="artwork-file-inline"
                          className="btn btn-outline btn-sm"
                          style={{ padding: "0.24rem 0.55rem", fontSize: "0.74rem", cursor: "pointer" }}
                        >
                          {artworkPreviewUrl ? "Change Image" : "Upload Logo"}
                          <input
                            id="artwork-file-inline"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              setDesignMode("upload");
                              handleArtworkUpload(e);
                            }}
                          />
                        </label>
                        {artworkPreviewUrl ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: "0.24rem 0.5rem", fontSize: "0.74rem" }}
                            onClick={() => {
                              setArtworkPreviewUrl("");
                              setArtworkCloudUrl("");
                              setArtworkFileName("");
                            }}
                          >
                            Use Text
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {!artworkPreviewUrl ? (
                      <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap" }}>
                        <input
                          type="text"
                          maxLength={28}
                          aria-label="Custom logo label text"
                          className="form-control"
                          style={{ flex: "1 1 150px", padding: "0.42rem 0.65rem", fontSize: "0.88rem" }}
                          value={logoText}
                          onChange={(e) => setLogoText(e.target.value)}
                          placeholder="Type your logo or brand name..."
                        />
                        <select
                          aria-label="Logo box style"
                          className="ecom-sort-select"
                          style={{ padding: "0.42rem 0.55rem", fontSize: "0.8rem" }}
                          value={logoTone}
                          onChange={(e) => setLogoTone(e.target.value as typeof logoTone)}
                        >
                          <option value="light">White Box</option>
                          <option value="dark">Black Ink</option>
                          <option value="transparent">Clear Box</option>
                        </select>
                      </div>
                    ) : null}

                    <div className="mockup-sliders-grid">
                      <div className="mockup-slider-field">
                        <label htmlFor="logo-x-slider">
                          <span>Left ↔ Right</span>
                          <span>{logoX}%</span>
                        </label>
                        <input
                          id="logo-x-slider"
                          type="range"
                          min={16}
                          max={84}
                          value={logoX}
                          onChange={(e) => {
                            setLogoX(Number(e.target.value));
                            setPlacement("custom");
                          }}
                        />
                      </div>
                      <div className="mockup-slider-field">
                        <label htmlFor="logo-y-slider">
                          <span>Top ↕ Bottom</span>
                          <span>{logoY}%</span>
                        </label>
                        <input
                          id="logo-y-slider"
                          type="range"
                          min={16}
                          max={82}
                          value={logoY}
                          onChange={(e) => {
                            setLogoY(Number(e.target.value));
                            setPlacement("custom");
                          }}
                        />
                      </div>
                      <div className="mockup-slider-field">
                        <label htmlFor="logo-size-slider">
                          <span>Size</span>
                          <span>{logoSize}px</span>
                        </label>
                        <input
                          id="logo-size-slider"
                          type="range"
                          min={32}
                          max={130}
                          value={logoSize}
                          onChange={(e) => setLogoSize(Number(e.target.value))}
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: "1rem" }}>
                    <div style={{ fontSize: "0.88rem", fontWeight: 600, marginBottom: "0.45rem" }}>Garment Colour</div>
                    <div className="swatch-row">
                      {studioProduct.colors.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className={`swatch${hex === studioColor ? " active" : ""}`}
                          style={{ background: hex }}
                          onClick={() => setStudioColor(hex)}
                          aria-label={`Select colour ${getColorLabel(hex)}`}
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
                      <strong>
                        {getPlacementDisplay()} ({logoSize}px)
                      </strong>
                    </div>
                    <div className="summary-row">
                      <span>Total Bulk Quantity</span>
                      <strong>{totalUnits} pcs</strong>
                    </div>
                    <div className="summary-row total">
                      <span>Estimated Quote</span>
                      <strong>
                        {currency}
                        {estimatedTotal}
                        {designMode === "design" && Number(site.designServiceFee) > 0 ? " (incl. studio design)" : ""}
                      </strong>
                    </div>
                  </div>
                  <p style={{ fontSize: "0.84rem", color: "var(--ink-subtle)", margin: "0.6rem 0 0" }}>
                    Bulk quote discount applies automatically at 25+ (5%), 50+ (10%), and 100+ (15%) units. Zero payment
                    taken online — quote &amp; proof emailed first.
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
                              ? artworkCloudUrl
                                ? `Uploaded to Cloudinary: ${artworkFileName}`
                                : `Preview ready: ${artworkFileName}`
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
                        concept mockups within 48 hours before any bulk printing starts.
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
                      onChange={(e) => {
                        const val = e.target.value as PlacementPreset;
                        if (val === "custom") {
                          setPlacement("custom");
                        } else {
                          applyPlacementPreset(val);
                        }
                      }}
                    >
                      <option value="left-chest">Left Side Chest (38%, 36%)</option>
                      <option value="right-chest">Wearer&apos;s Left / Right Chest (62%, 36%)</option>
                      <option value="center-chest">Center Chest (Statement Graphic)</option>
                      <option value="full-back">Full Back Print</option>
                      <option value="sleeve">Sleeve Detail</option>
                      <option value="custom">Custom Dragged Position ({logoX}%, {logoY}%)</option>
                    </select>
                  </div>

                  <hr style={{ border: "none", borderTop: "1px solid var(--border)", margin: "1.35rem 0" }} />

                  <h3 className="display-md" style={{ marginBottom: "0.65rem" }}>
                    3. Bulk Size Breakdown &amp; Quote Contact
                  </h3>
                  <p style={{ fontSize: "0.92rem", color: "var(--ink-muted)", marginTop: 0 }}>
                    Minimum bulk run: <strong>{studioProduct.minCustomQty} units</strong> (mix sizes freely).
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
                    <button type="button" className="btn btn-outline" onClick={handleAddStudioRunToBag}>
                      Add Run to Quote Bag
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={submittingCustom}>
                      {submittingCustom ? "Submitting..." : "Submit Custom Quote & Proof Request"}
                    </button>
                  </div>
                </form>
              </div>
            ) : null}
          </div>
        </section>

        {/* E-Commerce Bulk Process & Assurance Strip */}
        <section className="ecom-trust-strip" aria-label="LAM Bulk Quote Guarantees">
          <div className="container grid-4">
            <div className="ecom-trust-item">
              <strong>Quote Only — Zero Checkout</strong>
              <span>No online card payment. Review your formal bulk estimate before production.</span>
            </div>
            <div className="ecom-trust-item">
              <strong>Flexible 10+ Unit Runs</strong>
              <span>Mix sizes S–2XL cleanly across teams, events, and brand drops.</span>
            </div>
            <div className="ecom-trust-item">
              <strong>48h Digital Proofing</strong>
              <span>Every custom garment receives placement mockups prior to printing.</span>
            </div>
            <div className="ecom-trust-item">
              <strong>Direct Studio Line</strong>
              <span>Call or message {site.phone} for fabric swatches &amp; urgent runs.</span>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter site={site} printMethods={printMethods} showAdminButton />

      {/* Floating Quote Bag Trigger */}
      {quoteBag.length > 0 ? (
        <button
          type="button"
          className="quote-bag-float"
          onClick={() => {
            setBagSubmittedRef(null);
            setBagOpen(true);
          }}
        >
          <span>Quote Bag</span>
          <span className="quote-bag-count">
            {quoteBag.length} · {bagTotalUnits} pcs
          </span>
        </button>
      ) : null}

      {/* Product Quick View & Bulk Tier Quote Modal */}
      <Modal
        open={Boolean(quickViewProduct)}
        title={quickViewProduct ? `${quickViewProduct.name} — Bulk Specification` : ""}
        onClose={() => {
          setQuickViewProduct(null);
          setQvConfirmation(null);
        }}
      >
        {quickViewProduct ? (
          qvConfirmation ? (
            <>
              <div className="notice-banner" style={{ marginBottom: "1rem" }}>
                <strong>Bulk Quote Request Logged</strong>
                <br />
                {qvConfirmation}
              </div>
              <div style={{ textAlign: "right" }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setQuickViewProduct(null);
                    setQvConfirmation(null);
                  }}
                >
                  Done
                </button>
              </div>
            </>
          ) : (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(120px, 155px) 1fr",
                  gap: "1rem",
                  alignItems: "center",
                  backgroundColor: "var(--surface-alt)",
                  border: "1px solid var(--border)",
                  padding: "0.9rem",
                  marginBottom: "0.9rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "center" }}>
                  <GarmentVisual
                    product={quickViewProduct}
                    fillHex={selectedColors[quickViewProduct.id] || quickViewProduct.colors[0]}
                  />
                </div>
                <div>
                  <div style={{ fontSize: "0.8rem", textTransform: "uppercase", color: "var(--ink-subtle)" }}>
                    {quickViewProduct.sku} · {quickViewProduct.category}
                  </div>
                  <p style={{ margin: "0.25rem 0", fontSize: "0.92rem", color: "var(--ink-muted)" }}>
                    {quickViewProduct.fabric} · {quickViewProduct.gsm} · {quickViewProduct.fit}
                  </p>
                  <div className="swatch-row">
                    {quickViewProduct.colors.map((hex) => {
                      const isSel = (selectedColors[quickViewProduct.id] || quickViewProduct.colors[0]) === hex;
                      return (
                        <button
                          key={hex}
                          type="button"
                          className={`swatch${isSel ? " active" : ""}`}
                          style={{ background: hex }}
                          onClick={() => setSelectedColors((prev) => ({ ...prev, [quickViewProduct.id]: hex }))}
                          aria-label={`Select colour ${getColorLabel(hex)}`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              <table className="ecom-tiers-table" aria-label="Indicative Bulk Quote Tiers">
                <thead>
                  <tr>
                    <th>Batch Tier</th>
                    <th>Discount</th>
                    <th>Indicative Blank Rate</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Single Sample (1 pc)</td>
                    <td>Sample rate</td>
                    <td>
                      {currency}
                      {quickViewProduct.readyPrice}/pc
                    </td>
                  </tr>
                  <tr>
                    <td>{quickViewProduct.minCustomQty}–24 pcs (MOQ)</td>
                    <td>Base Bulk</td>
                    <td>
                      {currency}
                      {quickViewProduct.customBasePrice}/pc
                    </td>
                  </tr>
                  <tr>
                    <td>25–49 pcs</td>
                    <td>5% off</td>
                    <td>
                      {currency}
                      {Math.round(quickViewProduct.customBasePrice * 0.95)}/pc
                    </td>
                  </tr>
                  <tr>
                    <td>50–99 pcs / 100+ pcs</td>
                    <td>10% / 15% off</td>
                    <td>
                      {currency}
                      {Math.round(quickViewProduct.customBasePrice * 0.9)} – {currency}
                      {Math.round(quickViewProduct.customBasePrice * 0.85)}/pc
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="qv-qty">Estimated Quantity (pcs)</label>
                  <input
                    id="qv-qty"
                    type="number"
                    min={1}
                    className="form-control"
                    value={qvQty}
                    onChange={(e) => setQvQty(Math.max(1, Number(e.target.value) || 1))}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="qv-method">Print Finish</label>
                  <select
                    id="qv-method"
                    className="form-control"
                    value={qvMethod}
                    onChange={(e) => setQvMethod(e.target.value)}
                  >
                    <option value="Blank / Unprinted">Blank / Unprinted</option>
                    {printMethods.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name} (+{currency}
                        {m.surcharge}/pc)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="qv-sizes">Size Mix Note</label>
                <input
                  id="qv-sizes"
                  type="text"
                  className="form-control"
                  value={qvSizeMix}
                  onChange={(e) => setQvSizeMix(e.target.value)}
                  placeholder="e.g., 5 S, 10 M, 10 L"
                />
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "0.55rem",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  marginBottom: "1rem",
                  paddingBottom: "1rem",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    const pid = quickViewProduct.id;
                    const c = selectedColors[pid] || quickViewProduct.colors[0];
                    setQuickViewProduct(null);
                    jumpToCustomise(undefined, pid, c);
                  }}
                >
                  Open in Custom Studio
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleQuickAddToBag}>
                  Add to Quote Bag
                </button>
              </div>

              <form onSubmit={handleQuickQuoteSubmit}>
                <p style={{ fontSize: "0.86rem", color: "var(--ink-muted)", margin: "0 0 0.65rem" }}>
                  Or submit a quick single-item bulk quote directly:
                </p>
                {qvError ? (
                  <div className="notice-banner" style={{ marginBottom: "0.75rem" }}>
                    {qvError}
                  </div>
                ) : null}
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="qv-name">Your Name</label>
                    <input id="qv-name" name="custName" type="text" className="form-control" placeholder="Rohan Verma" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="qv-contact">Phone or Email</label>
                    <input
                      id="qv-contact"
                      name="contact"
                      type="text"
                      className="form-control"
                      placeholder="7019344158 / rohan@studioindia.in"
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="qv-notes">Extra Notes (optional)</label>
                  <input id="qv-notes" name="notes" type="text" className="form-control" placeholder="Delivery city, deadline..." />
                </div>
                <div style={{ textAlign: "right" }}>
                  <button type="submit" className="btn btn-outline btn-sm" disabled={qvSubmitting}>
                    {qvSubmitting ? "Sending..." : "Submit Direct Quote"}
                  </button>
                </div>
              </form>
            </>
          )
        ) : null}
      </Modal>

      {/* Bulk Quote Bag Modal (Replaces e-commerce checkout cleanly) */}
      <Modal
        open={bagOpen}
        title="Bulk Quote Bag"
        onClose={() => {
          setBagOpen(false);
          setBagError("");
        }}
      >
        {bagSubmittedRef ? (
          <>
            <div className="notice-banner" style={{ marginBottom: "1rem" }}>
              <strong>Bulk Quote Submitted — Reference {bagSubmittedRef}</strong>
              <br />
              No payment was taken. Our studio team will send your formal bulk quote &amp; production timeline shortly.
            </div>
            <div style={{ textAlign: "right" }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setBagOpen(false)}>
                Done
              </button>
            </div>
          </>
        ) : quoteBag.length === 0 ? (
          <>
            <p style={{ color: "var(--ink-muted)", marginTop: 0 }}>
              Your Quote Bag is empty. Browse Collections and click <strong>Add to Quote</strong> on any garment to
              build a multi-item bulk inquiry.
            </p>
            <div style={{ textAlign: "right" }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setBagOpen(false)}>
                Browse Catalog
              </button>
            </div>
          </>
        ) : (
          <>
            <p style={{ fontSize: "0.9rem", color: "var(--ink-muted)", marginTop: 0 }}>
              Quote-only request — no online checkout or payment. Review your queued garments below:
            </p>

            {quoteBag.map((item) => (
              <div key={item.key} className="quote-bag-item">
                <div>
                  <strong>{item.name}</strong>{" "}
                  <span style={{ fontSize: "0.82rem", color: "var(--ink-subtle)" }}>({item.sku})</span>
                  <div style={{ fontSize: "0.86rem", color: "var(--ink-muted)", marginTop: "0.2rem" }}>
                    {item.colorName} · {item.method}
                    {item.placement ? ` · ${item.placement}` : ""}
                  </div>
                  <div style={{ fontSize: "0.84rem", color: "var(--ink-subtle)" }}>
                    Sizes: {item.sizesSummary} · Est. {currency}
                    {item.unitEstimate}/pc
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.4rem" }}>
                  <input
                    type="number"
                    min={1}
                    aria-label={`Quantity for ${item.name}`}
                    value={item.quantity}
                    onChange={(e) => {
                      const nextQty = Math.max(1, Number(e.target.value) || 1);
                      setQuoteBag((prev) =>
                        prev.map((x) => (x.key === item.key ? { ...x, quantity: nextQty } : x))
                      );
                    }}
                    style={{
                      width: "74px",
                      padding: "0.28rem 0.4rem",
                      border: "1px solid var(--border-strong)",
                      textAlign: "center",
                      borderRadius: "2px",
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: "0.2rem 0.45rem", fontSize: "0.75rem" }}
                    onClick={() => setQuoteBag((prev) => prev.filter((x) => x.key !== item.key))}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}

            <div className="summary-box">
              <div className="summary-row">
                <span>Total Garments</span>
                <strong>{bagTotalUnits} pcs</strong>
              </div>
              <div className="summary-row total">
                <span>Indicative Bulk Estimate</span>
                <strong>
                  {currency}
                  {bagEstimatedValue}
                </strong>
              </div>
            </div>

            {bagError ? (
              <div className="notice-banner" style={{ marginBottom: "0.9rem" }}>
                {bagError}
              </div>
            ) : null}

            <form onSubmit={handleSubmitQuoteBag}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="bag-name">Your Name / Business</label>
                  <input id="bag-name" name="bagName" type="text" className="form-control" placeholder="Rohan Verma" required />
                </div>
                <div className="form-group">
                  <label htmlFor="bag-contact">Phone or Email</label>
                  <input
                    id="bag-contact"
                    name="bagContact"
                    type="text"
                    className="form-control"
                    placeholder="7019344158 / rohan@studioindia.in"
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="bag-notes">Delivery Location &amp; Target Timeline</label>
                <textarea
                  id="bag-notes"
                  name="bagNotes"
                  className="form-control"
                  placeholder="Share city, delivery date, or branding instructions..."
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.65rem", flexWrap: "wrap" }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setQuoteBag([])}>
                  Clear Bag
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={bagSubmitting}>
                  {bagSubmitting ? "Submitting..." : "Send Bulk Quote Request"}
                </button>
              </div>
            </form>
          </>
        )}
      </Modal>

      {/* Custom Order / Min Qty Modal */}
      <Modal open={Boolean(customModal)} title={customModal?.title || ""} onClose={() => setCustomModal(null)}>
        {customModal?.html}
      </Modal>
    </>
  );
}

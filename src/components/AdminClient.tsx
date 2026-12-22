"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type {
  AdminPermission,
  InquiryRecord,
  PrintMethod,
  Product,
  SessionUser,
  Silhouette,
  SiteContent,
  SitePayload,
  TeamMemberPublic,
} from "@/lib/types";
import { GarmentVisual } from "./GarmentVisual";
import { Modal } from "./Modal";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

interface AdminClientProps {
  initialData: SitePayload;
  initialUser: SessionUser | null;
  databaseConfigured: boolean;
  cloudinaryConfigured: boolean;
}

const TAB_DEFS: { id: AdminPermission; label: string; ownerOnly?: boolean }[] = [
  { id: "home", label: "Home Page" },
  { id: "products", label: "Collections & Clothes" },
  { id: "customise", label: "Customise & Print Methods" },
  { id: "site", label: "Brand, Header & Contact" },
  { id: "inquiries", label: "Quotes & Orders" },
  { id: "team", label: "Selected People Access", ownerOnly: true },
  { id: "security", label: "Owner Email & Password", ownerOnly: true },
];

export function AdminClient({
  initialData,
  initialUser,
  databaseConfigured,
  cloudinaryConfigured,
}: AdminClientProps) {
  const [user, setUser] = useState<SessionUser | null>(initialUser);
  const [activeTab, setActiveTab] = useState<AdminPermission>("home");

  const [currency, setCurrency] = useState<string>(initialData.currency);
  const [site, setSite] = useState<SiteContent>(initialData.site);
  const [products, setProducts] = useState<Product[]>(initialData.products);
  const [printMethods, setPrintMethods] = useState<PrintMethod[]>(initialData.printMethods);

  const [team, setTeam] = useState<TeamMemberPublic[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [inquiryFilter, setInquiryFilter] = useState<"all" | "quote" | "custom-order" | "lets-talk">("all");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [colorDrafts, setColorDrafts] = useState<Record<number, string>>({});
  const [toast, setToast] = useState("");

  // Team creation state
  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberPassword, setMemberPassword] = useState("");
  const [memberPerms, setMemberPerms] = useState<AdminPermission[]>(["home", "products", "customise", "site", "inquiries"]);
  const [teamMsg, setTeamMsg] = useState("");
  const [resetTarget, setResetTarget] = useState<TeamMemberPublic | null>(null);
  const [resetNewPw, setResetNewPw] = useState("");

  // Security update state
  const [secCurrentPw, setSecCurrentPw] = useState("");
  const [secNewEmail, setSecNewEmail] = useState(user?.email || "");
  const [secNewPw, setSecNewPw] = useState("");
  const [secConfirmPw, setSecConfirmPw] = useState("");
  const [secMsg, setSecMsg] = useState("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? "" : curr));
    }, 3400);
  }

  const loadOwnerExtras = useCallback(async (sess: SessionUser | null) => {
    if (!sess) return;
    if (sess.role === "owner") {
      try {
        const res = await fetch("/api/admin/team");
        if (res.ok) {
          const json = (await res.json()) as { members?: TeamMemberPublic[] };
          if (Array.isArray(json.members)) setTeam(json.members);
        }
      } catch {}
    }
    if (sess.role === "owner" || sess.permissions.includes("inquiries")) {
      try {
        const res = await fetch("/api/admin/inquiries");
        if (res.ok) {
          const json = (await res.json()) as { inquiries?: InquiryRecord[] };
          if (Array.isArray(json.inquiries)) setInquiries(json.inquiries);
        }
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    setSecNewEmail(user.email);
    const allowed = TAB_DEFS.filter((t) => user.role === "owner" || (!t.ownerOnly && user.permissions.includes(t.id)));
    setActiveTab((curr) => (allowed.length && !allowed.some((t) => t.id === curr) ? allowed[0].id : curr));
    loadOwnerExtras(user);
  }, [user, loadOwnerExtras]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const json = (await res.json()) as { user?: SessionUser; error?: string };
      if (!res.ok || !json.user) {
        setLoginError(json.error || "Invalid email or password.");
        return;
      }
      setUser(json.user);
      setLoginPassword("");
      showToast(json.user.role === "owner" ? "Owner full access unlocked." : `Signed in as ${json.user.name}.`);
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setTeam([]);
    setInquiries([]);
    showToast("Admin panel locked.");
  }

  async function handleSaveAll() {
    if (!user) return;
    setSaving(true);
    try {
      const requests: Promise<Response>[] = [];

      if (
        user.role === "owner" ||
        user.permissions.some((p) => ["home", "site", "products", "customise"].includes(p))
      ) {
        const cleanCurrency = currency.trim() || "\u20B9";
        setCurrency(cleanCurrency);
        requests.push(
          fetch("/api/admin/site", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ currency: cleanCurrency, site }),
          })
        );
      }

      if (user.role === "owner" || user.permissions.includes("products")) {
        requests.push(
          fetch("/api/admin/products", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ products }),
          })
        );
      }

      if (user.role === "owner" || user.permissions.includes("customise")) {
        requests.push(
          fetch("/api/admin/print-methods", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ printMethods }),
          })
        );
      }

      const responses = await Promise.all(requests);
      for (const r of responses) {
        if (!r.ok) {
          const j = (await r.json()) as { error?: string };
          throw new Error(j.error || "Failed to save changes");
        }
      }
      showToast("Saved to Neon PostgreSQL! Website updated for all visitors.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  async function handleProductPhotoUpload(idx: number, file: File) {
    setUploadingIdx(idx);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("scope", "product");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        showToast(json.error || "Cloudinary upload failed.");
        return;
      }
      setProducts((prev) => prev.map((item, i) => (i === idx ? { ...item, image: json.url! } : item)));
      showToast("Photo uploaded to Cloudinary! Click Save Changes to Website.");
    } catch {
      showToast("Photo upload failed.");
    } finally {
      setUploadingIdx(null);
    }
  }

  async function handleCreateTeamMember(e: React.FormEvent) {
    e.preventDefault();
    setTeamMsg("");
    if (memberPerms.length === 0) {
      setTeamMsg("Select at least one website section they can access.");
      return;
    }
    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: memberName,
          email: memberEmail,
          password: memberPassword,
          permissions: memberPerms,
        }),
      });
      const json = (await res.json()) as { member?: TeamMemberPublic; error?: string };
      if (!res.ok || !json.member) {
        setTeamMsg(json.error || "Could not create account.");
        return;
      }
      setTeam((prev) => [json.member!, ...prev]);
      setMemberName("");
      setMemberEmail("");
      setMemberPassword("");
      showToast(`Access created for ${json.member.email}.`);
    } catch {
      setTeamMsg("Failed to create team member.");
    }
  }

  async function handleToggleMember(member: TeamMemberPublic) {
    try {
      const res = await fetch("/api/admin/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: member.id, active: !member.active }),
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        showToast(json.error || "Could not update member access.");
        return;
      }
      setTeam((prev) => prev.map((m) => (m.id === member.id ? { ...m, active: !m.active } : m)));
      showToast(!member.active ? "Member access enabled." : "Member access paused.");
    } catch {
      showToast("Network error while updating member.");
    }
  }

  async function handleDeleteMember(member: TeamMemberPublic) {
    try {
      const res = await fetch(`/api/admin/team?id=${encodeURIComponent(member.id)}`, { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        showToast(json.error || "Could not remove member.");
        return;
      }
      setTeam((prev) => prev.filter((m) => m.id !== member.id));
      showToast(`Removed access for ${member.email}.`);
    } catch {
      showToast("Network error while removing member.");
    }
  }

  async function handleResetMemberPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget || resetNewPw.length < 6) return;
    try {
      const res = await fetch("/api/admin/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: resetTarget.id, password: resetNewPw }),
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        showToast(json.error || "Could not update password.");
        return;
      }
      showToast(`Password updated for ${resetTarget.email}.`);
      setResetTarget(null);
      setResetNewPw("");
    } catch {
      showToast("Network error while resetting password.");
    }
  }

  async function handleDeleteInquiry(id: string) {
    try {
      const res = await fetch(`/api/admin/inquiries?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        showToast(json.error || "Could not delete inquiry.");
        return;
      }
      setInquiries((prev) => prev.filter((inq) => inq.id !== id));
      showToast(`Removed inquiry ${id}.`);
    } catch {
      showToast("Network error while removing inquiry.");
    }
  }

  function moveProduct(idx: number, direction: -1 | 1) {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= products.length) return;
    setProducts((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  }

  async function handleOwnerSecuritySubmit(e: React.FormEvent) {
    e.preventDefault();
    setSecMsg("");
    if (secNewPw && secNewPw !== secConfirmPw) {
      setSecMsg("New passwords do not match.");
      return;
    }
    const res = await fetch("/api/admin/security", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: secCurrentPw,
        newEmail: secNewEmail,
        newPassword: secNewPw || undefined,
      }),
    });
    const json = (await res.json()) as { email?: string; error?: string };
    if (!res.ok) {
      setSecMsg(json.error || "Could not update owner credentials.");
      return;
    }
    setUser((prev) => (prev ? { ...prev, email: json.email || secNewEmail } : prev));
    setSecCurrentPw("");
    setSecNewPw("");
    setSecConfirmPw("");
    showToast("Owner email and password updated.");
  }

  const allowedTabs = user
    ? TAB_DEFS.filter((t) => user.role === "owner" || (!t.ownerOnly && user.permissions.includes(t.id)))
    : [];

  return (
    <>
      {!user ? <SiteHeader site={site} printMethods={printMethods} /> : null}

      <main>
        <section className="section">
          <div className="container">
            {!user ? (
              <div className="admin-auth-wrap">
                <div className="form-panel">
                  <span className="eyebrow">Locked Admin Access</span>
                  <h1 className="display-md" style={{ margin: "0.4rem 0 0.6rem" }}>
                    Owner &amp; Team Sign In
                  </h1>
                  <p style={{ color: "var(--ink-muted)", marginTop: 0 }}>
                    Enter the owner email &amp; password, or the custom credentials given to you by the owner, to make
                    changes to the website.
                  </p>
                  {!databaseConfigured ? (
                    <div className="notice-banner" style={{ marginBottom: "1rem", borderColor: "#0a0a0a" }}>
                      <strong>Database not connected yet:</strong> Add <code>DATABASE_URL</code> (Neon PostgreSQL) in{" "}
                      <code>.env.local</code> or AWS Amplify environment variables to enable Admin sign-in and saving.
                    </div>
                  ) : null}
                  {loginError ? (
                    <div className="notice-banner" style={{ marginBottom: "1rem", borderColor: "#0a0a0a" }}>
                      {loginError}
                    </div>
                  ) : null}
                  <form onSubmit={handleLogin}>
                    <div className="form-group">
                      <label htmlFor="login-email">Email Address</label>
                      <input
                        id="login-email"
                        type="email"
                        className="form-control"
                        placeholder="Enter your email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="login-password">Password</label>
                      <input
                        id="login-password"
                        type="password"
                        className="form-control"
                        placeholder="Enter your password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={loggingIn}>
                      {loggingIn ? "Signing In..." : "Unlock Admin Panel"}
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div>
                <div className="admin-toolbar">
                  <div>
                    <span className="eyebrow">
                      {user.role === "owner" ? "Owner Full Access" : "Selected Member Access"}
                    </span>
                    <div style={{ fontWeight: 600 }}>
                      Signed in as {user.name} ({user.email})
                    </div>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
                    <Link href="/" className="btn btn-outline btn-sm">
                      Back to Website
                    </Link>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={handleSaveAll}
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Save Changes to Website"}
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                      Lock &amp; Sign Out
                    </button>
                  </div>
                </div>

                <div className="admin-stats-grid" aria-label="Storefront Overview">
                  <div className="admin-stat-card">
                    <span>Catalog Silhouettes</span>
                    <strong>{products.length}</strong>
                  </div>
                  <div className="admin-stat-card">
                    <span>Print &amp; Cutting</span>
                    <strong>{printMethods.length}</strong>
                  </div>
                  <div className="admin-stat-card">
                    <span>Bulk Quotes &amp; Orders</span>
                    <strong>{inquiries.length}</strong>
                  </div>
                  <div className="admin-stat-card">
                    <span>Storefront Currency</span>
                    <strong>{currency || "\u20B9"}</strong>
                  </div>
                </div>

                {!cloudinaryConfigured ? (
                  <div className="notice-banner" style={{ marginBottom: "1.25rem" }}>
                    <strong>Cloudinary storage note:</strong> Direct photo uploads require{" "}
                    <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code>, and{" "}
                    <code>CLOUDINARY_API_SECRET</code> in your environment variables (or paste any image URL directly).
                  </div>
                ) : null}

                <div className="admin-tabs" role="tablist">
                  {allowedTabs.map((t) => {
                    let label = t.label;
                    if (t.id === "products") label = `${t.label} (${products.length})`;
                    if (t.id === "team") label = `${t.label} (${team.length})`;
                    if (t.id === "inquiries") label = `${t.label} (${inquiries.length})`;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={`filter-pill${activeTab === t.id ? " active" : ""}`}
                        onClick={() => setActiveTab(t.id)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* TAB: HOME PAGE */}
                {activeTab === "home" ? (
                  <div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "1rem",
                        marginBottom: "1.2rem",
                      }}
                    >
                      <div>
                        <h2 className="display-md">Home Page Editor (Whole Homepage)</h2>
                        <p style={{ margin: "0.2rem 0 0", color: "var(--ink-muted)" }}>
                          Edit every heading, paragraph, metric, bullet point, and button label on the homepage.
                        </p>
                      </div>
                      <Link href="/" target="_blank" className="btn btn-outline btn-sm">
                        Preview Home Page
                      </Link>
                    </div>

                    <div className="form-panel" style={{ marginBottom: "1.25rem" }}>
                      <span className="eyebrow">Top Bar &amp; Hero Section</span>
                      <div className="form-group" style={{ marginTop: "0.75rem" }}>
                        <label>Announcement Bar Text</label>
                        <input
                          type="text"
                          className="form-control"
                          value={site.announcement}
                          onChange={(e) => setSite({ ...site, announcement: e.target.value })}
                        />
                      </div>
                      <div className="form-grid">
                        <div className="form-group">
                          <label>Hero Eyebrow</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.heroEyebrow}
                            onChange={(e) => setSite({ ...site, heroEyebrow: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label>Hero Headline</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.heroTitle}
                            onChange={(e) => setSite({ ...site, heroTitle: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Hero Subtitle</label>
                        <textarea
                          className="form-control"
                          value={site.heroSubtitle}
                          onChange={(e) => setSite({ ...site, heroSubtitle: e.target.value })}
                        />
                      </div>
                      <div className="form-grid">
                        <div className="form-group">
                          <label>Hero Primary Button</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.heroPrimaryCta}
                            onChange={(e) => setSite({ ...site, heroPrimaryCta: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label>Hero Secondary Button</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.heroSecondaryCta}
                            onChange={(e) => setSite({ ...site, heroSecondaryCta: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="grid-3" style={{ marginTop: "0.5rem" }}>
                        <div className="card">
                          <div className="form-group">
                            <label>Metric 1 Value</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.metric1Value}
                              onChange={(e) => setSite({ ...site, metric1Value: e.target.value })}
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Metric 1 Label</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.metric1Label}
                              onChange={(e) => setSite({ ...site, metric1Label: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="card">
                          <div className="form-group">
                            <label>Metric 2 Value</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.metric2Value}
                              onChange={(e) => setSite({ ...site, metric2Value: e.target.value })}
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Metric 2 Label</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.metric2Label}
                              onChange={(e) => setSite({ ...site, metric2Label: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="card">
                          <div className="form-group">
                            <label>Metric 3 Value</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.metric3Value}
                              onChange={(e) => setSite({ ...site, metric3Value: e.target.value })}
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Metric 3 Label</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.metric3Label}
                              onChange={(e) => setSite({ ...site, metric3Label: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="form-panel" style={{ marginBottom: "1.25rem" }}>
                      <span className="eyebrow">How We Work Section</span>
                      <div className="form-grid" style={{ marginTop: "0.75rem" }}>
                        <div className="form-group">
                          <label>Section Eyebrow</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.howEyebrow}
                            onChange={(e) => setSite({ ...site, howEyebrow: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label>Section Heading</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.howTitle}
                            onChange={(e) => setSite({ ...site, howTitle: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Section Subtitle</label>
                        <textarea
                          className="form-control"
                          value={site.howSubtitle}
                          onChange={(e) => setSite({ ...site, howSubtitle: e.target.value })}
                        />
                      </div>
                      <div className="grid-2">
                        <div className="card">
                          <div className="form-group">
                            <label>Card 01 Title</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.pillar1Title}
                              onChange={(e) => setSite({ ...site, pillar1Title: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label>Card 01 Description</label>
                            <textarea
                              className="form-control"
                              value={site.pillar1Desc}
                              onChange={(e) => setSite({ ...site, pillar1Desc: e.target.value })}
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Card 01 Button</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.pillar1Cta}
                              onChange={(e) => setSite({ ...site, pillar1Cta: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="card">
                          <div className="form-group">
                            <label>Card 02 Title</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.pillar2Title}
                              onChange={(e) => setSite({ ...site, pillar2Title: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label>Card 02 Description</label>
                            <textarea
                              className="form-control"
                              value={site.pillar2Desc}
                              onChange={(e) => setSite({ ...site, pillar2Desc: e.target.value })}
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Card 02 Button</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.pillar2Cta}
                              onChange={(e) => setSite({ ...site, pillar2Cta: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="form-panel">
                      <span className="eyebrow">Custom Printing Studio Section</span>
                      <div className="form-grid" style={{ marginTop: "0.75rem" }}>
                        <div className="form-group">
                          <label>Section Eyebrow</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.customSectionEyebrow}
                            onChange={(e) => setSite({ ...site, customSectionEyebrow: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label>Section Heading</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.customSectionTitle}
                            onChange={(e) => setSite({ ...site, customSectionTitle: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="grid-2">
                        <div className="card">
                          <div className="form-group">
                            <label>Option A Eyebrow</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.optionAEyebrow}
                              onChange={(e) => setSite({ ...site, optionAEyebrow: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label>Option A Title</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.optionATitle}
                              onChange={(e) => setSite({ ...site, optionATitle: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label>Option A Description</label>
                            <textarea
                              className="form-control"
                              value={site.optionADesc}
                              onChange={(e) => setSite({ ...site, optionADesc: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label>Option A Bullets (one per line)</label>
                            <textarea
                              className="form-control"
                              value={site.optionABullets.join("\n")}
                              onChange={(e) =>
                                setSite({
                                  ...site,
                                  optionABullets: e.target.value
                                    .split(/\r?\n/)
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                })
                              }
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Option A Button</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.optionACta}
                              onChange={(e) => setSite({ ...site, optionACta: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="card">
                          <div className="form-group">
                            <label>Option B Eyebrow</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.optionBEyebrow}
                              onChange={(e) => setSite({ ...site, optionBEyebrow: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label>Option B Title</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.optionBTitle}
                              onChange={(e) => setSite({ ...site, optionBTitle: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label>Option B Description</label>
                            <textarea
                              className="form-control"
                              value={site.optionBDesc}
                              onChange={(e) => setSite({ ...site, optionBDesc: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label>Option B Bullets (one per line)</label>
                            <textarea
                              className="form-control"
                              value={site.optionBBullets.join("\n")}
                              onChange={(e) =>
                                setSite({
                                  ...site,
                                  optionBBullets: e.target.value
                                    .split(/\r?\n/)
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                })
                              }
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Option B Button</label>
                            <input
                              type="text"
                              className="form-control"
                              value={site.optionBCta}
                              onChange={(e) => setSite({ ...site, optionBCta: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* TAB: COLLECTIONS & CLOTHES */}
                {activeTab === "products" ? (
                  <div>
                    <div className="form-panel" style={{ marginBottom: "1.25rem" }}>
                      <span className="eyebrow">Collections Section Header</span>
                      <div className="form-grid" style={{ marginTop: "0.75rem" }}>
                        <div className="form-group">
                          <label>Eyebrow</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.collectionsEyebrow}
                            onChange={(e) => setSite({ ...site, collectionsEyebrow: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label>Section Title</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.collectionsTitle}
                            onChange={(e) => setSite({ ...site, collectionsTitle: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Subtitle</label>
                        <textarea
                          className="form-control"
                          value={site.collectionsSubtitle}
                          onChange={(e) => setSite({ ...site, collectionsSubtitle: e.target.value })}
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "1rem",
                        marginBottom: "1.2rem",
                      }}
                    >
                      <div>
                        <h2 className="display-md">Clothing &amp; Pricing Catalogue</h2>
                        <p style={{ margin: "0.2rem 0 0", color: "var(--ink-muted)" }}>
                          Upload photos to Cloudinary, edit prices in {currency}, or add new silhouettes.
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: "0.6rem" }}>
                        <Link href="/#collections" target="_blank" className="btn btn-outline btn-sm">
                          Preview Collections
                        </Link>
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => {
                            const num = products.length + 1;
                            setProducts((prev) => [
                              {
                                id: `lam-custom-${Date.now()}`,
                                sku: `LAM-NEW${num}`,
                                name: "New LAM Silhouette",
                                category: "Tees",
                                silhouette: "tee",
                                gsm: "280 GSM",
                                fabric: "100% Organic Cotton",
                                fit: "Relaxed Fit",
                                readyPrice: 999,
                                customBasePrice: 699,
                                minCustomQty: 10,
                                badge: "New",
                                colors: ["#EFECE4", "#0A0A0A"],
                                description: "Describe fabric weight, finish, and printing suitability.",
                                image: "",
                              },
                              ...prev,
                            ]);
                          }}
                        >
                          + Add New Clothing Item
                        </button>
                      </div>
                    </div>

                    {products.map((p, idx) => (
                      <article key={p.id} className="admin-product-card">
                        <div className="admin-preview-box">
                          <GarmentVisual product={p} fillHex={p.colors[0] || "#EFECE4"} />
                          <strong style={{ fontSize: "0.9rem" }}>{p.sku}</strong>
                          <label className="btn btn-accent btn-sm" style={{ width: "100%", cursor: "pointer" }}>
                            {uploadingIdx === idx ? "Uploading..." : "Upload Photo"}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = "";
                                if (f) handleProductPhotoUpload(idx, f);
                              }}
                            />
                          </label>
                          {p.image ? (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ width: "100%" }}
                              onClick={() =>
                                setProducts((prev) => prev.map((it, i) => (i === idx ? { ...it, image: "" } : it)))
                              }
                            >
                              Remove Photo
                            </button>
                          ) : null}
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem", width: "100%" }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ padding: "0.35rem 0.4rem", fontSize: "0.75rem" }}
                              disabled={idx === 0}
                              onClick={() => moveProduct(idx, -1)}
                            >
                              Move Up
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ padding: "0.35rem 0.4rem", fontSize: "0.75rem" }}
                              disabled={idx === products.length - 1}
                              onClick={() => moveProduct(idx, 1)}
                            >
                              Move Down
                            </button>
                          </div>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ width: "100%" }}
                            onClick={() => setProducts((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            Remove Item
                          </button>
                        </div>

                        <div>
                          <div className="form-grid">
                            <div className="form-group">
                              <label>Clothing Name</label>
                              <input
                                type="text"
                                className="form-control"
                                value={p.name}
                                onChange={(e) =>
                                  setProducts((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it))
                                  )
                                }
                              />
                            </div>
                            <div className="form-group">
                              <label>SKU</label>
                              <input
                                type="text"
                                className="form-control"
                                value={p.sku}
                                onChange={(e) =>
                                  setProducts((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, sku: e.target.value } : it))
                                  )
                                }
                              />
                            </div>
                          </div>

                          <div className="form-grid">
                            <div className="form-group">
                              <label>Category</label>
                              <select
                                className="form-control"
                                value={p.category}
                                onChange={(e) =>
                                  setProducts((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, category: e.target.value } : it))
                                  )
                                }
                              >
                                <option>Tees</option>
                                <option>Hoodies &amp; Fleece</option>
                                <option>Workwear &amp; Polos</option>
                                <option>Accessories</option>
                              </select>
                            </div>
                            <div className="form-group">
                              <label>Silhouette Preview</label>
                              <select
                                className="form-control"
                                value={p.silhouette}
                                onChange={(e) =>
                                  setProducts((prev) =>
                                    prev.map((it, i) =>
                                      i === idx ? { ...it, silhouette: e.target.value as Silhouette } : it
                                    )
                                  )
                                }
                              >
                                <option value="tee">tee</option>
                                <option value="hoodie">hoodie</option>
                                <option value="polo">polo</option>
                                <option value="crew">crew</option>
                                <option value="jacket">jacket</option>
                                <option value="tote">tote</option>
                              </select>
                            </div>
                          </div>

                          <div className="form-grid">
                            <div className="form-group">
                              <label>Sample / Single Piece Rate ({currency})</label>
                              <input
                                type="number"
                                min={0}
                                className="form-control"
                                value={p.readyPrice}
                                onChange={(e) =>
                                  setProducts((prev) =>
                                    prev.map((it, i) =>
                                      i === idx ? { ...it, readyPrice: Math.max(0, Number(e.target.value) || 0) } : it
                                    )
                                  )
                                }
                              />
                            </div>
                            <div className="form-group">
                              <label>Bulk Quote Base Rate ({currency})</label>
                              <input
                                type="number"
                                min={0}
                                className="form-control"
                                value={p.customBasePrice}
                                onChange={(e) =>
                                  setProducts((prev) =>
                                    prev.map((it, i) =>
                                      i === idx
                                        ? { ...it, customBasePrice: Math.max(0, Number(e.target.value) || 0) }
                                        : it
                                    )
                                  )
                                }
                              />
                            </div>
                          </div>

                          <div className="form-grid">
                            <div className="form-group">
                              <label>Minimum Bulk Run Qty</label>
                              <input
                                type="number"
                                min={1}
                                className="form-control"
                                value={p.minCustomQty}
                                onChange={(e) =>
                                  setProducts((prev) =>
                                    prev.map((it, i) =>
                                      i === idx ? { ...it, minCustomQty: Math.max(1, Number(e.target.value) || 1) } : it
                                    )
                                  )
                                }
                              />
                            </div>
                            <div className="form-group">
                              <label>Badge Label</label>
                              <input
                                type="text"
                                className="form-control"
                                value={p.badge}
                                onChange={(e) =>
                                  setProducts((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, badge: e.target.value } : it))
                                  )
                                }
                              />
                            </div>
                          </div>

                          <div className="form-grid">
                            <div className="form-group">
                              <label>GSM / Weight</label>
                              <input
                                type="text"
                                className="form-control"
                                value={p.gsm}
                                onChange={(e) =>
                                  setProducts((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, gsm: e.target.value } : it))
                                  )
                                }
                              />
                            </div>
                            <div className="form-group">
                              <label>Fit Profile</label>
                              <input
                                type="text"
                                className="form-control"
                                value={p.fit}
                                onChange={(e) =>
                                  setProducts((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, fit: e.target.value } : it))
                                  )
                                }
                              />
                            </div>
                          </div>

                          <div className="form-group">
                            <label>Cloudinary Photo URL (or use Upload Photo on left)</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="https://res.cloudinary.com/..."
                              value={p.image}
                              onChange={(e) =>
                                setProducts((prev) =>
                                  prev.map((it, i) => (i === idx ? { ...it, image: e.target.value } : it))
                                )
                              }
                            />
                          </div>

                          <div className="form-group">
                            <label>Fabric Composition</label>
                            <input
                              type="text"
                              className="form-control"
                              value={p.fabric}
                              onChange={(e) =>
                                setProducts((prev) =>
                                  prev.map((it, i) => (i === idx ? { ...it, fabric: e.target.value } : it))
                                )
                              }
                            />
                          </div>

                          <div className="form-group">
                            <label>Description</label>
                            <textarea
                              className="form-control"
                              value={p.description}
                              onChange={(e) =>
                                setProducts((prev) =>
                                  prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it))
                                )
                              }
                            />
                          </div>

                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Available Colours</label>
                            <div className="admin-color-chips">
                              {p.colors.map((hex, cIdx) => (
                                <span key={hex} className="admin-color-chip">
                                  <span className="admin-color-dot" style={{ background: hex }} />
                                  <span>{hex}</span>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    style={{ padding: "0 0.25rem" }}
                                    onClick={() => {
                                      if (p.colors.length <= 1) {
                                        showToast("Keep at least 1 colour on each garment.");
                                        return;
                                      }
                                      setProducts((prev) =>
                                        prev.map((it, i) =>
                                          i === idx
                                            ? { ...it, colors: it.colors.filter((_, ci) => ci !== cIdx) }
                                            : it
                                        )
                                      );
                                    }}
                                  >
                                    &times;
                                  </button>
                                </span>
                              ))}
                              <input
                                type="color"
                                value={colorDrafts[idx] || "#0A0A0A"}
                                onChange={(e) => setColorDrafts((prev) => ({ ...prev, [idx]: e.target.value }))}
                                style={{
                                  width: "36px",
                                  height: "32px",
                                  padding: "2px",
                                  border: "1px solid var(--border-strong)",
                                  borderRadius: "4px",
                                  background: "#fff",
                                  cursor: "pointer",
                                }}
                              />
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => {
                                  const hex = (colorDrafts[idx] || "#0A0A0A").toUpperCase();
                                  if (!p.colors.includes(hex)) {
                                    setProducts((prev) =>
                                      prev.map((it, i) =>
                                        i === idx ? { ...it, colors: [...it.colors, hex] } : it
                                      )
                                    );
                                  }
                                }}
                              >
                                + Add Colour
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}

                {/* TAB: CUSTOMISE & PRINT METHODS */}
                {activeTab === "customise" ? (
                  <div>
                    <div className="form-panel" style={{ marginBottom: "1.25rem" }}>
                      <span className="eyebrow">Customise Section Content &amp; Fee</span>
                      <div className="form-grid" style={{ marginTop: "0.75rem" }}>
                        <div className="form-group">
                          <label>Eyebrow</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.customiseEyebrow}
                            onChange={(e) => setSite({ ...site, customiseEyebrow: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label>Section Title</label>
                          <input
                            type="text"
                            className="form-control"
                            value={site.customiseTitle}
                            onChange={(e) => setSite({ ...site, customiseTitle: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Subtitle</label>
                        <textarea
                          className="form-control"
                          value={site.customiseSubtitle}
                          onChange={(e) => setSite({ ...site, customiseSubtitle: e.target.value })}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0, maxWidth: "280px" }}>
                        <label>LAM Design Service Fee ({currency})</label>
                        <input
                          type="number"
                          min={0}
                          className="form-control"
                          value={site.designServiceFee}
                          onChange={(e) =>
                            setSite({ ...site, designServiceFee: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "1rem",
                        marginBottom: "1.2rem",
                      }}
                    >
                      <div>
                        <h2 className="display-md">Printing &amp; Cutting Methods</h2>
                        <p style={{ margin: "0.2rem 0 0", color: "var(--ink-muted)" }}>
                          Updates the Customise page and Footer Print Capabilities automatically.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn btn-accent btn-sm"
                        onClick={() =>
                          setPrintMethods((prev) => [
                            ...prev,
                            {
                              id: `method-${Date.now()}`,
                              name: "New Print Method",
                              note: "Custom print or laser specification",
                              surcharge: 80,
                            },
                          ])
                        }
                      >
                        + Add Method
                      </button>
                    </div>

                    {printMethods.map((m, idx) => (
                      <div key={m.id} className="card" style={{ marginBottom: "1rem" }}>
                        <div className="form-grid">
                          <div className="form-group">
                            <label>Print / Cutting Method Name</label>
                            <input
                              type="text"
                              className="form-control"
                              value={m.name}
                              onChange={(e) =>
                                setPrintMethods((prev) =>
                                  prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it))
                                )
                              }
                            />
                          </div>
                          <div className="form-group">
                            <label>Surcharge per Unit ({currency})</label>
                            <input
                              type="number"
                              min={0}
                              className="form-control"
                              value={m.surcharge}
                              onChange={(e) =>
                                setPrintMethods((prev) =>
                                  prev.map((it, i) =>
                                    i === idx ? { ...it, surcharge: Math.max(0, Number(e.target.value) || 0) } : it
                                  )
                                )
                              }
                            />
                          </div>
                        </div>
                        <div className="form-group" style={{ marginBottom: "0.75rem" }}>
                          <label>Description / Note</label>
                          <input
                            type="text"
                            className="form-control"
                            value={m.note}
                            onChange={(e) =>
                              setPrintMethods((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, note: e.target.value } : it))
                              )
                            }
                          />
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              if (printMethods.length <= 1) {
                                showToast("Keep at least 1 print method.");
                                return;
                              }
                              setPrintMethods((prev) => prev.filter((_, i) => i !== idx));
                            }}
                          >
                            Remove Method
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {/* TAB: BRAND, HEADER & CONTACT */}
                {activeTab === "site" ? (
                  <div className="form-panel">
                    <h2 className="display-md" style={{ marginBottom: "1rem" }}>
                      Branding, Header Buttons, Currency &amp; Contact
                    </h2>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>Brand Logo Text</label>
                        <input
                          type="text"
                          className="form-control"
                          value={site.brandName}
                          onChange={(e) => setSite({ ...site, brandName: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label>Tagline</label>
                        <input
                          type="text"
                          className="form-control"
                          value={site.tagline}
                          onChange={(e) => setSite({ ...site, tagline: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>Header Quote Button Text</label>
                        <input
                          type="text"
                          className="form-control"
                          value={site.quoteCta}
                          onChange={(e) => setSite({ ...site, quoteCta: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label>Header Talk Button Text</label>
                        <input
                          type="text"
                          className="form-control"
                          value={site.letsTalkCta}
                          onChange={(e) => setSite({ ...site, letsTalkCta: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>Currency Symbol (e.g. ₹, $, £, €)</label>
                        <input
                          type="text"
                          className="form-control"
                          value={currency}
                          onChange={(e) => setCurrency(e.target.value)}
                          onBlur={() => {
                            if (!currency.trim()) setCurrency("\u20B9");
                          }}
                        />
                      </div>
                      <div className="form-group">
                        <label>Studio Contact Mobile / Phone</label>
                        <input
                          type="text"
                          className="form-control"
                          value={site.phone}
                          onChange={(e) => setSite({ ...site, phone: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="form-grid">
                      <div className="form-group">
                        <label>Studio Contact Email</label>
                        <input
                          type="email"
                          className="form-control"
                          value={site.email}
                          onChange={(e) => setSite({ ...site, email: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label>Studio Hours</label>
                        <input
                          type="text"
                          className="form-control"
                          value={site.hours}
                          onChange={(e) => setSite({ ...site, hours: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Footer Brand Description</label>
                      <textarea
                        className="form-control"
                        value={site.footerBlurb}
                        onChange={(e) => setSite({ ...site, footerBlurb: e.target.value })}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Footer Copyright Line</label>
                      <input
                        type="text"
                        className="form-control"
                        value={site.copyrightText}
                        onChange={(e) => setSite({ ...site, copyrightText: e.target.value })}
                      />
                    </div>
                  </div>
                ) : null}

                {/* TAB: INQUIRIES (QUOTES & ORDERS FROM NEON DB) */}
                {activeTab === "inquiries" ? (
                  <div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "0.75rem",
                        marginBottom: "1rem",
                      }}
                    >
                      <h2 className="display-md" style={{ margin: 0 }}>
                        Customer Quotes, Bulk Orders &amp; Messages ({inquiries.length})
                      </h2>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => loadOwnerExtras(user)}
                      >
                        Refresh Quotes
                      </button>
                    </div>
                    <div className="filter-bar" style={{ marginBottom: "1rem" }} role="tablist" aria-label="Filter inquiries">
                      {(
                        [
                          { id: "all", label: `All (${inquiries.length})` },
                          { id: "quote", label: `Bulk Quotes (${inquiries.filter((i) => i.type === "quote").length})` },
                          { id: "custom-order", label: `Custom Studio (${inquiries.filter((i) => i.type === "custom-order").length})` },
                          { id: "lets-talk", label: `Let's Talk (${inquiries.filter((i) => i.type === "lets-talk").length})` },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          className={`filter-pill${inquiryFilter === tab.id ? " active" : ""}`}
                          onClick={() => setInquiryFilter(tab.id)}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    {inquiries.filter((i) => inquiryFilter === "all" || i.type === inquiryFilter).length === 0 ? (
                      <div className="notice-banner">
                        {inquiries.length === 0
                          ? "No quotes, custom orders, or Let's Talk messages yet. Submissions from customers are saved directly to Neon PostgreSQL and appear here."
                          : "No inquiries match this filter."}
                      </div>
                    ) : (
                      inquiries
                        .filter((i) => inquiryFilter === "all" || i.type === inquiryFilter)
                        .map((inq) => {
                        const det = inq.details || {};
                        const bagItems = Array.isArray(det.items)
                          ? (det.items as Array<Record<string, unknown>>)
                          : [];
                        const sizeObj =
                          det.sizes && typeof det.sizes === "object"
                            ? (det.sizes as Record<string, unknown>)
                            : null;
                        const detailEntries: Array<[string, string]> = [];
                        if (det.color) detailEntries.push(["Colour", String(det.color)]);
                        if (det.placement) detailEntries.push(["Placement", String(det.placement)]);
                        if (det.logoText) detailEntries.push(["Logo Text", String(det.logoText)]);
                        if (det.logoPosition) detailEntries.push(["Logo Position", String(det.logoPosition)]);
                        if (det.sizeMix) detailEntries.push(["Size Mix", String(det.sizeMix)]);
                        if (sizeObj) {
                          const s = Object.entries(sizeObj)
                            .filter(([, v]) => Number(v) > 0)
                            .map(([k, v]) => `${k}:${v}`)
                            .join(", ");
                          if (s) detailEntries.push(["Sizes", s]);
                        }
                        if (det.estimatedTotal) detailEntries.push(["Est. Total", String(det.estimatedTotal)]);
                        if (det.estimatedSubtotal) detailEntries.push(["Est. Subtotal", String(det.estimatedSubtotal)]);
                        if (det.designStyle) detailEntries.push(["Design Style", String(det.designStyle)]);
                        if (det.designText) detailEntries.push(["Brand / Text", String(det.designText)]);
                        if (det.uploadNotes) detailEntries.push(["Artwork Notes", String(det.uploadNotes)]);
                        if (det.designBrief) detailEntries.push(["Design Brief", String(det.designBrief)]);
                        if (det.notes) detailEntries.push(["Customer Notes", String(det.notes)]);
                        if (det.message) detailEntries.push(["Message", String(det.message)]);

                        return (
                          <div key={inq.id} className="card" style={{ marginBottom: "1rem" }}>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "0.5rem",
                                marginBottom: "0.5rem",
                              }}
                            >
                              <div>
                                <strong>{inq.customerName}</strong> ·{" "}
                                <span style={{ color: "var(--ink-muted)" }}>{inq.contact}</span>
                              </div>
                              <span className="admin-badge active">{inq.type}</span>
                            </div>
                            <div style={{ fontSize: "0.94rem", color: "var(--ink-muted)" }}>
                              {inq.garment ? `Garment: ${inq.garment} · ` : ""}
                              {inq.quantity ? `Qty: ${inq.quantity} pcs · ` : ""}
                              {inq.method ? `Method: ${inq.method} · ` : ""}
                              {inq.designOption || ""}
                            </div>
                            {bagItems.length > 0 ? (
                              <div className="summary-box" style={{ margin: "0.65rem 0 0", padding: "0.75rem 0.9rem" }}>
                                <div style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase" }}>
                                  Bulk Quote Bag Items ({bagItems.length})
                                </div>
                                {bagItems.map((bi, biIdx) => (
                                  <div key={biIdx} style={{ fontSize: "0.88rem", color: "var(--ink-muted)" }}>
                                    {String(bi.qty || 1)}× {String(bi.name || "")} ({String(bi.color || "")}) ·{" "}
                                    {String(bi.method || "")}{" "}
                                    {bi.sizes ? `· Sizes: ${String(bi.sizes)}` : ""}{" "}
                                    {bi.estUnit ? `· ${String(bi.estUnit)}/pc` : ""}
                                  </div>
                                ))}
                              </div>
                            ) : null}
                            {detailEntries.length > 0 ? (
                              <div
                                style={{
                                  marginTop: "0.55rem",
                                  paddingTop: "0.55rem",
                                  borderTop: "1px solid var(--border)",
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: "0.45rem 1.25rem",
                                  fontSize: "0.88rem",
                                  color: "var(--ink-muted)",
                                }}
                              >
                                {detailEntries.map(([label, val]) => (
                                  <span key={label}>
                                    <strong style={{ color: "var(--ink)" }}>{label}:</strong> {val}
                                  </span>
                                ))}
                              </div>
                            ) : null}
                            {inq.artworkUrl ? (
                              <div style={{ marginTop: "0.5rem" }}>
                                <a
                                  href={inq.artworkUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ textDecoration: "underline", color: "var(--ink)" }}
                                >
                                  View Uploaded Artwork (Cloudinary)
                                </a>
                              </div>
                            ) : null}
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "0.5rem",
                                marginTop: "0.5rem",
                              }}
                            >
                              <span style={{ fontSize: "0.82rem", color: "var(--ink-subtle)" }}>
                                Ref: {inq.id} · {new Date(inq.createdAt).toLocaleString()}
                              </span>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: "0.26rem 0.65rem", fontSize: "0.75rem" }}
                                onClick={() => handleDeleteInquiry(inq.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                ) : null}

                {/* TAB: SELECTED PEOPLE ACCESS (OWNER ONLY) */}
                {activeTab === "team" && user.role === "owner" ? (
                  <div>
                    <div className="form-panel" style={{ marginBottom: "1.5rem" }}>
                      <span className="eyebrow">Owner-Only Control</span>
                      <h2 className="display-md" style={{ margin: "0.35rem 0 0.5rem" }}>
                        Give Access to Selected People
                      </h2>
                      <p style={{ color: "var(--ink-muted)", marginTop: 0 }}>
                        Create a custom email and password for a selected person, choose which website tabs they are
                        allowed to edit, and share those login details with them.
                      </p>
                      {teamMsg ? (
                        <div className="notice-banner" style={{ marginBottom: "1rem", borderColor: "#0a0a0a" }}>
                          {teamMsg}
                        </div>
                      ) : null}
                      <form onSubmit={handleCreateTeamMember}>
                        <div className="form-grid">
                          <div className="form-group">
                            <label htmlFor="member-name">Person&apos;s Name / Role</label>
                            <input
                              id="member-name"
                              type="text"
                              className="form-control"
                              placeholder="e.g., Rahul · Store Manager"
                              value={memberName}
                              onChange={(e) => setMemberName(e.target.value)}
                              required
                            />
                          </div>
                          <div className="form-group">
                            <label htmlFor="member-email">Custom Email for Them</label>
                            <input
                              id="member-email"
                              type="email"
                              className="form-control"
                              placeholder="rahul@lamapparel.in"
                              value={memberEmail}
                              onChange={(e) => setMemberEmail(e.target.value)}
                              required
                            />
                          </div>
                        </div>
                        <div className="form-group">
                          <label htmlFor="member-password">Custom Password for Them (min. 6 characters)</label>
                          <input
                            id="member-password"
                            type="password"
                            minLength={6}
                            className="form-control"
                            placeholder="Create password to share with them"
                            value={memberPassword}
                            onChange={(e) => setMemberPassword(e.target.value)}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label>Allowed Website Sections</label>
                          <div className="admin-perm-grid">
                            {TAB_DEFS.filter((t) => !t.ownerOnly).map((t) => (
                              <label key={t.id} className="admin-perm-check">
                                <input
                                  type="checkbox"
                                  checked={memberPerms.includes(t.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setMemberPerms((prev) => [...prev, t.id]);
                                    } else {
                                      setMemberPerms((prev) => prev.filter((p) => p !== t.id));
                                    }
                                  }}
                                />
                                <span>{t.label}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                        <button type="submit" className="btn btn-accent">
                          Create Access &amp; Credentials
                        </button>
                      </form>
                    </div>

                    <h3 className="display-md" style={{ marginBottom: "0.85rem" }}>
                      People With Access ({team.length})
                    </h3>
                    {team.length === 0 ? (
                      <div className="notice-banner">
                        No selected people added yet. Create an email and password above to grant access.
                      </div>
                    ) : (
                      team.map((u) => (
                        <div key={u.id} className="admin-team-row">
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                              <strong>{u.name}</strong>
                              <span className={`admin-badge${u.active ? " active" : ""}`}>
                                {u.active ? "Active" : "Paused"}
                              </span>
                            </div>
                            <div style={{ color: "var(--ink-muted)", margin: "0.2rem 0 0.5rem" }}>{u.email}</div>
                            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                              {u.permissions.map((pid) => {
                                const def = TAB_DEFS.find((t) => t.id === pid);
                                return (
                                  <span key={pid} className="admin-badge">
                                    {def ? def.label : pid}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleToggleMember(u)}
                            >
                              {u.active ? "Pause Access" : "Enable Access"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => {
                                setResetTarget(u);
                                setResetNewPw("");
                              }}
                            >
                              Reset Password
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleDeleteMember(u)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                ) : null}

                {/* TAB: OWNER SECURITY */}
                {activeTab === "security" && user.role === "owner" ? (
                  <div className="form-panel" style={{ maxWidth: "620px" }}>
                    <span className="eyebrow">Owner Credentials</span>
                    <h2 className="display-md" style={{ margin: "0.4rem 0 0.6rem" }}>
                      Change Owner Email &amp; Password
                    </h2>
                    <p style={{ color: "var(--ink-muted)", marginTop: 0 }}>
                      Owner account: <strong>{user.email}</strong>. Verify your current password to update your custom
                      owner email or password.
                    </p>
                    {secMsg ? (
                      <div className="notice-banner" style={{ marginBottom: "1rem", borderColor: "#0a0a0a" }}>
                        {secMsg}
                      </div>
                    ) : null}
                    <form onSubmit={handleOwnerSecuritySubmit}>
                      <div className="form-group">
                        <label htmlFor="sec-current-pw">Current Password</label>
                        <input
                          id="sec-current-pw"
                          type="password"
                          className="form-control"
                          value={secCurrentPw}
                          onChange={(e) => setSecCurrentPw(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="sec-new-email">New Custom Owner Email</label>
                        <input
                          id="sec-new-email"
                          type="email"
                          className="form-control"
                          value={secNewEmail}
                          onChange={(e) => setSecNewEmail(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-grid">
                        <div className="form-group">
                          <label htmlFor="sec-new-pw">New Password (leave blank to keep current)</label>
                          <input
                            id="sec-new-pw"
                            type="password"
                            minLength={6}
                            className="form-control"
                            placeholder="Min. 6 characters"
                            value={secNewPw}
                            onChange={(e) => setSecNewPw(e.target.value)}
                          />
                        </div>
                        <div className="form-group">
                          <label htmlFor="sec-confirm-pw">Confirm New Password</label>
                          <input
                            id="sec-confirm-pw"
                            type="password"
                            minLength={6}
                            className="form-control"
                            placeholder="Re-enter new password"
                            value={secConfirmPw}
                            onChange={(e) => setSecConfirmPw(e.target.value)}
                          />
                        </div>
                      </div>
                      <button type="submit" className="btn btn-primary">
                        Update Owner Email &amp; Password
                      </button>
                    </form>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </section>
      </main>

      <div className={`admin-status-toast${toast ? " show" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>

      <Modal
        open={Boolean(resetTarget)}
        title={resetTarget ? `Reset Password — ${resetTarget.name}` : ""}
        onClose={() => setResetTarget(null)}
      >
        {resetTarget ? (
          <form onSubmit={handleResetMemberPassword}>
            <p style={{ marginTop: 0, color: "var(--ink-muted)" }}>
              Set a new password for <strong>{resetTarget.email}</strong>:
            </p>
            <div className="form-group">
              <label htmlFor="rm-new-pw">New Password (min. 6 characters)</label>
              <input
                id="rm-new-pw"
                type="password"
                minLength={6}
                className="form-control"
                value={resetNewPw}
                onChange={(e) => setResetNewPw(e.target.value)}
                required
              />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setResetTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-accent btn-sm">
                Update Password
              </button>
            </div>
          </form>
        ) : null}
      </Modal>

      <SiteFooter site={site} printMethods={printMethods} showAdminButton={false} />
    </>
  );
}

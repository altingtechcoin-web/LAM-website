import React from "react";
import Link from "next/link";
import type { PrintMethod, SiteContent } from "@/lib/types";

interface SiteFooterProps {
  site: SiteContent;
  printMethods: PrintMethod[];
  showAdminButton?: boolean;
}

export function SiteFooter({ site, printMethods, showAdminButton = true }: SiteFooterProps) {
  const cleanPhone = (site.phone || "7019344158").replace(/\s+/g, "");

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand-mark">
              <span className="brand-mark__logo">{site.brandName || "LAM"}</span>
            </div>
            <p style={{ color: "#a3a3a3", maxWidth: "34ch", marginTop: "0.75rem" }}>{site.footerBlurb}</p>
          </div>

          <div>
            <h4 className="footer-title">Print Capabilities</h4>
            <ul className="footer-list">
              {printMethods.map((m) => (
                <li key={m.id}>{m.name}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="footer-title">Studio Contact</h4>
            <ul className="footer-list">
              <li>{site.email}</li>
              <li>
                <a href={`tel:${cleanPhone}`}>{site.phone}</a>
              </li>
              <li>{site.hours}</li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>{site.copyrightText}</span>
          {showAdminButton ? (
            <Link
              href="/admin"
              className="btn btn-outline btn-sm"
              style={{ color: "#ffffff", backgroundColor: "transparent", borderColor: "rgba(255,255,255,0.35)" }}
            >
              Admin
            </Link>
          ) : null}
        </div>
      </div>
    </footer>
  );
}

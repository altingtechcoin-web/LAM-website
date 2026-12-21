import React from "react";
import type { Product, Silhouette } from "@/lib/types";

interface GarmentVisualProps {
  product?: Product | null;
  silhouette?: Silhouette;
  fillHex?: string;
  className?: string;
}

function isHexDark(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

export function GarmentVisual({ product, silhouette, fillHex = "#EFECE4", className }: GarmentVisualProps) {
  if (product && product.image && product.image.trim()) {
    return (
      <img
        src={product.image.trim()}
        alt={product.name || "LAM Clothing"}
        className={`product-photo${className ? ` ${className}` : ""}`}
        loading="lazy"
        decoding="async"
      />
    );
  }

  const shape = product?.silhouette || silhouette || "tee";
  const isDark = isHexDark(fillHex);
  const stroke = isDark ? "rgba(255,255,255,0.34)" : "rgba(10,10,10,0.28)";
  const detail = isDark ? "rgba(255,255,255,0.24)" : "rgba(10,10,10,0.18)";

  if (shape === "hoodie") {
    return (
      <svg viewBox="0 0 240 240" width="185" height="185" aria-hidden="true" className={className}>
        <path
          d="M84 36 C96 20, 144 20, 156 36 L166 56 L198 72 L212 128 L184 138 L174 96 L174 206 L66 206 L66 96 L56 138 L28 128 L42 72 L74 56 Z"
          fill={fillHex}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M86 52 Q120 74 154 52" fill="none" stroke={detail} strokeWidth="2" />
        <path d="M88 144 L152 144 L160 184 L80 184 Z" fill="none" stroke={detail} strokeWidth="1.8" strokeLinejoin="round" />
        <line x1="66" y1="194" x2="174" y2="194" stroke={detail} strokeWidth="2" />
      </svg>
    );
  }

  if (shape === "polo") {
    return (
      <svg viewBox="0 0 240 240" width="185" height="185" aria-hidden="true" className={className}>
        <path
          d="M84 44 L156 44 L196 68 L210 112 L178 124 L168 92 L168 204 L72 204 L72 92 L62 124 L30 112 L44 68 Z"
          fill={fillHex}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M86 44 L120 70 L154 44" fill="none" stroke={detail} strokeWidth="2.2" />
        <line x1="120" y1="70" x2="120" y2="104" stroke={detail} strokeWidth="2" />
        <circle cx="120" cy="81" r="2.2" fill={detail} />
        <circle cx="120" cy="95" r="2.2" fill={detail} />
      </svg>
    );
  }

  if (shape === "crew") {
    return (
      <svg viewBox="0 0 240 240" width="185" height="185" aria-hidden="true" className={className}>
        <path
          d="M84 46 Q120 64 156 46 L196 68 L212 130 L182 140 L170 96 L170 204 L70 204 L70 96 L58 140 L28 130 L44 68 Z"
          fill={fillHex}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M88 50 Q120 70 152 50" fill="none" stroke={detail} strokeWidth="2" />
        <path d="M112 62 L120 76 L128 62" fill="none" stroke={detail} strokeWidth="1.6" />
        <line x1="70" y1="192" x2="170" y2="192" stroke={detail} strokeWidth="2" />
      </svg>
    );
  }

  if (shape === "jacket") {
    return (
      <svg viewBox="0 0 240 240" width="185" height="185" aria-hidden="true" className={className}>
        <path
          d="M84 40 L156 40 L198 64 L214 134 L182 144 L172 98 L172 206 L68 206 L68 98 L58 144 L26 134 L42 64 Z"
          fill={fillHex}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <line x1="120" y1="54" x2="120" y2="206" stroke={detail} strokeWidth="2" />
        <rect x="78" y="136" width="32" height="42" rx="2" fill="none" stroke={detail} strokeWidth="1.8" />
        <rect x="130" y="136" width="32" height="42" rx="2" fill="none" stroke={detail} strokeWidth="1.8" />
        <rect x="134" y="88" width="24" height="28" rx="2" fill="none" stroke={detail} strokeWidth="1.6" />
      </svg>
    );
  }

  if (shape === "tote") {
    return (
      <svg viewBox="0 0 240 240" width="185" height="185" aria-hidden="true" className={className}>
        <path d="M86 86 C86 36, 154 36, 154 86" fill="none" stroke={stroke} strokeWidth="6" strokeLinecap="round" />
        <path
          d="M58 84 L182 84 L190 202 L50 202 Z"
          fill={fillHex}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <line x1="58" y1="100" x2="182" y2="100" stroke={detail} strokeWidth="1.6" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 240" width="185" height="185" aria-hidden="true" className={className}>
      <path
        d="M84 44 Q120 62 156 44 L198 68 L210 114 L178 124 L168 92 L168 204 L72 204 L72 92 L62 124 L30 114 L42 68 Z"
        fill={fillHex}
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M88 47 Q120 67 152 47" fill="none" stroke={detail} strokeWidth="2" />
    </svg>
  );
}

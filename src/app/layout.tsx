import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LAM — Ready-Made Clothing & Custom Printing",
  description:
    "Shop LAM's ready-made heavyweight garments or customise sourced clothing with your own logo or LAM studio design.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

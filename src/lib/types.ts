export type Silhouette = "tee" | "hoodie" | "polo" | "crew" | "jacket" | "tote";

export type AdminPermission = "home" | "products" | "customise" | "site" | "inquiries" | "team" | "security";

export interface ColorOption {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  silhouette: Silhouette;
  gsm: string;
  fabric: string;
  fit: string;
  readyPrice: number;
  customBasePrice: number;
  minCustomQty: number;
  badge: string;
  colors: string[];
  description: string;
  image: string;
}

export interface PrintMethod {
  id: string;
  name: string;
  note: string;
  surcharge: number;
}

export interface SiteContent {
  brandName: string;
  tagline: string;
  announcement: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  metric1Value: string;
  metric1Label: string;
  metric2Value: string;
  metric2Label: string;
  metric3Value: string;
  metric3Label: string;
  howEyebrow: string;
  howTitle: string;
  howSubtitle: string;
  pillar1Title: string;
  pillar1Desc: string;
  pillar1Cta: string;
  pillar2Title: string;
  pillar2Desc: string;
  pillar2Cta: string;
  customSectionEyebrow: string;
  customSectionTitle: string;
  optionAEyebrow: string;
  optionATitle: string;
  optionADesc: string;
  optionABullets: string[];
  optionACta: string;
  optionBEyebrow: string;
  optionBTitle: string;
  optionBDesc: string;
  optionBBullets: string[];
  optionBCta: string;
  collectionsEyebrow: string;
  collectionsTitle: string;
  collectionsSubtitle: string;
  customiseEyebrow: string;
  customiseTitle: string;
  customiseSubtitle: string;
  designServiceFee: number;
  quoteCta: string;
  letsTalkCta: string;
  footerBlurb: string;
  copyrightText: string;
  email: string;
  phone: string;
  hours: string;
}

export interface SitePayload {
  currency: string;
  site: SiteContent;
  colors: ColorOption[];
  products: Product[];
  printMethods: PrintMethod[];
  dbConnected?: boolean;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: "owner" | "member";
  permissions: AdminPermission[];
}

export interface TeamMemberPublic {
  id: string;
  name: string;
  email: string;
  role: "owner" | "member";
  permissions: AdminPermission[];
  active: boolean;
  createdAt: string;
}

export interface InquiryRecord {
  id: string;
  type: "quote" | "lets-talk" | "ready-made" | "custom-order";
  customerName: string;
  contact: string;
  garment: string;
  quantity: number;
  method: string;
  designOption: string;
  details: Record<string, unknown>;
  artworkUrl: string;
  createdAt: string;
}

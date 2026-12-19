import type { ColorOption, PrintMethod, Product, SiteContent } from "./types";

export const DEFAULT_CURRENCY = "\u20B9";

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brandName: "LAM",
  tagline: "Apparel Atelier",
  announcement:
    "Ready-made drops & bespoke custom printing — upload your own artwork or collaborate with LAM's in-house studio.",
  heroEyebrow: "Ready-Made & Bespoke Printing",
  heroTitle: "Architectural basics, printed to your identity.",
  heroSubtitle:
    "Shop LAM's ready-made heavyweight garments off the rack, or customise sourced clothing with your own logo—or have our design studio craft the artwork from scratch.",
  heroPrimaryCta: "Explore Collections",
  heroSecondaryCta: "Customise Your Clothing",
  metric1Value: "260–440",
  metric1Label: "GSM heavyweight fabrics",
  metric2Value: "2 Paths",
  metric2Label: "Your artwork or LAM-designed",
  metric3Value: "10+ Units",
  metric3Label: "Flexible custom runs",
  howEyebrow: "How We Work",
  howTitle: "Two ways to source with LAM",
  howSubtitle:
    "Whether you're picking up a ready-made essential or commissioning custom-printed apparel, every garment begins with premium fabric.",
  pillar1Title: "Ready-Made",
  pillar1Desc:
    "Curated seasonal silhouettes crafted in heavyweight organic cotton and loopback fleece, ready to ship.",
  pillar1Cta: "Explore Collections",
  pillar2Title: "Custom Clothing",
  pillar2Desc:
    "Upload your own logo or ask LAM to create original artwork printed onto sourced blanks.",
  pillar2Cta: "Customise Your Clothing",
  customSectionEyebrow: "Custom Printing Studio",
  customSectionTitle: "Bring your artwork, or let LAM design it",
  optionAEyebrow: "Option A · Client Artwork",
  optionATitle: "Provide your own logo or design",
  optionADesc:
    "Already have brand guidelines, vector logos, or finished graphics? Upload your files directly in our Customise studio, pick your placement and print finish, and preview it live on LAM's sourced garments.",
  optionABullets: [
    "Supports PNG, SVG, PDF, AI, and high-res mockups",
    "DTF, Vinyl, Sublimation, Screen Printing, and Acrylic Laser Cutting",
    "Digital placement proof before production begins",
  ],
  optionACta: "Upload Your Design",
  optionBEyebrow: "Option B · Studio Design",
  optionBTitle: "Ask LAM to design & print it",
  optionBDesc:
    "Starting from a rough idea, event theme, or brand mood? Share a brief with our team. We'll develop print-ready graphics, refine typography and colourways, and handle full production.",
  optionBBullets: [
    "Concept sketches & print-ready artwork creation",
    "Garment pairing & colour-matching guidance",
    "Seamless transition from design sign-off to print run",
  ],
  optionBCta: "Brief LAM Studio",
  collectionsEyebrow: "Ready-Made Collections",
  collectionsTitle: "Ready-to-wear essentials & blank foundations",
  collectionsSubtitle:
    "Browse our current ready-made silhouettes. Preview colourways, inspect fabric specs, reserve ready-made pieces, or jump straight into custom printing on any garment.",
  customiseEyebrow: "Custom Printing Studio",
  customiseTitle: "Customise Your Clothing",
  customiseSubtitle:
    "Pick a sourced LAM garment, choose your print method and placement, and either upload your own logo or ask LAM to create your artwork.",
  designServiceFee: 799,
  quoteCta: "Get a Quote",
  letsTalkCta: "Let's Talk",
  footerBlurb:
    "Ready-made apparel, sourced custom printing, and bespoke garment design for individuals and teams.",
  copyrightText: "© 2026 LAM Apparel. All rights reserved.",
  email: "arjun@lamapparel.in",
  phone: "7019344158",
  hours: "Mon–Fri · 9:00–18:00",
};

export const DEFAULT_COLORS: ColorOption[] = [
  { name: "Chalk", hex: "#EFECE4" },
  { name: "Obsidian", hex: "#1E1D1B" },
  { name: "Sienna", hex: "#9E4F34" },
  { name: "Forest", hex: "#2A3B32" },
  { name: "Slate", hex: "#4D5966" },
  { name: "Sand", hex: "#C8B8A2" },
];

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "lam-tee-260",
    sku: "LAM-RT01",
    name: "Atelier Heavyweight Tee",
    category: "Tees",
    silhouette: "tee",
    gsm: "260 GSM",
    fabric: "100% Combed Organic Cotton",
    fit: "Relaxed Boxy Fit",
    readyPrice: 899,
    customBasePrice: 649,
    minCustomQty: 10,
    badge: "Bestseller",
    colors: ["#EFECE4", "#1E1D1B", "#9E4F34", "#2A3B32"],
    description:
      "Dense single-jersey knit with dropped shoulders and a thick ribbed collar built for crisp screen prints and DTF.",
    image: "",
  },
  {
    id: "lam-hoodie-440",
    sku: "LAM-HD02",
    name: "Structured Loopback Hoodie",
    category: "Hoodies & Fleece",
    silhouette: "hoodie",
    gsm: "440 GSM",
    fabric: "85% Ring-Spun Cotton / 15% Recycled Poly",
    fit: "Oversized Drop-Shoulder",
    readyPrice: 1899,
    customBasePrice: 1399,
    minCustomQty: 10,
    badge: "Studio Favourite",
    colors: ["#1E1D1B", "#2A3B32", "#C8B8A2", "#4D5966"],
    description:
      "Double-lined hood without drawcords, heavyweight rib cuffs, and smooth face yarn ideal for vinyl, DTF, or screen printing.",
    image: "",
  },
  {
    id: "lam-polo-230",
    sku: "LAM-PL03",
    name: "Piqué Uniform Polo",
    category: "Workwear & Polos",
    silhouette: "polo",
    gsm: "230 GSM",
    fabric: "100% Mercerised Cotton Piqué",
    fit: "Tailored Everyday",
    readyPrice: 1099,
    customBasePrice: 799,
    minCustomQty: 15,
    badge: "Team Ready",
    colors: ["#1E1D1B", "#EFECE4", "#2A3B32", "#4D5966"],
    description:
      "Breathable honeycomb piqué with tonal placket buttons, engineered for hospitality, retail, and everyday teams.",
    image: "",
  },
  {
    id: "lam-crew-400",
    sku: "LAM-CR04",
    name: "Brushed Crewneck Sweatshirt",
    category: "Hoodies & Fleece",
    silhouette: "crew",
    gsm: "400 GSM",
    fabric: "100% Organic Cotton Fleece",
    fit: "Classic Relaxed",
    readyPrice: 1599,
    customBasePrice: 1199,
    minCustomQty: 10,
    badge: "Ready & Custom",
    colors: ["#C8B8A2", "#EFECE4", "#1E1D1B", "#9E4F34"],
    description:
      "Soft brushed interior with V-stitch collar detail and clean chest canvas for studio graphics or crests.",
    image: "",
  },
  {
    id: "lam-jacket-310",
    sku: "LAM-OW05",
    name: "Chore Workwear Overshirt",
    category: "Workwear & Polos",
    silhouette: "jacket",
    gsm: "310 GSM",
    fabric: "Heavy Cotton Canvas Twill",
    fit: "Structured Utility",
    readyPrice: 2299,
    customBasePrice: 1799,
    minCustomQty: 12,
    badge: "New Drop",
    colors: ["#2A3B32", "#1E1D1B", "#C8B8A2", "#4D5966"],
    description:
      "Three utility patch pockets, reinforced seams, and structured collar—ready off the rack or custom printed.",
    image: "",
  },
  {
    id: "lam-tote-340",
    sku: "LAM-AC06",
    name: "Gusset Studio Tote & Cap Set",
    category: "Accessories",
    silhouette: "tote",
    gsm: "340 GSM",
    fabric: "12oz Unbleached Duck Canvas",
    fit: "One Size",
    readyPrice: 599,
    customBasePrice: 399,
    minCustomQty: 25,
    badge: "Event Pack",
    colors: ["#EFECE4", "#1E1D1B", "#2A3B32"],
    description:
      "Heavy-duty event and retail tote built for bold brand graphics, welcome kits, and merchandise bundles.",
    image: "",
  },
];

export const DEFAULT_PRINT_METHODS: PrintMethod[] = [
  {
    id: "dtf",
    name: "DTF Printing",
    note: "Full-colour direct-to-film transfers with crisp detail",
    surcharge: 80,
  },
  {
    id: "vinyl",
    name: "Vinyl Printing",
    note: "Sharp cut heat-transfer vinyl for names, numbers & logos",
    surcharge: 75,
  },
  {
    id: "sublimation",
    name: "Sublimation",
    note: "All-over & vibrant dye-infused prints on poly blends",
    surcharge: 95,
  },
  {
    id: "screen",
    name: "Screen Printing",
    note: "Durable rich ink ideal for 15+ unit runs",
    surcharge: 65,
  },
  {
    id: "acrylic-laser",
    name: "Acrylic Laser Cutting",
    note: "Precision laser-cut acrylic tags, badges & display pieces",
    surcharge: 120,
  },
];

export const DEFAULT_OWNER_EMAIL = "vishnu@LAMowner.in";
export const DEFAULT_OWNER_INITIAL_PASSWORD = "vishnu@123";

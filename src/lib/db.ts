import { neon } from "@neondatabase/serverless";
import { randomUUID } from "crypto";
import { getSessionCookieToken, hashPassword, verifyPassword, verifySessionToken } from "./auth";
import {
  DEFAULT_COLORS,
  DEFAULT_CURRENCY,
  DEFAULT_OWNER_EMAIL,
  DEFAULT_OWNER_INITIAL_PASSWORD,
  DEFAULT_PRINT_METHODS,
  DEFAULT_PRODUCTS,
  DEFAULT_SITE_CONTENT,
} from "./defaults";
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
} from "./types";

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return neon(url);
}

let initPromise: Promise<void> | null = null;

export async function ensureSchemaAndSeed(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const sql = getSql();

    await sql`
      CREATE TABLE IF NOT EXISTS site_settings (
        id INTEGER PRIMARY KEY DEFAULT 1,
        currency TEXT NOT NULL DEFAULT '₹',
        site_json JSONB NOT NULL,
        colors_json JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        sku TEXT NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        silhouette TEXT NOT NULL DEFAULT 'tee',
        gsm TEXT NOT NULL DEFAULT '',
        fabric TEXT NOT NULL DEFAULT '',
        fit TEXT NOT NULL DEFAULT '',
        ready_price INTEGER NOT NULL DEFAULT 0,
        custom_base_price INTEGER NOT NULL DEFAULT 0,
        min_custom_qty INTEGER NOT NULL DEFAULT 10,
        badge TEXT NOT NULL DEFAULT '',
        colors JSONB NOT NULL DEFAULT '[]'::jsonb,
        description TEXT NOT NULL DEFAULT '',
        image_url TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS print_methods (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        surcharge INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS admin_users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        role TEXT NOT NULL DEFAULT 'member',
        salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS inquiries (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        customer_name TEXT NOT NULL,
        contact TEXT NOT NULL,
        garment TEXT NOT NULL DEFAULT '',
        quantity INTEGER NOT NULL DEFAULT 1,
        method TEXT NOT NULL DEFAULT '',
        design_option TEXT NOT NULL DEFAULT '',
        details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        artwork_url TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    const existingSettings = await sql`SELECT id FROM site_settings WHERE id = 1`;
    if (existingSettings.length === 0) {
      await sql`
        INSERT INTO site_settings (id, currency, site_json, colors_json)
        VALUES (1, ${DEFAULT_CURRENCY}, ${JSON.stringify(DEFAULT_SITE_CONTENT)}::jsonb, ${JSON.stringify(DEFAULT_COLORS)}::jsonb)
      `;
    }

    const existingProducts = await sql`SELECT COUNT(*)::int AS count FROM products`;
    if (Number(existingProducts[0]?.count || 0) === 0) {
      for (let i = 0; i < DEFAULT_PRODUCTS.length; i++) {
        const p = DEFAULT_PRODUCTS[i];
        await sql`
          INSERT INTO products (
            id, sku, name, category, silhouette, gsm, fabric, fit,
            ready_price, custom_base_price, min_custom_qty, badge,
            colors, description, image_url, sort_order
          ) VALUES (
            ${p.id}, ${p.sku}, ${p.name}, ${p.category}, ${p.silhouette}, ${p.gsm}, ${p.fabric}, ${p.fit},
            ${p.readyPrice}, ${p.customBasePrice}, ${p.minCustomQty}, ${p.badge},
            ${JSON.stringify(p.colors)}::jsonb, ${p.description}, ${p.image}, ${i}
          )
        `;
      }
    }

    const existingMethods = await sql`SELECT COUNT(*)::int AS count FROM print_methods`;
    if (Number(existingMethods[0]?.count || 0) === 0) {
      for (let i = 0; i < DEFAULT_PRINT_METHODS.length; i++) {
        const m = DEFAULT_PRINT_METHODS[i];
        await sql`
          INSERT INTO print_methods (id, name, note, surcharge, sort_order)
          VALUES (${m.id}, ${m.name}, ${m.note}, ${m.surcharge}, ${i})
        `;
      }
    }

    const existingOwner = await sql`SELECT id FROM admin_users WHERE role = 'owner' LIMIT 1`;
    if (existingOwner.length === 0) {
      const { salt, hash } = hashPassword(DEFAULT_OWNER_EMAIL, DEFAULT_OWNER_INITIAL_PASSWORD);
      const ownerPerms: AdminPermission[] = ["home", "products", "customise", "site", "inquiries", "team", "security"];
      await sql`
        INSERT INTO admin_users (id, name, email, role, salt, password_hash, permissions, active)
        VALUES (
          'owner-1',
          'Owner',
          ${DEFAULT_OWNER_EMAIL.toLowerCase()},
          'owner',
          ${salt},
          ${hash},
          ${JSON.stringify(ownerPerms)}::jsonb,
          TRUE
        )
      `;
    }
  })().catch((err) => {
    initPromise = null;
    throw err;
  });

  return initPromise;
}

export async function getPublicSiteData(): Promise<SitePayload> {
  if (!isDatabaseConfigured()) {
    return {
      currency: DEFAULT_CURRENCY,
      site: DEFAULT_SITE_CONTENT,
      colors: DEFAULT_COLORS,
      products: DEFAULT_PRODUCTS,
      printMethods: DEFAULT_PRINT_METHODS,
      dbConnected: false,
    };
  }

  await ensureSchemaAndSeed();
  const sql = getSql();

  const [settingsRows, productRows, methodRows] = await Promise.all([
    sql`SELECT currency, site_json, colors_json FROM site_settings WHERE id = 1 LIMIT 1`,
    sql`SELECT * FROM products ORDER BY sort_order ASC, updated_at DESC`,
    sql`SELECT * FROM print_methods ORDER BY sort_order ASC`,
  ]);

  const settings = settingsRows[0];
  const site: SiteContent = {
    ...DEFAULT_SITE_CONTENT,
    ...((settings?.site_json as Partial<SiteContent>) || {}),
  };

  const products: Product[] = productRows.map((row) => ({
    id: String(row.id),
    sku: String(row.sku),
    name: String(row.name),
    category: String(row.category),
    silhouette: (String(row.silhouette) as Silhouette) || "tee",
    gsm: String(row.gsm || ""),
    fabric: String(row.fabric || ""),
    fit: String(row.fit || ""),
    readyPrice: Number(row.ready_price) || 0,
    customBasePrice: Number(row.custom_base_price) || 0,
    minCustomQty: Number(row.min_custom_qty) || 10,
    badge: String(row.badge || ""),
    colors: Array.isArray(row.colors) ? (row.colors as string[]) : ["#EFECE4"],
    description: String(row.description || ""),
    image: String(row.image_url || ""),
  }));

  const printMethods: PrintMethod[] = methodRows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    note: String(row.note || ""),
    surcharge: Number(row.surcharge) || 0,
  }));

  return {
    currency: String(settings?.currency || DEFAULT_CURRENCY),
    site,
    colors: Array.isArray(settings?.colors_json)
      ? (settings.colors_json as typeof DEFAULT_COLORS)
      : DEFAULT_COLORS,
    products,
    printMethods,
    dbConnected: true,
  };
}

export async function authenticateUser(email: string, password: string): Promise<SessionUser | null> {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not configured.");
  }
  await ensureSchemaAndSeed();
  const sql = getSql();
  const normalized = email.trim().toLowerCase();

  const rows = await sql`
    SELECT id, name, email, role, salt, password_hash, permissions, active
    FROM admin_users
    WHERE LOWER(email) = ${normalized}
    LIMIT 1
  `;

  const row = rows[0];
  if (!row || !row.active) return null;

  const valid = verifyPassword(normalized, password, String(row.salt), String(row.password_hash));
  if (!valid) return null;

  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: row.role === "owner" ? "owner" : "member",
    permissions: Array.isArray(row.permissions) ? (row.permissions as AdminPermission[]) : [],
  };
}

export async function getSessionUser(): Promise<SessionUser | null> {
  if (!isDatabaseConfigured()) return null;
  const token = await getSessionCookieToken();
  const parsed = verifySessionToken(token);
  if (!parsed) return null;

  await ensureSchemaAndSeed();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, email, role, permissions, active
    FROM admin_users
    WHERE id = ${parsed.id} AND active = TRUE
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;

  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: row.role === "owner" ? "owner" : "member",
    permissions: Array.isArray(row.permissions) ? (row.permissions as AdminPermission[]) : [],
  };
}

export async function updateSiteSettings(currency: string, sitePatch: Partial<SiteContent>): Promise<void> {
  await ensureSchemaAndSeed();
  const sql = getSql();
  const current = await getPublicSiteData();
  const mergedSite: SiteContent = {
    ...current.site,
    ...sitePatch,
  };
  await sql`
    UPDATE site_settings
    SET currency = ${currency || DEFAULT_CURRENCY},
        site_json = ${JSON.stringify(mergedSite)}::jsonb,
        updated_at = NOW()
    WHERE id = 1
  `;
}

export async function replaceProducts(products: Product[]): Promise<void> {
  await ensureSchemaAndSeed();
  const sql = getSql();
  const ids = products.map((p) => p.id);

  if (ids.length === 0) {
    await sql`DELETE FROM products`;
  } else {
    const existing = await sql`SELECT id FROM products`;
    for (const row of existing) {
      if (!ids.includes(String(row.id))) {
        await sql`DELETE FROM products WHERE id = ${String(row.id)}`;
      }
    }
  }

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    await sql`
      INSERT INTO products (
        id, sku, name, category, silhouette, gsm, fabric, fit,
        ready_price, custom_base_price, min_custom_qty, badge,
        colors, description, image_url, sort_order, updated_at
      ) VALUES (
        ${p.id}, ${p.sku}, ${p.name}, ${p.category}, ${p.silhouette}, ${p.gsm}, ${p.fabric}, ${p.fit},
        ${Math.max(0, Math.round(p.readyPrice))}, ${Math.max(0, Math.round(p.customBasePrice))},
        ${Math.max(1, Math.round(p.minCustomQty))}, ${p.badge},
        ${JSON.stringify(p.colors)}::jsonb, ${p.description}, ${p.image || ""}, ${i}, NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        sku = EXCLUDED.sku,
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        silhouette = EXCLUDED.silhouette,
        gsm = EXCLUDED.gsm,
        fabric = EXCLUDED.fabric,
        fit = EXCLUDED.fit,
        ready_price = EXCLUDED.ready_price,
        custom_base_price = EXCLUDED.custom_base_price,
        min_custom_qty = EXCLUDED.min_custom_qty,
        badge = EXCLUDED.badge,
        colors = EXCLUDED.colors,
        description = EXCLUDED.description,
        image_url = EXCLUDED.image_url,
        sort_order = EXCLUDED.sort_order,
        updated_at = NOW()
    `;
  }
}

export async function replacePrintMethods(methods: PrintMethod[]): Promise<void> {
  await ensureSchemaAndSeed();
  const sql = getSql();
  const ids = methods.map((m) => m.id);
  const existing = await sql`SELECT id FROM print_methods`;
  for (const row of existing) {
    if (!ids.includes(String(row.id))) {
      await sql`DELETE FROM print_methods WHERE id = ${String(row.id)}`;
    }
  }

  for (let i = 0; i < methods.length; i++) {
    const m = methods[i];
    await sql`
      INSERT INTO print_methods (id, name, note, surcharge, sort_order)
      VALUES (${m.id}, ${m.name}, ${m.note}, ${Math.max(0, Math.round(m.surcharge))}, ${i})
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        note = EXCLUDED.note,
        surcharge = EXCLUDED.surcharge,
        sort_order = EXCLUDED.sort_order
    `;
  }
}

export async function listTeamMembers(): Promise<TeamMemberPublic[]> {
  await ensureSchemaAndSeed();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, email, role, permissions, active, created_at
    FROM admin_users
    WHERE role = 'member'
    ORDER BY created_at DESC
  `;
  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: "member",
    permissions: Array.isArray(row.permissions) ? (row.permissions as AdminPermission[]) : [],
    active: Boolean(row.active),
    createdAt: new Date(String(row.created_at)).toISOString(),
  }));
}

export async function createTeamMember(input: {
  name: string;
  email: string;
  password: string;
  permissions: AdminPermission[];
}): Promise<TeamMemberPublic> {
  await ensureSchemaAndSeed();
  const sql = getSql();
  const cleanEmail = input.email.trim().toLowerCase();

  const existing = await sql`SELECT id FROM admin_users WHERE LOWER(email) = ${cleanEmail} LIMIT 1`;
  if (existing.length > 0) {
    throw new Error("An account with this email already exists.");
  }

  const safePerms = input.permissions.filter((p) => p !== "team" && p !== "security");
  const { salt, hash } = hashPassword(cleanEmail, input.password);
  const id = `member-${randomUUID()}`;

  await sql`
    INSERT INTO admin_users (id, name, email, role, salt, password_hash, permissions, active)
    VALUES (${id}, ${input.name.trim()}, ${cleanEmail}, 'member', ${salt}, ${hash}, ${JSON.stringify(safePerms)}::jsonb, TRUE)
  `;

  return {
    id,
    name: input.name.trim(),
    email: cleanEmail,
    role: "member",
    permissions: safePerms,
    active: true,
    createdAt: new Date().toISOString(),
  };
}

export async function updateTeamMember(
  id: string,
  patch: { active?: boolean; password?: string; permissions?: AdminPermission[] }
): Promise<void> {
  await ensureSchemaAndSeed();
  const sql = getSql();
  const rows = await sql`SELECT id, email, active, permissions FROM admin_users WHERE id = ${id} AND role = 'member' LIMIT 1`;
  const existing = rows[0];
  if (!existing) throw new Error("Team member not found.");

  if (typeof patch.active === "boolean") {
    await sql`UPDATE admin_users SET active = ${patch.active}, updated_at = NOW() WHERE id = ${id}`;
  }

  if (Array.isArray(patch.permissions)) {
    const safePerms = patch.permissions.filter((p) => p !== "team" && p !== "security");
    await sql`UPDATE admin_users SET permissions = ${JSON.stringify(safePerms)}::jsonb, updated_at = NOW() WHERE id = ${id}`;
  }

  if (patch.password && patch.password.length >= 6) {
    const { salt, hash } = hashPassword(String(existing.email), patch.password);
    await sql`UPDATE admin_users SET salt = ${salt}, password_hash = ${hash}, updated_at = NOW() WHERE id = ${id}`;
  }
}

export async function deleteTeamMember(id: string): Promise<void> {
  await ensureSchemaAndSeed();
  const sql = getSql();
  await sql`DELETE FROM admin_users WHERE id = ${id} AND role = 'member'`;
}

export async function updateOwnerCredentials(input: {
  ownerId: string;
  currentPassword: string;
  newEmail: string;
  newPassword?: string;
}): Promise<{ id: string; email: string }> {
  await ensureSchemaAndSeed();
  const sql = getSql();
  const rows = await sql`
    SELECT id, email, salt, password_hash
    FROM admin_users
    WHERE id = ${input.ownerId} AND role = 'owner'
    LIMIT 1
  `;
  const owner = rows[0];
  if (!owner) throw new Error("Owner account not found.");

  const valid = verifyPassword(
    String(owner.email),
    input.currentPassword,
    String(owner.salt),
    String(owner.password_hash)
  );
  if (!valid) throw new Error("Current password is incorrect.");

  const cleanNewEmail = input.newEmail.trim().toLowerCase();
  const finalPw = input.newPassword && input.newPassword.length >= 6 ? input.newPassword : input.currentPassword;
  const { salt, hash } = hashPassword(cleanNewEmail, finalPw);

  await sql`
    UPDATE admin_users
    SET email = ${cleanNewEmail}, salt = ${salt}, password_hash = ${hash}, updated_at = NOW()
    WHERE id = ${input.ownerId}
  `;

  return { id: String(owner.id), email: cleanNewEmail };
}

export async function createInquiry(input: {
  type: InquiryRecord["type"];
  customerName: string;
  contact: string;
  garment?: string;
  quantity?: number;
  method?: string;
  designOption?: string;
  details?: Record<string, unknown>;
  artworkUrl?: string;
}): Promise<InquiryRecord> {
  const id = `LAM-${Date.now().toString(36).toUpperCase().slice(-5)}-${randomUUID().slice(0, 4).toUpperCase()}`;
  const record: InquiryRecord = {
    id,
    type: input.type,
    customerName: input.customerName.trim(),
    contact: input.contact.trim(),
    garment: (input.garment || "").trim(),
    quantity: Math.max(1, Number(input.quantity) || 1),
    method: (input.method || "").trim(),
    designOption: (input.designOption || "").trim(),
    details: input.details || {},
    artworkUrl: (input.artworkUrl || "").trim(),
    createdAt: new Date().toISOString(),
  };

  if (!isDatabaseConfigured()) {
    return record;
  }

  await ensureSchemaAndSeed();
  const sql = getSql();
  await sql`
    INSERT INTO inquiries (
      id, type, customer_name, contact, garment, quantity,
      method, design_option, details_json, artwork_url
    ) VALUES (
      ${record.id}, ${record.type}, ${record.customerName}, ${record.contact},
      ${record.garment}, ${record.quantity}, ${record.method}, ${record.designOption},
      ${JSON.stringify(record.details)}::jsonb, ${record.artworkUrl}
    )
  `;

  return record;
}

export async function listInquiries(): Promise<InquiryRecord[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchemaAndSeed();
  const sql = getSql();
  const rows = await sql`
    SELECT id, type, customer_name, contact, garment, quantity, method, design_option, details_json, artwork_url, created_at
    FROM inquiries
    ORDER BY created_at DESC
    LIMIT 100
  `;
  return rows.map((row) => ({
    id: String(row.id),
    type: String(row.type) as InquiryRecord["type"],
    customerName: String(row.customer_name),
    contact: String(row.contact),
    garment: String(row.garment || ""),
    quantity: Number(row.quantity) || 1,
    method: String(row.method || ""),
    designOption: String(row.design_option || ""),
    details: (row.details_json as Record<string, unknown>) || {},
    artworkUrl: String(row.artwork_url || ""),
    createdAt: new Date(String(row.created_at)).toISOString(),
  }));
}

export async function deleteInquiry(id: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  await ensureSchemaAndSeed();
  const sql = getSql();
  await sql`DELETE FROM inquiries WHERE id = ${id}`;
}

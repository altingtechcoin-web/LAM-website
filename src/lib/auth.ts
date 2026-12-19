import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import type { AdminPermission, SessionUser } from "./types";

export const SESSION_COOKIE_NAME = "lam_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "lam-dev-fallback-secret-set-AUTH_SECRET-in-production"
  );
}

export function hashPassword(email: string, password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || randomBytes(16).toString("hex");
  const normalizedEmail = email.trim().toLowerCase();
  const derived = scryptSync(`${normalizedEmail}::${password}`, salt, 64).toString("hex");
  return { salt, hash: derived };
}

export function verifyPassword(email: string, password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(email, password, salt);
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

interface TokenPayload {
  id: string;
  email: string;
  exp: number;
}

export function signSessionToken(user: { id: string; email: string }): string {
  const payload: TokenPayload = {
    id: user.id,
    email: user.email,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getAuthSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): TokenPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = createHmac("sha256", getAuthSecret()).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as TokenPayload;
    if (!parsed.id || !parsed.email || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getSessionCookieToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value;
}

export function hasPermission(user: SessionUser | null, required?: AdminPermission): boolean {
  if (!user) return false;
  if (user.role === "owner") return true;
  if (!required) return true;
  return user.permissions.includes(required);
}

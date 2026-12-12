import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import { audit, rateLimit } from "./repo";

/**
 * Founder-only authentication. There is exactly one admin account, defined by environment variables:
 *   ADMIN_USERNAME, ADMIN_PASSWORD_HASH (bcrypt; generate with `npm run hash-password`), SESSION_SECRET (>= 32 chars).
 * There is no registration route. Sessions are signed JWTs in an httpOnly, SameSite=Strict cookie.
 */
const COOKIE = "pb_admin";
const SESSION_HOURS = 8;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set to at least 32 characters");
  return new TextEncoder().encode(s);
}

export function adminConfigured() {
  return Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD_HASH && (process.env.SESSION_SECRET?.length ?? 0) >= 32);
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export async function verifyFounderPassword(password: string) {
  const stored = process.env.ADMIN_PASSWORD_HASH;
  if (!stored) return false;
  // Stored as "b64:<base64 of bcrypt hash>" because .env loaders expand "$" characters inside raw bcrypt hashes.
  const hash = stored.startsWith("b64:") ? Buffer.from(stored.slice(4), "base64").toString("utf8") : stored;
  return bcrypt.compare(password, hash);
}

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function login(username: string, password: string): Promise<LoginResult> {
  if (!adminConfigured()) return { ok: false, error: "Admin login is not configured on the server." };
  const ip = await clientIp();
  if (!(await rateLimit("login", ip, 5, 15 * 60))) {
    await audit("system", "admin.login.rate_limited", null, null, {});
    return { ok: false, error: "Too many attempts. Try again in 15 minutes." };
  }
  const userOk = safeEqual(username.trim().toLowerCase(), process.env.ADMIN_USERNAME!.trim().toLowerCase());
  const passOk = await verifyFounderPassword(password);
  if (!userOk || !passOk) {
    await audit("anonymous", "admin.login.failed", null, null, {});
    return { ok: false, error: "Incorrect username or password." };
  }
  const token = await new SignJWT({ role: "founder" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(process.env.ADMIN_USERNAME!)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  await audit("founder", "admin.login.success", null, null, {});
  return { ok: true };
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

export async function getFounder(): Promise<{ username: string } | null> {
  if (!adminConfigured()) return null;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.role !== "founder" || payload.sub !== process.env.ADMIN_USERNAME) return null;
    return { username: payload.sub as string };
  } catch {
    return null;
  }
}

/** Use at the top of every admin page and server action. Redirects to login if not authenticated. */
export async function requireFounder() {
  const f = await getFounder();
  if (!f) redirect("/admin/login");
  return f;
}

/** For route handlers: returns null instead of redirecting. */
export async function founderOrNull() {
  return getFounder();
}

import "server-only";

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Admin authentication for the ministry dashboard.
 *
 * - Access is enabled only when ADMIN_PASSWORD is configured (set it in Vercel).
 * - Sessions are opaque HMAC-SHA256 signed tokens stored in an httpOnly cookie.
 * - Nothing here trusts the client; every admin API route re-verifies the token.
 */

export const ADMIN_SESSION_COOKIE = "epm_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
const TOKEN_VERSION = "v2";

export type AdminRole = "super" | "editor";

export interface AdminSession {
  role: AdminRole;
  exp: number;
}

interface AdminSessionPayload {
  v: string;
  r: AdminRole;
  exp: number; // epoch milliseconds
  n: string; // nonce
}

function sessionSecret(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  const explicitSecret = process.env.ADMIN_SESSION_SECRET;
  if (explicitSecret && explicitSecret.length >= 16) return explicitSecret;
  // Derive a stable secret from the admin password when no explicit secret exists.
  return createHash("sha256").update(`epm-admin-session:${password}`).digest("hex");
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function isEditorConfigured(): boolean {
  return Boolean(process.env.EDITOR_PASSWORD);
}

function sign(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function encodePayload(payload: AdminSessionPayload): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodePayload(encoded: string): AdminSessionPayload | null {
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as AdminSessionPayload;
    if (parsed?.v !== TOKEN_VERSION || typeof parsed.exp !== "number" || typeof parsed.n !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createAdminSessionToken(role: AdminRole): { token: string; expiresAt: Date } | null {
  const secret = sessionSecret();
  if (!secret) return null;
  const payload: AdminSessionPayload = {
    v: TOKEN_VERSION,
    r: role,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
    n: randomBytes(16).toString("base64url"),
  };
  const body = encodePayload(payload);
  return { token: `${body}.${sign(body, secret)}`, expiresAt: new Date(payload.exp) };
}

/** Verifies the signed session token and returns its role, or null. */
export function verifyAdminSessionToken(token: string | undefined | null): AdminRole | null {
  if (!token || typeof token !== "string") return null;
  const secret = sessionSecret();
  if (!secret) return null;
  const dotIndex = token.lastIndexOf(".");
  if (dotIndex <= 0) return null;
  const body = token.slice(0, dotIndex);
  const signature = token.slice(dotIndex + 1);
  const expected = sign(body, secret);
  const supplied = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (supplied.length !== expectedBuffer.length) return null;
  if (!timingSafeEqual(supplied, expectedBuffer)) return null;
  const payload = decodePayload(body);
  if (!payload) return null;
  if (payload.exp <= Date.now()) return null;
  return payload.r;
}

/** Constant-time password comparison; returns the matched role or null. */
export function resolveAdminPassword(candidate: string): AdminRole | null {
  if (typeof candidate !== "string" || candidate.length === 0) return null;
  const superPassword = process.env.ADMIN_PASSWORD;
  const editorPassword = process.env.EDITOR_PASSWORD;
  const digest = (value: string) => Buffer.from(createHash("sha256").update(value).digest());

  if (superPassword && timingSafeEqual(digest(candidate), digest(superPassword))) {
    return "super";
  }
  if (editorPassword && timingSafeEqual(digest(candidate), digest(editorPassword))) {
    return "editor";
  }
  return null;
}

/* ── Login throttling (per process, per IP) ─────────────────────────── */

const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map<string, { count: number; resetAt: number }>();

export function isLoginThrottled(key: string): boolean {
  const entry = attempts.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    attempts.delete(key);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

export function recordLoginFailure(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.count += 1;
}

export function clearLoginFailures(key: string): void {
  attempts.delete(key);
}

/** Coarse client key for throttling; never stores full IP beyond the process. */
export function loginThrottleKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return forwarded.split(",")[0]?.trim() || "unknown";
}

/* ── Session cookie options ─────────────────────────────────────────── */

export function adminSessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true as const,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

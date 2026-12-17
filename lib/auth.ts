import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "mr_admin";
const MAX_AGE_SECONDS = 60 * 60 * 12;

function secret(): string | null {
  const value = process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD;
  if (value && value.trim()) return value.trim();
  // A public default would let anyone forge an admin cookie in production.
  return process.env.NODE_ENV === "production" ? null : "dev-secret-change-me";
}

export function configuredPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (password && password.trim()) return password.trim();
  // Never fall back to a known password in production.
  return process.env.NODE_ENV === "production" ? null : "admin";
}

export function checkPassword(input: string): boolean {
  const password = configuredPassword();
  if (!password) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(password);
  return a.length === b.length && timingSafeEqual(a, b);
}

function sign(payload: string): string | null {
  const key = secret();
  if (!key) return null;
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function createToken(): string {
  const payload = `v1.${Date.now() + MAX_AGE_SECONDS * 1000}`;
  const signature = sign(payload);
  if (!signature) throw new Error("ADMIN_SECRET o ADMIN_PASSWORD no configurados");
  return `${payload}.${signature}`;
}

export function verifyToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [version, expires, signature] = parts;
  if (version !== "v1") return false;
  if (!/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
  const expected = sign(`${version}.${expires}`);
  if (!expected) return false;
  const given = Buffer.from(signature);
  const want = Buffer.from(expected);
  return given.length === want.length && timingSafeEqual(given, want);
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return verifyToken(store.get(COOKIE)?.value);
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function startSession(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, createToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

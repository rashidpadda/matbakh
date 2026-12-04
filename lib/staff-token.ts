import { createHmac, timingSafeEqual } from "crypto";
import type { StaffRole } from "@/lib/types";

export const STAFF_COOKIE = "matbakh_staff";

export function staffSecret() {
  if (process.env.STAFF_AUTH_SECRET) return process.env.STAFF_AUTH_SECRET;
  if (process.env.NODE_ENV !== "production") return "dev-only-matbakh-staff-secret";
  return null;
}

export function signStaffToken(role: StaffRole) {
  const secret = staffSecret();
  if (!secret) return null;
  const exp = Date.now() + 1000 * 60 * 60 * 12;
  const payload = `${role}.${exp}`;
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyStaffToken(token: string | undefined | null): StaffRole | null {
  if (!token) return null;
  const secret = staffSecret();
  if (!secret) return null;
  const [role, exp, sig] = token.split(".");
  if ((role !== "admin" && role !== "kitchen") || !exp || !sig) return null;
  const expected = createHmac("sha256", secret).update(`${role}.${exp}`).digest("base64url");
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  if (!Number.isFinite(Number(exp)) || Number(exp) < Date.now()) return null;
  return role;
}

export function pinFor(role: StaffRole) {
  const fromEnv = role === "admin" ? process.env.DEMO_ADMIN_PIN : process.env.DEMO_KITCHEN_PIN;
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV === "production") return null;
  return role === "admin" ? "2468" : "1357";
}

export function pinsMatch(input: string, expected: string) {
  const left = createHmac("sha256", "matbakh-pin").update(input).digest();
  const right = createHmac("sha256", "matbakh-pin").update(expected).digest();
  return timingSafeEqual(left, right);
}

export function roleCanAccess(role: StaffRole | null, area: "kitchen" | "admin") {
  if (!role) return false;
  if (role === "admin") return true;
  return area === "kitchen";
}

export function safeNextPath(value: string | null, locale: string) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return `/${locale}/kitchen`;
  }
  if (!value.startsWith(`/${locale}/`)) return `/${locale}/kitchen`;
  return value;
}

export const staffCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 12,
};

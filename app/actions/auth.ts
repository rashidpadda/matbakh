"use server";

import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import {
  pinFor,
  pinsMatch,
  safeNextPath,
  signStaffToken,
  STAFF_COOKIE,
  staffCookieOptions,
} from "@/lib/staff-token";
import { getStaffRole } from "@/lib/server/auth";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";
import type { Locale, StaffRole } from "@/lib/types";

export async function loginWithPin(pin: string, locale: Locale, nextPath: string, area: "admin" | "any" = "any") {
  const adminPin = pinFor("admin");
  const kitchenPin = pinFor("kitchen");
  let role: StaffRole | null = null;
  if (adminPin && pinsMatch(pin.trim(), adminPin)) role = "admin";
  else if (area !== "admin" && kitchenPin && pinsMatch(pin.trim(), kitchenPin)) role = "kitchen";
  if (!role) return { ok: false as const, error: area === "admin" ? "role" as const : "pin" as const };
  const token = signStaffToken(role);
  if (!token) return { ok: false as const, error: "secret" as const };
  const jar = await cookies();
  jar.set(STAFF_COOKIE, token, staffCookieOptions);
  return { ok: true as const, role, next: safeNextPath(nextPath, locale) };
}

export async function loginWithPassword(
  email: string,
  password: string,
  locale: Locale,
  nextPath: string,
  required: "admin" | "any" = "any",
) {
  if (!isSupabaseConfigured()) return { ok: false as const, error: "supabase" as const };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false as const, error: "supabase" as const };
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { ok: false as const, error: "credentials" as const };
  const role = await getStaffRole();
  if (!role || (required === "admin" && role !== "admin")) {
    await supabase.auth.signOut();
    return { ok: false as const, error: "role" as const };
  }
  const next = safeNextPath(nextPath, locale);
  return { ok: true as const, role, next: required === "admin" && !next.includes("/admin") ? `/${locale}/admin` : next };
}

export async function logout(locale: Locale, desk: "admin" | "staff" = "staff") {
  const jar = await cookies();
  jar.delete(STAFF_COOKIE);
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect({ href: desk === "admin" ? "/admin/login" : "/login", locale });
}

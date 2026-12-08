import createMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { supabasePublishableKey, supabaseUrl } from "./lib/supabase/env";
import { resolveSlug, type SlugEntry } from "./lib/seo";
import { roleCanAccess, STAFF_COOKIE, verifyStaffToken } from "./lib/staff-token";
import type { StaffRole } from "./lib/types";

const handleI18n = createMiddleware(routing);

export async function proxy(request: NextRequest) {
  const i18nResponse = handleI18n(request);
  const { pathname } = request.nextUrl;
  if (!/^\/(en|ar)(\/|$)/.test(pathname)) return i18nResponse;

  const dish = pathname.match(/^\/(en|ar)\/menu\/([^/]+)\/?$/);
  if (dish) return (await dishResponse(request, dish[1], dish[2])) ?? i18nResponse;

  const section = pathname.match(/^\/(en|ar)\/(kitchen|admin)(\/|$)/);
  const role = await resolveRole(request, i18nResponse);
  if (!section) return i18nResponse;

  const locale = section[1];
  const area = section[2] as "kitchen" | "admin";
  if (area === "admin" && /\/admin\/login\/?$/.test(pathname)) {
    if (role === "admin") {
      const url = request.nextUrl.clone();
      url.pathname = `/${locale}/admin`;
      url.search = "";
      return NextResponse.redirect(url);
    }
    return i18nResponse;
  }
  if (area === "admin" && role !== "admin") {
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}/admin/login`;
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (area === "kitchen" && !roleCanAccess(role, "kitchen")) {
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}/login`;
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return i18nResponse;
}

/** The route is cached and tag-invalidated by admin saves, so it is cheap and never stale. */
async function dishSlugs(request: NextRequest): Promise<SlugEntry[] | null> {
  try {
    const response = await fetch(new URL("/api/dish-slugs", request.nextUrl.origin), { cache: "no-store" });
    if (!response.ok) return null;
    return (await response.json()) as SlugEntry[];
  } catch {
    return null;
  }
}

/**
 * Pages stream a 200 before they run, so a missing or renamed dish is answered here:
 * 308 to the current URL, or a real 404. Any doubt (lookup failed) falls through to the page.
 */
async function dishResponse(request: NextRequest, locale: string, rawSlug: string) {
  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    slug = rawSlug;
  }
  const entries = await dishSlugs(request);
  if (!entries) return null;
  const found = resolveSlug(entries, slug);
  if (found?.canonical) return null;
  const url = request.nextUrl.clone();
  if (found) {
    url.pathname = `/${locale}/menu/${found.entry.seoSlug}`;
    return NextResponse.redirect(url, 308);
  }
  url.pathname = `/${locale}/__not-found`;
  return NextResponse.rewrite(url, { status: 404 });
}

async function resolveRole(request: NextRequest, response: NextResponse): Promise<StaffRole | null> {
  const demo = verifyStaffToken(request.cookies.get(STAFF_COOKIE)?.value);
  if (demo) return demo;

  const url = supabaseUrl();
  const key = supabasePublishableKey();
  if (!url || !key) return null;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: row } = await supabase
    .from("staff_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .limit(1)
    .maybeSingle();
  if (row?.role === "admin" || row?.role === "kitchen") return row.role;
  return null;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};

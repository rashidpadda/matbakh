import createMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { supabasePublishableKey, supabaseUrl } from "./lib/supabase/env";
import { roleCanAccess, STAFF_COOKIE, verifyStaffToken } from "./lib/staff-token";
import type { StaffRole } from "./lib/types";

const handleI18n = createMiddleware(routing);

export async function proxy(request: NextRequest) {
  const i18nResponse = handleI18n(request);
  const { pathname } = request.nextUrl;
  if (!/^\/(en|ar)(\/|$)/.test(pathname)) return i18nResponse;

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

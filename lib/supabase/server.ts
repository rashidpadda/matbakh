import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

export { isSupabaseConfigured };

export function isSupabaseAdminConfigured() {
  return Boolean(supabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Cookie-free client for cached public reads. RLS still applies. */
export function createPublicClient() {
  const url = supabaseUrl();
  const key = supabasePublishableKey();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function createServiceClient() {
  const url = supabaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function createSupabaseServerClient() {
  const url = supabaseUrl();
  const key = supabasePublishableKey();
  if (!url || !key) return null;
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot always write cookies. The proxy refreshes the session.
        }
      },
    },
  });
}

/** Prefer the signed-in staff session so RLS applies. Fall back to the service role. */
export async function createStaffWriter() {
  const session = await createSupabaseServerClient();
  if (session) {
    const { data } = await session.auth.getUser();
    if (data.user) return session;
  }
  return createServiceClient();
}

export async function dataBackend(): Promise<"session" | "service" | "file"> {
  if (!(await ourBranchIsInSupabase())) return "file";
  const session = await createSupabaseServerClient();
  if (session) {
    const { data } = await session.auth.getUser();
    if (data.user) return "session";
  }
  if (createServiceClient()) return "service";
  return "file";
}

/** The connected project must contain this kitchen's branch before it replaces the local board. */
export async function ourBranchIsInSupabase() {
  const client = createServiceClient() ?? createPublicClient();
  if (!client) return false;
  const { data, error } = await client.from("branches").select("id").eq("id", "11111111-1111-4111-8111-111111111111").maybeSingle();
  return !error && Boolean(data);
}

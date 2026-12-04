export function supabaseUrl() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!url?.startsWith("http")) return null;
  return url.replace(/\/$/, "");
}

/** Accepts the new publishable key and the older anon key. */
export function supabasePublishableKey() {
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim();
  if (!key || key.includes("your_")) return null;
  return key;
}

export function isSupabaseConfigured() {
  return Boolean(supabaseUrl() && supabasePublishableKey());
}

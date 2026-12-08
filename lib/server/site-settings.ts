import { cacheLife, cacheTag } from "next/cache";
import { BRANCH_ID } from "@/lib/seed-data";
import { normalizeSiteSettings } from "@/lib/site-settings-schema";
import { readStoreFile } from "@/lib/server/store-file";
import { createPublicClient } from "@/lib/supabase";
import type { SiteSettings } from "@/lib/types";

/** Admin-controlled site copy, SEO, and business facts. Supabase first, then the local store file. */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("minutes");
  cacheTag("site");

  // A save that could not reach Supabase lands in the store file, so that copy is the newest.
  const store = await readStoreFile();
  if (store.site) return normalizeSiteSettings(store.site);

  const client = createPublicClient();
  if (client) {
    const { data, error } = await client.from("site_settings").select("data").eq("branch_id", BRANCH_ID).maybeSingle();
    if (!error && data?.data) return normalizeSiteSettings(data.data);
  }
  return normalizeSiteSettings(null);
}

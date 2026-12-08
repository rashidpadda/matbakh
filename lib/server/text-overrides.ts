import { cacheLife, cacheTag } from "next/cache";
import { BRANCH_ID } from "@/lib/seed-data";
import { readStoreFile } from "@/lib/server/store-file";
import { createPublicClient } from "@/lib/supabase";
import type { TextOverrides } from "@/lib/text-overrides";

function asOverrides(value: unknown): TextOverrides {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as TextOverrides) : {};
}

/** Interface text the admin changed in the "Website text" tab. Supabase first, then the local store file. */
export async function getTextOverrides(): Promise<TextOverrides> {
  "use cache";
  cacheLife("minutes");
  cacheTag("site");

  // A save that could not reach Supabase lands in the store file, so that copy is the newest.
  const store = await readStoreFile();
  if (store.text) return asOverrides(store.text);

  const client = createPublicClient();
  if (client) {
    const { data, error } = await client.from("site_settings").select("messages").eq("branch_id", BRANCH_ID).maybeSingle();
    if (!error && data?.messages) return asOverrides(data.messages);
  }
  return {};
}

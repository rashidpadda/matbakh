import { cacheLife, cacheTag } from "next/cache";
import { BRANCH_ID, categories as seedCategories } from "@/lib/seed-data";
import { readStoreFile } from "@/lib/server/store-file";
import { createPublicClient } from "@/lib/supabase";
import type { Category } from "@/lib/types";

export function normalizeCategories(value: unknown): Category[] | null {
  if (!Array.isArray(value)) return null;
  const out: Category[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const row = raw as Record<string, unknown>;
    const id = typeof row.id === "string" ? row.id : "";
    const name_en = typeof row.name_en === "string" ? row.name_en.trim() : "";
    if (!id || !name_en) continue;
    out.push({
      id,
      slug: typeof row.slug === "string" && row.slug ? row.slug : id,
      name_en,
      name_ar: typeof row.name_ar === "string" && row.name_ar.trim() ? row.name_ar.trim() : name_en,
      sort_order: Number.isFinite(Number(row.sort_order)) ? Number(row.sort_order) : out.length,
    });
  }
  return out.sort((a, b) => a.sort_order - b.sort_order);
}

/** Menu categories, in the admin's order. Supabase first, then the local store file, then the starter list. */
export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("menu");
  return loadCategories();
}

/** Uncached read for server actions; see loadCatalog. */
export async function loadCategories(): Promise<Category[]> {
  // A save that could not reach Supabase lands in the store file, so that copy is the newest.
  const store = await readStoreFile();
  const saved = normalizeCategories(store.categories);
  if (saved && saved.length) return saved;
  const client = createPublicClient();
  if (client) {
    const { data, error } = await client.from("categories").select("id, slug, name_en, name_ar, sort_order").eq("branch_id", BRANCH_ID);
    const rows = !error ? normalizeCategories(data) : null;
    if (rows && rows.length) return rows;
  }
  return seedCategories.map((category) => ({ ...category }));
}

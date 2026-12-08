import { cacheLife, cacheTag } from "next/cache";
import { promises as fs } from "fs";
import path from "path";
import { withPersonPortions } from "@/lib/persons";
import { scalePortions } from "@/lib/pricing";
import { BRANCH_ID, seedById, seedMenu } from "@/lib/seed-data";
import { readStoreFile, resolveDeals } from "@/lib/server/store-file";
import { createPublicClient, createServiceClient } from "@/lib/supabase";
import type { DishKind, MenuItem, MenuOverride, Portion } from "@/lib/types";

const overridePath = path.join(process.cwd(), "data", "menu-overrides.json");

type MenuRow = {
  id: string;
  branch_id: string;
  category_id: string;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  image_url: string | null;
  base_price_aed: number | string;
  is_deg_or_catering: boolean;
  serves_pax: string | null;
  is_available: boolean;
  tags: string[] | null;
  slug?: string | null;
  serves_pax_ar?: string | null;
};

export async function getCatalog(): Promise<MenuItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("menu");
  return loadCatalog();
}

/**
 * Uncached read. Server actions that validate against the menu use this, because reading
 * the cached copy before saving lets the action's re-render store that old copy again.
 */
export async function loadCatalog(): Promise<MenuItem[]> {
  const store = await readStoreFile();
  const deleted = new Set(store.deletedIds);
  const remote = createServiceClient() ?? createPublicClient();
  if (remote) {
    const { data, error } = await remote.from("menu_items").select("*").eq("branch_id", BRANCH_ID);
    if (!error && data && data.length > 0) {
      const deals = resolveDeals(store.deals);
      const remoteItems = (data as MenuRow[])
        .map(hydrateRow)
        .filter((item) => !deleted.has(item.id))
        .map((item) => applyOverride(item, store.patches[item.id]));
      const remoteIds = new Set(remoteItems.map((item) => item.id));
      const added = store.custom.filter((item) => !deleted.has(item.id) && !remoteIds.has(item.id)).map(ensurePortion);
      return sortMenu([...remoteItems, ...added]).map((item) => withPersonPortions(item, deals));
    }
  }

  const deals = resolveDeals(store.deals);
  const overrides = await readOverrides();
  const seeded = seedMenu
    .filter((item) => !deleted.has(item.id))
    .map((item) => applyOverride(item, { ...overrides[item.id], ...store.patches[item.id] }));
  const custom = store.custom.filter((item) => !deleted.has(item.id)).map(ensurePortion);
  return sortMenu([...seeded, ...custom]).map((item) => withPersonPortions(item, deals));
}

export async function readOverrides(): Promise<Record<string, MenuOverride>> {
  try {
    const raw = await fs.readFile(overridePath, "utf8");
    const parsed = JSON.parse(raw) as Record<string, MenuOverride>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export async function writeOverride(id: string, patch: MenuOverride) {
  const all = await readOverrides();
  all[id] = { ...all[id], ...patch };
  await fs.mkdir(path.dirname(overridePath), { recursive: true });
  await fs.writeFile(overridePath, JSON.stringify(all, null, 2));
}

function applyOverride(item: MenuItem, override?: MenuOverride): MenuItem {
  if (!override) return item;
  const { base_price_aed, ...rest } = override;
  const next: MenuItem = { ...item, ...rest, tags: override.tags ?? item.tags };
  if (base_price_aed == null || !Number.isFinite(Number(base_price_aed))) return next;
  return scalePortions({ ...next, base_price_aed: item.base_price_aed }, Number(base_price_aed));
}

function hydrateRow(row: MenuRow): MenuItem {
  const base = Number(row.base_price_aed);
  const seed = seedById.get(row.id);
  if (!seed) {
    const tags = row.tags ?? [];
    const serves = row.serves_pax ?? "";
    return ensurePortion({
      id: row.id,
      branch_id: row.branch_id,
      category_id: row.category_id,
      slug: row.slug || slugify(row.name_en) || row.id,
      name_en: row.name_en,
      name_ar: row.name_ar,
      description_en: row.description_en,
      description_ar: row.description_ar,
      image_url: row.image_url,
      base_price_aed: base,
      is_deg_or_catering: row.is_deg_or_catering,
      serves_pax: serves,
      serves_pax_ar: row.serves_pax_ar || serves,
      is_available: row.is_available,
      tags,
      portions: singlePortion(base, serves),
      kind: kindFromTags(tags, row.is_deg_or_catering),
      allows_spice: tags.some((tag) => tag === "biryani" || tag === "pulao" || tag === "spicy"),
      allows_addons: false,
    });
  }
  const priced = scalePortions(seed, base);
  return {
    ...priced,
    name_en: row.name_en,
    name_ar: row.name_ar,
    description_en: row.description_en,
    description_ar: row.description_ar,
    image_url: row.image_url || seed.image_url,
    is_deg_or_catering: row.is_deg_or_catering,
    serves_pax: row.serves_pax || seed.serves_pax,
    serves_pax_ar: row.serves_pax_ar || priced.serves_pax_ar,
    is_available: row.is_available,
    tags: row.tags ?? seed.tags,
  };
}

function singlePortion(price: number, label: string): Portion[] {
  return [{ id: "each", label_en: label || "Each", label_ar: label || "الحبة", price_aed: price }];
}

function ensurePortion(item: MenuItem): MenuItem {
  if (item.portions.length > 0) return item;
  return { ...item, portions: singlePortion(item.base_price_aed, item.serves_pax) };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function kindFromTags(tags: string[], deg: boolean): DishKind {
  if (deg) return "deg";
  if (tags.includes("drink")) return "drink";
  if (tags.includes("sweet")) return "sweet";
  if (tags.includes("pulao")) return "pulao";
  if (tags.includes("mutton")) return "mutton";
  if (tags.includes("chicken")) return "chicken";
  return "side";
}

function sortMenu(items: MenuItem[]) {
  const order = new Map(seedMenu.map((item, index) => [item.id, index]));
  return [...items].sort((a, b) => (order.get(a.id) ?? -1) - (order.get(b.id) ?? -1));
}

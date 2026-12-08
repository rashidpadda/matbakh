import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { revalidatePath, updateTag } from "next/cache";
import { BRANCH_ID } from "@/lib/seed-data";
import { loadCategories } from "@/lib/server/categories";
import { getStaffRole } from "@/lib/server/auth";
import { personDeals, type PersonDeal } from "@/lib/catering";
import { defaultOffers, readStoreFile, resolveDeals, seedBranchSettings, writeStoreFile } from "@/lib/server/store-file";
import { createStaffWriter, ourBranchIsInSupabase } from "@/lib/supabase";
import type { TextOverrides } from "@/lib/text-overrides";
import type { BranchSettings, Category, MenuItem, MenuOverride, Offer, SiteSettings } from "@/lib/types";

const editableTags = ["bestseller", "chicken", "mutton", "spicy"] as const;

export async function requireAdmin() {
  const role = await getStaffRole();
  return role === "admin";
}

export function refreshStorefront() {
  updateTag("menu");
  updateTag("offers");
  updateTag("branch");
  updateTag("site");
  for (const locale of ["en", "ar"]) {
    revalidatePath(`/${locale}`, "layout");
    revalidatePath(`/${locale}/menu/[slug]`, "page");
  }
  revalidatePath("/sitemap.xml");
  revalidatePath("/manifest.webmanifest");
}

export function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || `dish-${Date.now()}`;
}

export function mergeTags(previous: string[], selected: string[]) {
  const kept = previous.filter((tag) => !editableTags.includes(tag as (typeof editableTags)[number]));
  return [...new Set([...kept, ...selected.filter((tag) => editableTags.includes(tag as (typeof editableTags)[number]))])];
}

/** After Supabase accepts a save, drop the local copy so it cannot shadow the newer row. */
async function clearLocal(key: "offers" | "branch" | "site" | "text" | "categories") {
  const store = await readStoreFile();
  if (store[key] == null) return;
  store[key] = null;
  await writeStoreFile(store);
}

async function kitchenWriter() {
  if (!(await ourBranchIsInSupabase())) return null;
  return createStaffWriter();
}

export async function persistMenuPatch(id: string, patch: MenuOverride) {
  const writer = await kitchenWriter();
  if (writer) {
    const row = menuRow(patch);
    let result = await writer.from("menu_items").update(withOptional(row, patch)).eq("id", id).select("id");
    if (result.error && /slug|serves_pax_ar/.test(result.error.message)) {
      result = await writer.from("menu_items").update(row).eq("id", id).select("id");
    }
    if (!result.error && result.data?.length) {
      refreshStorefront();
      return { ok: true as const };
    }
    if (result.error && !/column|schema cache/i.test(result.error.message)) {
      return { ok: false as const, error: "save" as const };
    }
  }

  const store = await readStoreFile();
  const customIndex = store.custom.findIndex((item) => item.id === id);
  if (customIndex >= 0) {
    store.custom[customIndex] = applyPatchToItem(store.custom[customIndex], patch);
  } else {
    store.patches[id] = { ...store.patches[id], ...patch };
  }
  await writeStoreFile(store);
  refreshStorefront();
  return { ok: true as const };
}

export async function persistNewDish(input: DishInput) {
  const id = randomUUID();
  const slug = uniqueSlug(input.name_en, input.takenSlugs);
  const tags = await dishTags(input.category_id, input.tags);
  const item = buildItem(id, slug, { ...input, tags });
  const writer = await kitchenWriter();
  if (writer) {
    const row = {
      id,
      branch_id: BRANCH_ID,
      category_id: input.category_id,
      name_en: input.name_en,
      name_ar: input.name_ar,
      description_en: input.description_en,
      description_ar: input.description_ar,
      image_url: input.image_url,
      base_price_aed: input.base_price_aed,
      is_deg_or_catering: input.is_deg_or_catering,
      serves_pax: input.serves_pax,
      is_available: input.is_available,
      tags: await dishTags(input.category_id, input.tags),
    };
    let result = await writer.from("menu_items").insert({ ...row, slug, serves_pax_ar: input.serves_pax_ar });
    if (result.error && /slug|serves_pax_ar/.test(result.error.message)) {
      result = await writer.from("menu_items").insert(row);
    }
    if (!result.error) {
      refreshStorefront();
      return { ok: true as const, item };
    }
    const denied = /row-level security|permission denied|42501/i.test(result.error.message);
    return { ok: false as const, error: denied ? ("permission" as const) : ("save" as const) };
  }
  const store = await readStoreFile();
  store.custom.push(item);
  await writeStoreFile(store);
  refreshStorefront();
  return { ok: true as const, item };
}

export async function persistDeleteDish(id: string) {
  const writer = await kitchenWriter();
  if (writer) {
    const { error, count } = await writer.from("menu_items").delete({ count: "exact" }).eq("id", id);
    if (!error && (count ?? 0) > 0) {
      refreshStorefront();
      return { ok: true as const };
    }
  }
  const store = await readStoreFile();
  store.custom = store.custom.filter((item) => item.id !== id);
  if (!store.deletedIds.includes(id)) store.deletedIds.push(id);
  delete store.patches[id];
  await writeStoreFile(store);
  refreshStorefront();
  return { ok: true as const };
}

export async function persistOffers(offers: Offer[], replace: boolean) {
  const writer = await kitchenWriter();
  if (writer) {
    const rows = offers.map((offer) => ({ ...offer, branch_id: BRANCH_ID }));
    const { error } = rows.length ? await writer.from("offers").upsert(rows) : { error: null };
    if (!error) {
      if (replace) {
        const ids = offers.map((offer) => offer.id);
        if (ids.length === 0) {
          await writer.from("offers").delete().eq("branch_id", BRANCH_ID);
        } else {
          await writer.from("offers").delete().eq("branch_id", BRANCH_ID).not("id", "in", `(${ids.map((id) => `"${id}"`).join(",")})`);
        }
      }
      await clearLocal("offers");
      refreshStorefront();
      return { ok: true as const };
    }
    if (!/relation|schema cache|offers/i.test(error.message)) {
      return { ok: false as const, error: error.message };
    }
  }
  const store = await readStoreFile();
  store.offers = replace ? offers : mergeOffers(store.offers ?? defaultOffers(), offers);
  await writeStoreFile(store);
  refreshStorefront();
  return { ok: true as const };
}

function mergeOffers(current: Offer[], incoming: Offer[]) {
  const next = [...current];
  for (const offer of incoming) {
    const index = next.findIndex((item) => item.id === offer.id);
    if (index >= 0) next[index] = offer;
    else next.push(offer);
  }
  return next;
}

export async function persistDeals(input: PersonDeal[]) {
  const store = await readStoreFile();
  store.deals = resolveDeals(input.length ? input : personDeals);
  await writeStoreFile(store);
  refreshStorefront();
  return { ok: true as const };
}

export async function persistBranch(settings: BranchSettings) {
  const writer = await kitchenWriter();
  if (writer) {
    const { error, data } = await writer
      .from("branches")
      .update({
        name_en: settings.name_en,
        name_ar: settings.name_ar,
        address_en: settings.address_en,
        address_ar: settings.address_ar,
        whatsapp_number: settings.whatsapp_number,
        delivery_zones: settings.delivery_zones,
      })
      .eq("id", BRANCH_ID)
      .select("id");
    if (!error && data?.length) {
      await clearLocal("branch");
      refreshStorefront();
      return { ok: true as const };
    }
  }
  const store = await readStoreFile();
  store.branch = settings;
  await writeStoreFile(store);
  refreshStorefront();
  return { ok: true as const };
}

export async function persistSiteSettings(settings: SiteSettings) {
  const writer = await kitchenWriter();
  if (writer) {
    const { error } = await writer
      .from("site_settings")
      .upsert({ branch_id: BRANCH_ID, data: settings, updated_at: new Date().toISOString() })
      .select("branch_id");
    if (!error) {
      await clearLocal("site");
      refreshStorefront();
      return { ok: true as const };
    }
    // A project without migration 004 keeps the settings in the local file below.
    if (!/relation|schema cache|site_settings/i.test(error.message)) {
      return { ok: false as const, error: "save" as const };
    }
  }
  const store = await readStoreFile();
  store.site = settings;
  await writeStoreFile(store);
  refreshStorefront();
  return { ok: true as const };
}

export async function persistTextOverrides(overrides: TextOverrides) {
  const writer = await kitchenWriter();
  if (writer) {
    const { error } = await writer
      .from("site_settings")
      .upsert({ branch_id: BRANCH_ID, messages: overrides, updated_at: new Date().toISOString() })
      .select("branch_id");
    if (!error) {
      await clearLocal("text");
      refreshStorefront();
      return { ok: true as const };
    }
    if (!/relation|schema cache|site_settings|messages/i.test(error.message)) {
      return { ok: false as const, error: "save" as const };
    }
  }
  const store = await readStoreFile();
  store.text = overrides;
  await writeStoreFile(store);
  refreshStorefront();
  return { ok: true as const };
}

export async function saveUploadedImage(file: File) {
  if (!file.type.startsWith("image/")) return { ok: false as const, error: "image" as const };
  if (file.size > 4_000_000) return { ok: false as const, error: "image" as const };
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = file.type.includes("png") ? "png" : file.type.includes("webp") ? "webp" : "jpg";
  const name = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
  const writer = await kitchenWriter();
  if (writer) {
    const objectPath = `${BRANCH_ID}/${name}`;
    const { error } = await writer.storage.from("menu-images").upload(objectPath, bytes, {
      contentType: file.type,
      upsert: false,
    });
    if (!error) {
      const { data } = writer.storage.from("menu-images").getPublicUrl(objectPath);
      return { ok: true as const, url: data.publicUrl };
    }
  }
  const dir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), bytes);
  return { ok: true as const, url: `/uploads/${name}` };
}

export function seedSettings() {
  return seedBranchSettings();
}

export async function knownCategory(id: string) {
  return (await loadCategories()).some((category) => category.id === id);
}

/** Saves the whole category list. Removed categories are deleted; the caller already checked they are empty. */
export async function persistCategories(next: Category[], removed: string[]) {
  const writer = await kitchenWriter();
  if (writer) {
    const rows = next.map((category) => ({ ...category, branch_id: BRANCH_ID }));
    const { error } = await writer.from("categories").upsert(rows);
    if (!error) {
      if (removed.length) await writer.from("categories").delete().eq("branch_id", BRANCH_ID).in("id", removed);
      await clearLocal("categories");
      refreshStorefront();
      return { ok: true as const };
    }
    return { ok: false as const, error: "save" as const };
  }
  const store = await readStoreFile();
  store.categories = next;
  await writeStoreFile(store);
  refreshStorefront();
  return { ok: true as const };
}

type DishInput = {
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  category_id: string;
  image_url: string | null;
  base_price_aed: number;
  is_deg_or_catering: boolean;
  serves_pax: string;
  serves_pax_ar: string;
  is_available: boolean;
  tags: string[];
  takenSlugs: string[];
};

function menuRow(patch: MenuOverride) {
  const row: Record<string, unknown> = {};
  for (const key of [
    "name_en",
    "name_ar",
    "description_en",
    "description_ar",
    "category_id",
    "image_url",
    "base_price_aed",
    "is_deg_or_catering",
    "serves_pax",
    "is_available",
    "tags",
  ] as const) {
    if (patch[key] !== undefined) row[key] = patch[key];
  }
  return row;
}

function withOptional(row: Record<string, unknown>, patch: MenuOverride) {
  return {
    ...row,
    ...(patch.serves_pax_ar !== undefined ? { serves_pax_ar: patch.serves_pax_ar } : {}),
  };
}

/** A dish carries its category's slug as a tag, which drives spice options and the Ramadan page. */
async function dishTags(categoryId: string, tags: string[]) {
  const category = (await loadCategories()).find((entry) => entry.id === categoryId);
  return category ? [...new Set([...tags, category.slug])] : tags;
}

function uniqueSlug(name: string, taken: string[]) {
  const base = slugify(name);
  if (!taken.includes(base)) return base;
  return `${base}-${randomUUID().slice(0, 4)}`;
}

function buildItem(id: string, slug: string, input: DishInput): MenuItem {
  const rice = input.tags.includes("biryani") || input.tags.includes("pulao");
  return {
    id,
    branch_id: BRANCH_ID,
    category_id: input.category_id,
    slug,
    name_en: input.name_en,
    name_ar: input.name_ar,
    description_en: input.description_en,
    description_ar: input.description_ar,
    image_url: input.image_url,
    base_price_aed: input.base_price_aed,
    is_deg_or_catering: input.is_deg_or_catering,
    serves_pax: input.serves_pax,
    serves_pax_ar: input.serves_pax_ar,
    is_available: input.is_available,
    tags: input.tags,
    portions: [{ id: "each", label_en: input.serves_pax || "Each", label_ar: input.serves_pax_ar || "الحبة", price_aed: input.base_price_aed }],
    kind: input.is_deg_or_catering ? "deg" : rice ? "chicken" : "side",
    allows_spice: rice,
    allows_addons: false,
  };
}

function applyPatchToItem(item: MenuItem, patch: MenuOverride): MenuItem {
  const price = patch.base_price_aed;
  const next: MenuItem = {
    ...item,
    ...patch,
    tags: patch.tags ?? item.tags,
    image_url: patch.image_url === undefined ? item.image_url : patch.image_url,
  };
  if (price == null || price === item.base_price_aed) return next;
  const scaled = next.portions.map((portion) => ({
    ...portion,
    price_aed: portion.price_aed === item.base_price_aed ? price : Math.max(1, Math.round((portion.price_aed * price) / item.base_price_aed)),
  }));
  return { ...next, portions: scaled.length ? scaled : next.portions };
}

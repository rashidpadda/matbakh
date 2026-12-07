import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { revalidatePath, updateTag } from "next/cache";
import { BRANCH_ID, categories } from "@/lib/seed-data";
import { getStaffRole } from "@/lib/server/auth";
import { personDeals, type PersonDeal } from "@/lib/catering";
import { defaultOffers, readStoreFile, resolveDeals, seedBranchSettings, writeStoreFile } from "@/lib/server/store-file";
import { createStaffWriter, ourBranchIsInSupabase } from "@/lib/supabase";
import type { BranchSettings, MenuItem, MenuOverride, Offer } from "@/lib/types";

const editableTags = ["bestseller", "chicken", "mutton", "spicy"] as const;

export async function requireAdmin() {
  const role = await getStaffRole();
  return role === "admin";
}

export function refreshStorefront() {
  updateTag("menu");
  updateTag("offers");
  updateTag("branch");
  for (const locale of ["en", "ar"]) {
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/ramadan-offers`);
    revalidatePath(`/${locale}/zones`);
    revalidatePath(`/${locale}/catering`);
  }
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
  const item = buildItem(id, slug, input);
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
      tags: dishTags(input.category_id, input.tags),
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

export function knownCategory(id: string) {
  return categories.some((category) => category.id === id);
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

function dishTags(categoryId: string, tags: string[]) {
  const category = categoryId.endsWith("0001")
    ? "iftar"
    : categoryId.endsWith("0002")
      ? "biryani"
      : categoryId.endsWith("0003")
        ? "pulao"
        : categoryId.endsWith("0004")
          ? "house"
          : null;
  return category ? [...new Set([...tags, category])] : tags;
}

function uniqueSlug(name: string, taken: string[]) {
  const base = slugify(name);
  if (!taken.includes(base)) return base;
  return `${base}-${randomUUID().slice(0, 4)}`;
}

function buildItem(id: string, slug: string, input: DishInput): MenuItem {
  const rice = input.category_id.endsWith("0002") || input.category_id.endsWith("0003");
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
    tags: dishTags(input.category_id, input.tags),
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

"use server";

import { randomUUID } from "crypto";
import {
  knownCategory,
  mergeTags,
  persistBranch,
  persistDeleteDish,
  persistMenuPatch,
  persistNewDish,
  persistDeals,
  persistOffers,
  persistSiteSettings,
  persistTextOverrides,
  persistCategories,
  slugify,
  requireAdmin,
  saveUploadedImage,
} from "@/lib/server/menu-admin";
import { updateOrderStatus } from "@/lib/server/orders";
import type { PersonDeal } from "@/lib/catering";
import { normalizeSiteSettings } from "@/lib/site-settings-schema";
import { cleanOverride, flattenMessages, type TextOverrides } from "@/lib/text-overrides";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";
import { loadCategories } from "@/lib/server/categories";
import { loadCatalog } from "@/lib/server/catalog";
import type { Category } from "@/lib/types";
import type { BranchSettings, DeliveryZone, MenuItem, Offer, OfferCta, OrderStatus, SiteSettings } from "@/lib/types";

const statuses: OrderStatus[] = ["new", "preparing", "out_for_delivery", "delivered", "cancelled"];

type DishSaveResult =
  | { ok: true; item: MenuItem }
  | { ok: true }
  | { ok: false; error: string };

export async function saveDish(input: DishForm): Promise<DishSaveResult> {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  const parsed = await parseDish(input);
  if (!parsed.ok) return parsed;
  if (input.id) {
    const tags = mergeTags(input.previousTags ?? [], parsed.tags);
    return persistMenuPatch(input.id, { ...parsed.patch, tags });
  }
  return persistNewDish({ ...parsed.draft, tags: parsed.tags, takenSlugs: input.takenSlugs ?? [] });
}

export async function setDishAvailability(id: string, isAvailable: boolean) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  return persistMenuPatch(id, { is_available: isAvailable });
}

export async function setDishPrice(id: string, price: number) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  const parsed = parsePrice(price);
  if (parsed == null) return { ok: false as const, error: "price" as const };
  return persistMenuPatch(id, { base_price_aed: parsed });
}

export async function deleteDish(id: string) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  if (!id) return { ok: false as const, error: "missing" as const };
  return persistDeleteDish(id);
}

export async function uploadDishImage(formData: FormData) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false as const, error: "image" as const };
  return saveUploadedImage(file);
}

export async function saveOffer(input: Offer) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  const offer = cleanOffer(input);
  if (!offer) return { ok: false as const, error: "offer" as const };
  return persistOffers([offer], false);
}

export async function saveOfferList(offers: Offer[]) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  const clean = offers.map(cleanOffer).filter((offer): offer is Offer => offer != null);
  return persistOffers(clean, true);
}

export async function savePeopleDeals(input: PersonDeal[]) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  if (!Array.isArray(input) || input.length === 0) return { ok: false as const, error: "save" as const };
  return persistDeals(input);
}

export async function saveBranchSettings(input: BranchSettings) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  const settings = cleanBranch(input);
  if (!settings) return { ok: false as const, error: "branch" as const };
  return persistBranch(settings);
}

export async function saveSiteSettings(input: SiteSettings) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  if (!input || typeof input !== "object") return { ok: false as const, error: "site" as const };
  const settings = normalizeSiteSettings(input);
  const saved = await persistSiteSettings(settings);
  return saved.ok ? { ok: true as const, settings } : saved;
}

/**
 * Saves the full set of interface text edits. Keys that do not exist, edits that match the original,
 * and edits with unknown placeholders are dropped. Returns the keys that were refused.
 */
export async function saveTextOverrides(input: TextOverrides) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  if (!input || typeof input !== "object") return { ok: false as const, error: "text" as const };
  const base = { en: flattenMessages(en), ar: flattenMessages(ar) };
  const clean: TextOverrides = {};
  const refused: string[] = [];
  for (const [key, value] of Object.entries(input)) {
    if (!(key in base.en) || !value || typeof value !== "object") continue;
    const entry: { en?: string; ar?: string } = {};
    for (const locale of ["en", "ar"] as const) {
      const raw = value[locale];
      if (raw == null || raw === "" || raw === base[locale][key]) continue;
      const text = cleanOverride(base[locale][key] ?? base.en[key], raw);
      if (text) entry[locale] = text;
      else refused.push(`${key} (${locale})`);
    }
    if (entry.en || entry.ar) clean[key] = entry;
  }
  if (refused.length) return { ok: false as const, error: "placeholders" as const, refused };
  const saved = await persistTextOverrides(clean);
  return saved.ok ? { ok: true as const, overrides: clean } : saved;
}

export async function saveCategories(input: Array<Pick<Category, "id" | "name_en" | "name_ar">>) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  if (!Array.isArray(input) || input.length === 0 || input.length > 40) return { ok: false as const, error: "categories" as const };
  const [current, items] = await Promise.all([loadCategories(), loadCatalog()]);
  const byId = new Map(current.map((category) => [category.id, category]));
  const taken = new Set<string>();
  const next: Category[] = [];
  for (const [index, raw] of input.entries()) {
    const name_en = String(raw?.name_en ?? "").trim().slice(0, 80);
    const name_ar = String(raw?.name_ar ?? "").trim().slice(0, 80) || name_en;
    if (name_en.length < 2) return { ok: false as const, error: "name" as const };
    const existing = raw.id ? byId.get(raw.id) : undefined;
    // Existing slugs never change: dish tags and the Ramadan page depend on them.
    let slug = existing?.slug ?? slugify(name_en);
    while (taken.has(slug)) slug = `${slug}-${index + 1}`;
    taken.add(slug);
    next.push({ id: existing?.id ?? randomUUID(), slug, name_en, name_ar, sort_order: index + 1 });
  }
  const kept = new Set(next.map((category) => category.id));
  const removed = current.filter((category) => !kept.has(category.id)).map((category) => category.id);
  const inUse = removed.filter((id) => items.some((item) => item.category_id === id));
  if (inUse.length) return { ok: false as const, error: "in-use" as const, ids: inUse };
  const saved = await persistCategories(next, removed);
  return saved.ok ? { ok: true as const, categories: next } : saved;
}

export async function setAdminOrderStatus(id: string, status: OrderStatus) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };
  if (!statuses.includes(status)) return { ok: false as const, error: "status" as const };
  const order = await updateOrderStatus(id, status);
  if (!order) return { ok: false as const, error: "missing" as const };
  return { ok: true as const, order };
}

type DishForm = {
  id?: string;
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
  previousTags?: string[];
  takenSlugs?: string[];
};

function parsePrice(value: number) {
  const price = Number(value);
  if (!Number.isFinite(price) || price < 0.5 || price > 99999) return null;
  return Math.round(price * 100) / 100;
}

async function parseDish(input: DishForm) {
  const name_en = input.name_en.trim();
  const name_ar = input.name_ar.trim() || name_en;
  const description_en = input.description_en.trim();
  const description_ar = input.description_ar.trim() || description_en;
  const serves_pax = input.serves_pax.trim();
  const serves_pax_ar = input.serves_pax_ar.trim() || serves_pax;
  const price = parsePrice(input.base_price_aed);
  if (name_en.length < 2 || name_ar.length < 2) return { ok: false as const, error: "name" as const };
  if (!(await knownCategory(input.category_id))) return { ok: false as const, error: "category" as const };
  if (price == null) return { ok: false as const, error: "price" as const };
  const tags = input.tags.filter((tag) => ["bestseller", "chicken", "mutton", "spicy"].includes(tag));
  const patch = {
    name_en,
    name_ar,
    description_en,
    description_ar,
    category_id: input.category_id,
    image_url: input.image_url,
    base_price_aed: price,
    is_deg_or_catering: Boolean(input.is_deg_or_catering),
    serves_pax,
    serves_pax_ar,
    is_available: input.is_available !== false,
    tags,
  };
  return { ok: true as const, tags, patch, draft: { ...patch, takenSlugs: [] } };
}

function cleanOffer(input: Offer): Offer | null {
  const title_en = input.title_en?.trim() ?? "";
  const title_ar = input.title_ar?.trim() ?? "";
  if (title_en.length < 2 || title_ar.length < 2) return null;
  const cta: OfferCta = input.cta_type === "cart" ? "cart" : "whatsapp";
  return {
    id: input.id || randomUUID(),
    title_en,
    title_ar,
    subtitle_en: input.subtitle_en?.trim() ?? "",
    subtitle_ar: input.subtitle_ar?.trim() ?? "",
    badge_en: input.badge_en?.trim() ?? "",
    badge_ar: input.badge_ar?.trim() ?? "",
    original_price_aed: moneyOrNull(input.original_price_aed),
    offer_price_aed: moneyOrNull(input.offer_price_aed),
    image_url: input.image_url || null,
    cta_type: cta,
    menu_item_id: cta === "cart" ? input.menu_item_id || null : null,
    whatsapp_text_en: input.whatsapp_text_en?.trim() ?? "",
    whatsapp_text_ar: input.whatsapp_text_ar?.trim() ?? "",
    is_active: Boolean(input.is_active),
    sort_order: Number.isFinite(input.sort_order) ? input.sort_order : 0,
  };
}

function moneyOrNull(value: number | null) {
  if (value == null || value === ("" as unknown)) return null;
  const price = Number(value);
  if (!Number.isFinite(price) || price < 0) return null;
  return Math.round(price * 100) / 100;
}

function cleanBranch(input: BranchSettings): BranchSettings | null {
  const name_en = input.name_en.trim();
  const name_ar = input.name_ar.trim();
  const address_en = input.address_en.trim();
  const address_ar = input.address_ar.trim();
  const whatsapp_number = input.whatsapp_number.replace(/\D/g, "");
  if (name_en.length < 2 || name_ar.length < 2) return null;
  if (address_en.length < 8 || address_ar.length < 8) return null;
  if (whatsapp_number.length < 10 || whatsapp_number.length > 15) return null;
  const zones: DeliveryZone[] = [];
  for (const [index, zone] of input.delivery_zones.entries()) {
    // New areas arrive without an id; derive a stable one from the English name.
    let id = (zone.id || zone.name_en).trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "") || `area-${index + 1}`;
    while (zones.some((entry) => entry.id === id)) id = `${id}-${index + 1}`;
    const fee = Number(zone.fee_aed);
    if (!id || !zone.name_en.trim() || !Number.isFinite(fee) || fee < 0 || fee > 200) return null;
    zones.push({ id, name_en: zone.name_en.trim(), name_ar: zone.name_ar.trim() || zone.name_en.trim(), fee_aed: Math.round(fee * 100) / 100 });
  }
  if (zones.length === 0 || new Set(zones.map((zone) => zone.id)).size !== zones.length) return null;
  return { name_en, name_ar, address_en, address_ar, whatsapp_number, delivery_zones: zones };
}

export type { MenuItem };

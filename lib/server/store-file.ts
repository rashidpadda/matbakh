import { cacheLife, cacheTag } from "next/cache";
import { promises as fs } from "fs";
import path from "path";
import { personDeals, type PersonDeal } from "@/lib/catering";
import { branch, deliveryZones } from "@/lib/seed-data";
import { ramadanOffers } from "@/lib/site-config";
import type { BranchSettings, MenuItem, MenuOverride, Offer } from "@/lib/types";

const storePath = path.join(process.cwd(), "data", "store-admin.json");

export type StoreFile = {
  deletedIds: string[];
  patches: Record<string, MenuOverride>;
  custom: MenuItem[];
  offers: Offer[] | null;
  branch: BranchSettings | null;
  deals: PersonDeal[] | null;
};

const empty: StoreFile = { deletedIds: [], patches: {}, custom: [], offers: null, branch: null, deals: null };

const dealIds = ["p2", "p4", "p6", "p10"] as const;

export function resolveDeals(stored: PersonDeal[] | null | undefined): PersonDeal[] {
  return personDeals.map((fallback) => {
    const saved = stored?.find((deal) => deal.id === fallback.id);
    if (!saved || !dealIds.includes(saved.id)) return { ...fallback };
    const kg = Number(saved.kg);
    const aed = Number(saved.aed);
    return {
      ...fallback,
      kg: Number.isFinite(kg) ? Math.min(20, Math.max(0.1, Math.round(kg * 10) / 10)) : fallback.kg,
      aed: Number.isFinite(aed) ? Math.min(99999, Math.max(1, Math.round(aed * 100) / 100)) : fallback.aed,
    };
  });
}

export async function getPeopleDeals() {
  "use cache";
  cacheLife("minutes");
  cacheTag("menu");
  const store = await readStoreFile();
  return resolveDeals(store.deals);
}

export function seedBranchSettings(): BranchSettings {
  return {
    name_en: branch.name_en,
    name_ar: branch.name_ar,
    address_en: branch.address_en,
    address_ar: branch.address_ar,
    whatsapp_number: branch.whatsapp_number,
    delivery_zones: deliveryZones.map((zone) => ({ ...zone })),
  };
}

export function defaultOffers(): Offer[] {
  return ramadanOffers.map((offer, index) => ({
    id: offer.id,
    title_en: offer.title_en,
    title_ar: offer.title_ar,
    subtitle_en: offer.body_en,
    subtitle_ar: offer.body_ar,
    badge_en: offer.price_en,
    badge_ar: offer.price_ar,
    original_price_aed: null,
    offer_price_aed: offer.id === "iftar-box" ? 7 : offer.id === "family-trays" ? 20 : 10,
    image_url: null,
    cta_type: "whatsapp",
    menu_item_id: null,
    whatsapp_text_en: offer.wa_en,
    whatsapp_text_ar: offer.wa_ar,
    is_active: true,
    sort_order: index,
  }));
}

export async function readStoreFile(): Promise<StoreFile> {
  try {
    const raw = await fs.readFile(storePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreFile>;
    return {
      deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : [],
      patches: parsed.patches && typeof parsed.patches === "object" ? parsed.patches : {},
      custom: Array.isArray(parsed.custom) ? parsed.custom : [],
      offers: Array.isArray(parsed.offers) ? parsed.offers : null,
      branch: parsed.branch ?? null,
      deals: Array.isArray(parsed.deals) ? parsed.deals : null,
    };
  } catch {
    return { ...empty, patches: {}, deletedIds: [], custom: [] };
  }
}

export async function writeStoreFile(store: StoreFile) {
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  await fs.writeFile(storePath, JSON.stringify(store, null, 2));
}

import { promises as fs } from "fs";
import path from "path";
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
};

const empty: StoreFile = { deletedIds: [], patches: {}, custom: [], offers: null, branch: null };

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
    offer_price_aed: offer.id === "iftar-box" ? 5.5 : offer.id === "family-trays" ? 20 : 10,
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
    };
  } catch {
    return { ...empty, patches: {}, deletedIds: [], custom: [] };
  }
}

export async function writeStoreFile(store: StoreFile) {
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  await fs.writeFile(storePath, JSON.stringify(store, null, 2));
}

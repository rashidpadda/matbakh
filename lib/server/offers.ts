import { cacheLife, cacheTag } from "next/cache";
import { BRANCH_ID } from "@/lib/seed-data";
import { createPublicClient, createStaffWriter } from "@/lib/supabase";
import { defaultOffers, readStoreFile } from "@/lib/server/store-file";
import type { Offer } from "@/lib/types";

type OfferRow = Offer & { branch_id?: string };

export async function getOffers(activeOnly = false): Promise<Offer[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("offers");

  const client = createPublicClient();
  if (client && activeOnly) {
    const { data, error } = await client
      .from("offers")
      .select("*")
      .eq("branch_id", BRANCH_ID)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (!error && data && data.length > 0) {
      const offers = (data as OfferRow[]).map(cleanOffer);
      return offers.filter((offer) => offer.is_active);
    }
  }

  const store = await readStoreFile();
  const offers = store.offers ?? defaultOffers();
  return activeOnly ? offers.filter((offer) => offer.is_active) : offers;
}

export async function getManageableOffers(): Promise<Offer[]> {
  const writer = await createStaffWriter();
  if (writer) {
    const { data, error } = await writer
      .from("offers")
      .select("*")
      .eq("branch_id", BRANCH_ID)
      .order("sort_order", { ascending: true });
    if (!error && data && data.length > 0) return (data as OfferRow[]).map(cleanOffer);
    if (!error && data && data.length === 0) {
      const store = await readStoreFile();
      if (store.offers) return store.offers;
    }
  }
  const store = await readStoreFile();
  return store.offers ?? defaultOffers();
}

function cleanOffer(row: OfferRow): Offer {
  return {
    id: row.id,
    title_en: row.title_en,
    title_ar: row.title_ar,
    subtitle_en: row.subtitle_en ?? "",
    subtitle_ar: row.subtitle_ar ?? "",
    badge_en: row.badge_en ?? "",
    badge_ar: row.badge_ar ?? "",
    original_price_aed: row.original_price_aed == null ? null : Number(row.original_price_aed),
    offer_price_aed: row.offer_price_aed == null ? null : Number(row.offer_price_aed),
    image_url: row.image_url,
    cta_type: row.cta_type === "cart" ? "cart" : "whatsapp",
    menu_item_id: row.menu_item_id,
    whatsapp_text_en: row.whatsapp_text_en ?? "",
    whatsapp_text_ar: row.whatsapp_text_ar ?? "",
    is_active: row.is_active,
    sort_order: row.sort_order ?? 0,
  };
}

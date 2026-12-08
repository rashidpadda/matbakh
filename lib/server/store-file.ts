import { cacheLife, cacheTag } from "next/cache";
import { promises as fs } from "fs";
import path from "path";
import { personDeals, type PersonDeal } from "@/lib/catering";
import { branch, deliveryZones } from "@/lib/seed-data";
import type { BranchSettings, MenuItem, MenuOverride, Offer } from "@/lib/types";

const storePath = path.join(process.cwd(), "data", "store-admin.json");

export type StoreFile = {
  deletedIds: string[];
  patches: Record<string, MenuOverride>;
  custom: MenuItem[];
  offers: Offer[] | null;
  branch: BranchSettings | null;
  deals: PersonDeal[] | null;
  /** Saved "Site & SEO" settings. Normalized on read, so older files without it still load. */
  site: unknown;
  /** "Website text" edits, keyed by message path. */
  text: unknown;
  /** Menu categories once the admin has edited them. */
  categories: unknown;
};

const empty: StoreFile = { deletedIds: [], patches: {}, custom: [], offers: null, branch: null, deals: null, site: null, text: null, categories: null };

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
      image: safeImage(saved.image) ?? fallback.image,
    };
  });
}

function safeImage(value: unknown) {
  if (typeof value !== "string") return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  return /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\//.test(value) ? value : null;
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

/** First-run offers. The admin "Offers" tab replaces them as soon as it saves. */
export function defaultOffers(): Offer[] {
  return seedOffers.map((offer, index) => ({ ...offer, is_active: true, sort_order: index }));
}

const seedOffers: Array<Omit<Offer, "is_active" | "sort_order">> = [
  {
    id: "iftar-box",
    title_en: "Iftar box",
    title_ar: "صندوق الإفطار",
    subtitle_en: "Chicken or mutton biryani, or chicken or mutton pulao, with one laban, two dates, and one water. Book a few boxes in the cart, or send a bulk count on WhatsApp for a gathering.",
    subtitle_ar: "برياني دجاج أو لحم، أو بلاو دجاج أو لحم، مع لبن وتمرين وماء. أضف الصناديق إلى السلة، أو أرسل الكمية على واتساب للتجمع.",
    badge_en: "AED 7",
    badge_ar: "٧ د.إ",
    original_price_aed: null,
    offer_price_aed: 7,
    image_url: null,
    cta_type: "whatsapp",
    menu_item_id: null,
    whatsapp_text_en: "Hello, I want Ramadan iftar boxes.\nDish:\nQuantity:\nArea:\nTime:",
    whatsapp_text_ar: "السلام عليكم، أبغى صناديق إفطار رمضان.\nالطبق:\nالكمية:\nالمنطقة:\nالوقت:",
  },
  {
    id: "family-trays",
    title_en: "Family tray feast",
    title_ar: "سفرة صواني العائلة",
    subtitle_en: "Build a family table from the printed trays, and add harees or zarda. Message the number of people and the area. The kitchen confirms how many trays to send.",
    subtitle_ar: "رتّب سفرة العائلة من صواني اللوحة، ويمكن إضافة هريس أو زرطة. أرسل عدد الأشخاص والمنطقة. المطبخ يؤكد عدد الصواني.",
    badge_en: "From AED 20",
    badge_ar: "من ٢٠ د.إ",
    original_price_aed: null,
    offer_price_aed: 20,
    image_url: null,
    cta_type: "whatsapp",
    menu_item_id: null,
    whatsapp_text_en: "Hello, I want a family tray order.\nPeople:\nDishes:\nArea:\nTime:",
    whatsapp_text_ar: "السلام عليكم، أبغى طلب صواني للعائلة.\nالأشخاص:\nالأطباق:\nالمنطقة:\nالوقت:",
  },
  {
    id: "suhoor-pulao",
    title_en: "Suhoor pulao",
    title_ar: "بلاو السحور",
    subtitle_en: "Chicken or mutton pulao from the same board in 700g, 900g, and 1200g. Order it in the cart for suhoor, or send the size on WhatsApp.",
    subtitle_ar: "بلاو دجاج أو لحم من نفس اللوحة بمقاس ٧٠٠ و٩٠٠ و١٢٠٠ غ. اطلبه من السلة للسحور، أو أرسل المقاس على واتساب.",
    badge_en: "AED 10 – 20",
    badge_ar: "١٠ – ٢٠ د.إ",
    original_price_aed: null,
    offer_price_aed: 10,
    image_url: null,
    cta_type: "whatsapp",
    menu_item_id: null,
    whatsapp_text_en: "Hello, I want pulao for suhoor.\nChicken or mutton:\nSize:\nArea:\nTime:",
    whatsapp_text_ar: "السلام عليكم، أبغى بلاو للسحور.\nدجاج أو لحم:\nالمقاس:\nالمنطقة:\nالوقت:",
  },
];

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
      site: parsed.site ?? null,
      text: parsed.text ?? null,
      categories: parsed.categories ?? null,
    };
  } catch {
    return { ...empty, patches: {}, deletedIds: [], custom: [] };
  }
}

export async function writeStoreFile(store: StoreFile) {
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  await fs.writeFile(storePath, JSON.stringify(store, null, 2));
}

export type Locale = "en" | "ar";

export type SpiceLevel = "mild" | "medium" | "spicy";

export type PaymentMethod = "stripe" | "cod";

export type PaymentStatus = "pending" | "paid" | "failed";

export type OrderStatus =
  | "new"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type StaffRole = "admin" | "kitchen";

export type DishKind =
  | "chicken"
  | "mutton"
  | "pulao"
  | "deg"
  | "side"
  | "drink"
  | "sweet";

export type CateringDish =
  | "chicken-biryani"
  | "mutton-biryani"
  | "chicken-pulao"
  | "mutton-pulao"
  | "harees"
  | "zarda";

export type CateringSize = "g700" | "g900" | "g1200" | "iftar" | "p2" | "p4" | "p6" | "p10";

export type DeliveryZone = {
  id: string;
  name_en: string;
  name_ar: string;
  fee_aed: number;
};

export type Portion = {
  id: string;
  label_en: string;
  label_ar: string;
  price_aed: number;
};

export type MenuItem = {
  id: string;
  branch_id: string;
  category_id: string;
  slug: string;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  image_url: string | null;
  base_price_aed: number;
  is_deg_or_catering: boolean;
  serves_pax: string;
  serves_pax_ar: string;
  is_available: boolean;
  tags: string[];
  portions: Portion[];
  kind: DishKind;
  allows_spice: boolean;
  allows_addons: boolean;
  catering?: { dish: CateringDish; size: CateringSize };
};

export type Addon = {
  id: string;
  name_en: string;
  name_ar: string;
  price_aed: number;
};

export type CartLine = {
  lineId: string;
  itemId: string;
  portionId: string | null;
  spice: SpiceLevel | null;
  addonIds: string[];
  quantity: number;
};

export type OrderItemSnapshot = {
  menu_item_id: string;
  slug: string;
  name_en: string;
  name_ar: string;
  portion_id: string | null;
  portion_label_en: string | null;
  portion_label_ar: string | null;
  spice: SpiceLevel | null;
  addons: Addon[];
  unit_price_aed: number;
  quantity: number;
  line_total_aed: number;
};

export type OrderRecord = {
  id: string;
  order_number: string;
  branch_id: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_area: string;
  delivery_address: string;
  order_notes: string | null;
  items: OrderItemSnapshot[];
  subtotal_aed: number;
  delivery_fee_aed: number;
  total_aed: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  created_at: string;
};

export type MenuOverride = {
  name_en?: string;
  name_ar?: string;
  description_en?: string;
  description_ar?: string;
  category_id?: string;
  image_url?: string | null;
  base_price_aed?: number;
  is_deg_or_catering?: boolean;
  serves_pax?: string;
  serves_pax_ar?: string;
  is_available?: boolean;
  tags?: string[];
};

export type OfferCta = "cart" | "whatsapp";

export type Offer = {
  id: string;
  title_en: string;
  title_ar: string;
  subtitle_en: string;
  subtitle_ar: string;
  badge_en: string;
  badge_ar: string;
  original_price_aed: number | null;
  offer_price_aed: number | null;
  image_url: string | null;
  cta_type: OfferCta;
  menu_item_id: string | null;
  whatsapp_text_en: string;
  whatsapp_text_ar: string;
  is_active: boolean;
  sort_order: number;
};

export type BranchSettings = {
  name_en: string;
  name_ar: string;
  address_en: string;
  address_ar: string;
  whatsapp_number: string;
  delivery_zones: DeliveryZone[];
};

export type CheckoutInput = {
  lines: CartLine[];
  customerName: string;
  customerPhone: string;
  zoneId: string;
  address: string;
  notes: string;
  paymentMethod: PaymentMethod;
};

/** One string in both languages. */
export type Localized = { en: string; ar: string };

export type FaqEntry = {
  id: string;
  question: Localized;
  answer: Localized;
};

/** Search snippet plus the visible heading and intro of one public page. */
export type PageCopy = {
  seo_title: Localized;
  seo_description: Localized;
  eyebrow: Localized;
  heading: Localized;
  intro: Localized;
};

export type PageKey = "home" | "ramadan" | "catering";

/** The few site fields client components need. Keeps page copy and FAQs out of every page payload. */
export type ClientSite = Pick<SiteSettings, "legal_name" | "city" | "latitude" | "longitude" | "map_url" | "logo_url">;

/** Everything the admin controls about the public site, its SEO, and its structured data. */
export type SiteSettings = {
  legal_name: Localized;
  city: Localized;
  postal_code: string;
  country_code: string;
  latitude: number;
  longitude: number;
  map_url: string;
  /** 24h "HH:MM" in Asia/Dubai. A closing time earlier than opening runs past midnight. */
  opens: string;
  closes: string;
  price_range: string;
  cuisines: string[];
  service_areas: string[];
  keywords: Localized;
  social_links: string[];
  og_image_url: string;
  logo_url: string;
  /** Square image for the browser tab and home screen. Empty uses the built-in brand mark. */
  favicon_url: string;
  theme_color: string;
  google_verification: string;
  bing_verification: string;
  ramadan_banner_enabled: boolean;
  ramadan_banner: { eyebrow: Localized; heading: Localized; cta: Localized };
  footer_blurb: Localized;
  /** "{name}" and "{city}" and "{brand}" are filled in per dish. */
  dish_title_template: Localized;
  pages: Record<PageKey, PageCopy>;
  faq_heading: { eyebrow: Localized; heading: Localized };
  faqs: FaqEntry[];
};

export type Category = {
  id: string;
  slug: string;
  name_en: string;
  name_ar: string;
  sort_order: number;
};

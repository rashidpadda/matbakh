import { pick } from "@/lib/site-settings-schema";
import { absoluteUrl, brandName, dishSeoSlug, priceRange, siteUrl } from "@/lib/seo";
import type { BranchSettings, Category, FaqEntry, MenuItem, SiteSettings } from "@/lib/types";

type JsonLd = Record<string, unknown>;

/** JSON.stringify does not escape "<", so admin text such as "</script>" could end the tag early. */
function serialize(entry: JsonLd) {
  return JSON.stringify(entry).replace(/</g, "\\u003c");
}

export function StructuredData({ data }: { data: JsonLd | JsonLd[] }) {
  const entries = Array.isArray(data) ? data : [data];
  return (
    <>
      {entries.map((entry, index) => (
        <script key={`${String(entry["@type"])}-${index}`} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialize(entry) }} />
      ))}
    </>
  );
}

function restaurantId(locale: string) {
  return `${siteUrl}/${locale}#restaurant`;
}

function portionRange(item: MenuItem) {
  const prices = item.portions.map((portion) => portion.price_aed);
  const low = prices.length ? Math.min(...prices) : item.base_price_aed;
  const high = prices.length ? Math.max(...prices) : item.base_price_aed;
  return { low, high };
}

function menuItemOffer(item: MenuItem) {
  const { low, high } = portionRange(item);
  const availability = item.is_available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  return low === high
    ? { "@type": "Offer", priceCurrency: "AED", price: low, availability }
    : { "@type": "AggregateOffer", priceCurrency: "AED", lowPrice: low, highPrice: high, offerCount: item.portions.length, availability };
}

function menuItemJson(locale: string, item: MenuItem, site: SiteSettings) {
  const ar = locale === "ar";
  return {
    "@type": "MenuItem",
    name: ar ? item.name_ar : item.name_en,
    description: (ar ? item.description_ar : item.description_en) || undefined,
    image: item.image_url ? absoluteUrl(item.image_url) : undefined,
    url: `${siteUrl}/${locale}/menu/${dishSeoSlug(item, site)}`,
    offers: menuItemOffer(item),
  };
}

function hours(site: SiteSettings) {
  return {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: site.opens,
    closes: site.closes,
  };
}

export function restaurantJsonLd(locale: string, site: SiteSettings, shop: BranchSettings, items: MenuItem[], categories: Category[]): JsonLd {
  const ar = locale === "ar";
  const listed = items.filter((item) => item.is_available);
  const sections = categories
    .map((category) => ({
      "@type": "MenuSection",
      name: ar ? category.name_ar : category.name_en,
      hasMenuItem: listed.filter((item) => item.category_id === category.id).map((item) => menuItemJson(locale, item, site)),
    }))
    .filter((section) => section.hasMenuItem.length > 0);

  return {
    "@context": "https://schema.org",
    "@type": ["Restaurant", "FoodEstablishment"],
    "@id": restaurantId(locale),
    name: pick(site.legal_name, locale),
    alternateName: brandName(shop, locale),
    description: pick(site.pages.home.seo_description, locale),
    servesCuisine: site.cuisines,
    priceRange: priceRange(site, items),
    currenciesAccepted: "AED",
    paymentAccepted: "Cash, Credit Card",
    telephone: shop.whatsapp_number ? `+${shop.whatsapp_number}` : undefined,
    url: `${siteUrl}/${locale}`,
    logo: absoluteUrl(site.logo_url),
    image: absoluteUrl(site.og_image_url || site.logo_url),
    sameAs: site.social_links.length ? site.social_links : undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: ar ? shop.address_ar : shop.address_en,
      addressLocality: pick(site.city, locale),
      addressRegion: pick(site.city, locale),
      postalCode: site.postal_code || undefined,
      addressCountry: site.country_code,
    },
    geo: { "@type": "GeoCoordinates", latitude: site.latitude, longitude: site.longitude },
    hasMap: site.map_url || undefined,
    areaServed: site.service_areas.map((name) => ({ "@type": "Place", name })),
    acceptsReservations: false,
    hasMenu: { "@type": "Menu", inLanguage: ar ? "ar" : "en", hasMenuSection: sections },
    openingHoursSpecification: hours(site),
    potentialAction: {
      "@type": "OrderAction",
      target: { "@type": "EntryPoint", urlTemplate: `${siteUrl}/${locale}#menu`, inLanguage: ar ? "ar" : "en" },
      deliveryMethod: "http://purl.org/goodrelations/v1#DeliveryModeOwnFleet",
    },
  };
}

export function websiteJsonLd(locale: string, site: SiteSettings, shop: BranchSettings): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/${locale}#website`,
    url: `${siteUrl}/${locale}`,
    name: brandName(shop, locale),
    alternateName: pick(site.legal_name, locale),
    inLanguage: locale === "ar" ? "ar-AE" : "en-AE",
    publisher: { "@id": restaurantId(locale) },
  };
}

export function faqJsonLd(locale: string, faqs: FaqEntry[]): JsonLd | null {
  if (faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: pick(item.question, locale),
      acceptedAnswer: { "@type": "Answer", text: pick(item.answer, locale) },
    })),
  };
}

export function breadcrumbJsonLd(locale: string, trail: Array<{ name: string; path: string }>): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      item: `${siteUrl}/${locale}${entry.path}`,
    })),
  };
}

export function dishJsonLd(locale: string, item: MenuItem, site: SiteSettings): JsonLd {
  return {
    "@context": "https://schema.org",
    ...menuItemJson(locale, item, site),
    "@id": `${siteUrl}/${locale}/menu/${dishSeoSlug(item, site)}#dish`,
    inLanguage: locale === "ar" ? "ar" : "en",
    offers: { ...menuItemOffer(item), seller: { "@id": restaurantId(locale) } },
  };
}

export function offersJsonLd(locale: string, title: string, offers: Array<{ name: string; description: string; price: number | null; image: string | null }>): JsonLd | null {
  if (offers.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    itemListElement: offers.map((offer, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Offer",
        name: offer.name,
        description: offer.description || undefined,
        image: offer.image ? absoluteUrl(offer.image) : undefined,
        price: offer.price ?? undefined,
        priceCurrency: offer.price != null ? "AED" : undefined,
        seller: { "@id": restaurantId(locale) },
      },
    })),
  };
}

export function compact(entries: Array<JsonLd | null>): JsonLd[] {
  return entries.filter((entry): entry is JsonLd => entry != null);
}

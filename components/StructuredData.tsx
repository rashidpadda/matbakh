import { branch, categories, seedMenu } from "@/lib/seed-data";
import { faqs, neighborhoods, seoMenu, siteUrl } from "@/lib/site-config";
import { restaurantPhone } from "@/lib/whatsapp";

export function StructuredData({ data }: { data: Record<string, unknown> | Array<Record<string, unknown>> }) {
  const entries = Array.isArray(data) ? data : [data];
  return (
    <>
      {entries.map((entry) => (
        <script
          key={String(entry["@type"])}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(entry) }}
        />
      ))}
    </>
  );
}

export function restaurantJsonLd(locale: string) {
  const ar = locale === "ar";
  const sections = categories.map((category) => ({
    "@type": "MenuSection",
    name: ar ? category.name_ar : category.name_en,
    hasMenuItem: seedMenu
      .filter((item) => item.category_id === category.id)
      .map((item) => {
        const seo = seoMenu.find((entry) => entry.item.slug === item.slug);
        const low = Math.min(...item.portions.map((portion) => portion.price_aed));
        const high = Math.max(...item.portions.map((portion) => portion.price_aed));
        return {
          "@type": "MenuItem",
          name: ar ? item.name_ar : item.name_en,
          description: ar ? item.description_ar : item.description_en,
          image: item.image_url ? `${siteUrl}${item.image_url}` : undefined,
          url: seo ? `${siteUrl}/${locale}/menu/${seo.seoSlug}` : `${siteUrl}/${locale}#menu`,
          offers: {
            "@type": "Offer",
            priceCurrency: "AED",
            price: low,
            highPrice: high,
            availability: item.is_available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
        };
      }),
  }));

  return {
    "@context": "https://schema.org",
    "@type": ["Restaurant", "FoodEstablishment"],
    name: ar ? branch.legal_ar : branch.legal_en,
    alternateName: ar ? branch.name_ar : branch.name_en,
    servesCuisine: ["Biryani", "Pulao", "Harees", "Zarda", "Pakistani", "Indian"],
    priceRange: "AED 5 - AED 20",
    telephone: `+${restaurantPhone()}`,
    url: `${siteUrl}/${locale}`,
    image: `${siteUrl}/brand/logo.png`,
    address: {
      "@type": "PostalAddress",
      streetAddress: ar ? branch.address_ar : branch.address_en,
      addressLocality: "Sharjah",
      addressRegion: "Sharjah",
      postalCode: branch.postal_code,
      addressCountry: "AE",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: branch.latitude,
      longitude: branch.longitude,
    },
    hasMap: branch.map_url,
    areaServed: neighborhoods.map((name) => ({ "@type": "City", name })),
    hasMenu: {
      "@type": "Menu",
      hasMenuSection: sections,
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "11:00",
      closes: "23:30",
    },
  };
}

export function faqJsonLd(locale: string) {
  const ar = locale === "ar";
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: ar ? item.q_ar : item.q_en,
      acceptedAnswer: {
        "@type": "Answer",
        text: ar ? item.a_ar : item.a_en,
      },
    })),
  };
}

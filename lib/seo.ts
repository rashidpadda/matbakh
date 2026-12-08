import type { Metadata } from "next";
import { pick } from "@/lib/site-settings-schema";
import type { BranchSettings, MenuItem, SiteSettings } from "@/lib/types";

/**
 * The public address Google sees in canonicals, the sitemap and robots.txt.
 * Set NEXT_PUBLIC_SITE_URL to the real domain. On Vercel, fall back to the
 * project's production domain so a missing variable never publishes localhost.
 */
const vercelProductionHost = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || (vercelProductionHost ? `https://${vercelProductionHost}` : "http://localhost:3000")
).replace(/\/$/, "");

export const locales = ["en", "ar"] as const;

/** Public, indexable paths that are not dish pages. */
export const publicPaths = ["", "/catering", "/ramadan-offers"] as const;

function suffixOf(path: string) {
  return path.startsWith("/") ? path : path ? `/${path}` : "";
}

export function absoluteUrl(pathOrUrl: string) {
  if (!pathOrUrl) return "";
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${siteUrl}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

export function localeTag(locale: string) {
  return locale === "ar" ? "ar_AE" : "en_AE";
}

export function languageAlternates(path = "") {
  const suffix = suffixOf(path);
  return {
    "en-AE": `${siteUrl}/en${suffix}`,
    "ar-AE": `${siteUrl}/ar${suffix}`,
    "x-default": `${siteUrl}/en${suffix}`,
  };
}

export function pageAlternates(locale: string, path = ""): Metadata["alternates"] {
  return { canonical: `${siteUrl}/${locale}${suffixOf(path)}`, languages: languageAlternates(path) };
}

export function brandName(shop: BranchSettings, locale: string) {
  return locale === "ar" ? shop.name_ar : shop.name_en;
}

export function shareImage(site: SiteSettings, image?: string | null) {
  return absoluteUrl(image || site.og_image_url || site.logo_url);
}

export function socialMeta({
  locale,
  title,
  description,
  path = "",
  site,
  shop,
  image,
  imageAlt,
  type = "website",
}: {
  locale: string;
  title: string;
  description: string;
  path?: string;
  site: SiteSettings;
  shop: BranchSettings;
  image?: string | null;
  imageAlt?: string;
  type?: "website" | "article";
}): Pick<Metadata, "openGraph" | "twitter"> {
  const url = shareImage(site, image);
  const images = url ? [{ url, alt: imageAlt || title }] : undefined;
  return {
    openGraph: {
      title,
      description,
      url: `${siteUrl}/${locale}${suffixOf(path)}`,
      siteName: brandName(shop, locale),
      locale: localeTag(locale),
      alternateLocale: [localeTag(locale === "ar" ? "en" : "ar")],
      type,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images: url ? [url] : undefined },
  };
}

export function keywordList(site: SiteSettings, locale: string) {
  return pick(site.keywords, locale)
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function fillTemplate(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

function citySlug(site: Pick<SiteSettings, "city">) {
  return site.city.en
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Search-friendly dish URL, built from the live dish and the admin's city. */
export function dishSeoSlug(item: Pick<MenuItem, "slug" | "tags">, site: Pick<SiteSettings, "city">) {
  const city = citySlug(site);
  const prefix = item.tags.includes("iftar") ? "ramadan-" : "";
  return `${prefix}${item.slug}${city ? `-${city}` : ""}`;
}

export type SlugEntry = { slug: string; seoSlug: string };

/**
 * Finds a dish by its current SEO slug, its plain slug, or an older SEO slug
 * (for example after the city was renamed). `canonical` is false when the caller should redirect.
 * Pure, so the proxy can answer 404 and 308 before the page starts streaming.
 */
export function resolveSlug<T extends SlugEntry>(entries: T[], slug: string) {
  const exact = entries.find((entry) => entry.seoSlug === slug);
  if (exact) return { entry: exact, canonical: true };
  const plain = slug.replace(/^ramadan-/, "");
  const entry = entries
    .filter((candidate) => plain === candidate.slug || plain.startsWith(`${candidate.slug}-`))
    .sort((a, b) => b.slug.length - a.slug.length)[0];
  return entry ? { entry, canonical: false } : null;
}

export function resolveDish(items: MenuItem[], slug: string, site: SiteSettings) {
  const found = resolveSlug(items.map((item) => ({ slug: item.slug, seoSlug: dishSeoSlug(item, site), item })), slug);
  return found ? { item: found.entry.item, seoSlug: found.entry.seoSlug, canonical: found.canonical } : null;
}

export function dishAlt(locale: string, item: Pick<MenuItem, "name_en" | "name_ar">, site: Pick<SiteSettings, "city">, shop: Pick<BranchSettings, "name_en" | "name_ar">) {
  return locale === "ar"
    ? `${item.name_ar} من ${shop.name_ar} في ${site.city.ar}`
    : `${item.name_en} from ${shop.name_en} in ${site.city.en}`;
}

export function priceBounds(items: MenuItem[]) {
  const prices = items.flatMap((item) => item.portions.map((portion) => portion.price_aed)).filter((price) => price > 0);
  if (prices.length === 0) return null;
  return { low: Math.min(...prices), high: Math.max(...prices) };
}

/** The admin's price range, or one computed from the live menu. */
export function priceRange(site: SiteSettings, items: MenuItem[]) {
  if (site.price_range) return site.price_range;
  const bounds = priceBounds(items);
  return bounds ? `AED ${bounds.low} - AED ${bounds.high}` : undefined;
}

/** Shared metadata for a public page whose copy lives in the admin "Site & SEO" tab. */
export function pageMetadata({
  locale,
  path,
  title,
  description,
  site,
  shop,
  image,
  imageAlt,
  type,
}: {
  locale: string;
  path: string;
  title: string;
  description: string;
  site: SiteSettings;
  shop: BranchSettings;
  image?: string | null;
  imageAlt?: string;
  type?: "website" | "article";
}): Metadata {
  return {
    title: { absolute: title },
    description,
    keywords: keywordList(site, locale),
    alternates: pageAlternates(locale, path),
    ...socialMeta({ locale, title, description, path, site, shop, image, imageAlt, type }),
  };
}

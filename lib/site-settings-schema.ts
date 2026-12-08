import { defaultSiteSettings } from "@/lib/site-defaults";
import type { FaqEntry, Localized, PageCopy, PageKey, SiteSettings } from "@/lib/types";

const pageKeys: PageKey[] = ["home", "ramadan", "catering"];

type Loose = Record<string, unknown>;

function isObject(value: unknown): value is Loose {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, fallback: string, max = 600) {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, max);
}

/** A blank side falls back to the other language, then to the default. */
function localized(value: unknown, fallback: Localized, max = 600): Localized {
  if (!isObject(value)) return { ...fallback };
  const en = text(value.en, "", max);
  const ar = text(value.ar, "", max);
  if (!en && !ar) return { ...fallback };
  return { en: en || ar, ar: ar || en };
}

function list(value: unknown, fallback: string[], max = 40) {
  const source = typeof value === "string" ? value.split(/\n|,/) : Array.isArray(value) ? value : null;
  if (!source) return [...fallback];
  const items = source
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim().slice(0, 120))
    .filter(Boolean);
  return [...new Set(items)].slice(0, max);
}

function number(value: unknown, fallback: number, min: number, max: number) {
  const parsed = typeof value === "string" && value.trim() === "" ? NaN : Number(value);
  return Number.isFinite(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
}

function clock(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return fallback;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return fallback;
  return `${String(hour).padStart(2, "0")}:${match[2]}`;
}

function url(value: unknown, fallback: string, allowRelative = false) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (allowRelative && trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : fallback;
  } catch {
    return fallback;
  }
}

function urls(value: unknown, fallback: string[]) {
  return list(value, fallback, 12)
    .map((entry) => url(entry, ""))
    .filter(Boolean);
}

function page(value: unknown, fallback: PageCopy): PageCopy {
  const source = isObject(value) ? value : {};
  return {
    seo_title: localized(source.seo_title, fallback.seo_title, 120),
    seo_description: localized(source.seo_description, fallback.seo_description, 320),
    eyebrow: localized(source.eyebrow, fallback.eyebrow, 120),
    heading: localized(source.heading, fallback.heading, 200),
    intro: localized(source.intro, fallback.intro, 600),
  };
}

function faqs(value: unknown, fallback: FaqEntry[]): FaqEntry[] {
  if (!Array.isArray(value)) return fallback.map((entry) => ({ ...entry }));
  const seen = new Set<string>();
  const out: FaqEntry[] = [];
  value.forEach((raw, index) => {
    if (!isObject(raw)) return;
    const blank = { en: "", ar: "" };
    const question = localized(raw.question, blank, 300);
    const answer = localized(raw.answer, blank, 1500);
    if (!question.en || !answer.en) return;
    let id = text(raw.id, "", 60).toLowerCase().replace(/[^a-z0-9-]+/g, "-") || `faq-${index + 1}`;
    while (seen.has(id)) id = `${id}-${index + 1}`;
    seen.add(id);
    out.push({ id, question, answer });
  });
  return out.slice(0, 30);
}

/** Fills every missing or invalid field from the defaults. Safe for stored data and for admin input. */
export function normalizeSiteSettings(input: unknown): SiteSettings {
  const base = defaultSiteSettings();
  const raw = isObject(input) ? input : {};
  const banner = isObject(raw.ramadan_banner) ? raw.ramadan_banner : {};
  const faqHeading = isObject(raw.faq_heading) ? raw.faq_heading : {};
  const pages = isObject(raw.pages) ? raw.pages : {};
  const theme = text(raw.theme_color, base.theme_color, 9);

  return {
    legal_name: localized(raw.legal_name, base.legal_name, 120),
    city: localized(raw.city, base.city, 60),
    postal_code: text(raw.postal_code, base.postal_code, 20),
    country_code: /^[A-Za-z]{2}$/.test(text(raw.country_code, "")) ? text(raw.country_code, "").toUpperCase() : base.country_code,
    latitude: number(raw.latitude, base.latitude, -90, 90),
    longitude: number(raw.longitude, base.longitude, -180, 180),
    map_url: url(raw.map_url, base.map_url),
    opens: clock(raw.opens, base.opens),
    closes: clock(raw.closes, base.closes),
    price_range: text(raw.price_range, base.price_range, 40),
    cuisines: list(raw.cuisines, base.cuisines, 12),
    service_areas: list(raw.service_areas, base.service_areas, 40),
    keywords: localized(raw.keywords, base.keywords, 600),
    social_links: urls(raw.social_links, base.social_links),
    og_image_url: url(raw.og_image_url, base.og_image_url, true),
    logo_url: url(raw.logo_url, base.logo_url, true) || base.logo_url,
    favicon_url: url(raw.favicon_url, base.favicon_url, true),
    theme_color: /^#[0-9a-fA-F]{6}$/.test(theme) ? theme : base.theme_color,
    google_verification: text(raw.google_verification, base.google_verification, 120).replace(/[^\w-]/g, ""),
    bing_verification: text(raw.bing_verification, base.bing_verification, 120).replace(/[^\w-]/g, ""),
    ramadan_banner_enabled: typeof raw.ramadan_banner_enabled === "boolean" ? raw.ramadan_banner_enabled : base.ramadan_banner_enabled,
    ramadan_banner: {
      eyebrow: localized(banner.eyebrow, base.ramadan_banner.eyebrow, 120),
      heading: localized(banner.heading, base.ramadan_banner.heading, 200),
      cta: localized(banner.cta, base.ramadan_banner.cta, 80),
    },
    footer_blurb: localized(raw.footer_blurb, base.footer_blurb, 400),
    dish_title_template: localized(raw.dish_title_template, base.dish_title_template, 120),
    pages: Object.fromEntries(pageKeys.map((key) => [key, page(pages[key], base.pages[key])])) as Record<PageKey, PageCopy>,
    faq_heading: {
      eyebrow: localized(faqHeading.eyebrow, base.faq_heading.eyebrow, 120),
      heading: localized(faqHeading.heading, base.faq_heading.heading, 200),
    },
    faqs: faqs(raw.faqs, base.faqs),
  };
}

export function pick(value: Localized, locale: string) {
  return locale === "ar" ? value.ar : value.en;
}

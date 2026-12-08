import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/server/catalog";
import { getSiteSettings } from "@/lib/server/site-settings";
import { absoluteUrl, dishSeoSlug, languageAlternates, locales, publicPaths, siteUrl } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [items, site] = await Promise.all([getCatalog(), getSiteSettings()]);
  const pages = publicPaths.map((path) => ({ path, images: [] as string[] }));
  const dishes = items.map((item) => ({
    path: `/menu/${dishSeoSlug(item, site)}`,
    images: item.image_url ? [absoluteUrl(item.image_url)] : [],
  }));

  return [...pages, ...dishes].flatMap(({ path, images }) =>
    locales.map((locale) => ({
      url: `${siteUrl}/${locale}${path}`,
      changeFrequency: path === "" ? ("daily" as const) : ("weekly" as const),
      priority: path === "" ? 1 : path.startsWith("/menu") ? 0.7 : 0.8,
      images: images.length ? images : undefined,
      alternates: { languages: languageAlternates(path) },
    })),
  );
}

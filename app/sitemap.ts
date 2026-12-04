import type { MetadataRoute } from "next";
import { publicPaths, seoMenu, siteUrl } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [...publicPaths, ...seoMenu.map((entry) => `/menu/${entry.seoSlug}`)];
  return paths.flatMap((path) =>
    (["en", "ar"] as const).map((locale) => ({
      url: `${siteUrl}/${locale}${path}`,
      changeFrequency: path === "" ? "daily" : "weekly",
      priority: path === "" ? 1 : path.startsWith("/menu") ? 0.7 : 0.8,
      alternates: {
        languages: {
          "en-AE": `${siteUrl}/en${path}`,
          "ar-AE": `${siteUrl}/ar${path}`,
          "x-default": `${siteUrl}/en${path}`,
        },
      },
    })),
  );
}

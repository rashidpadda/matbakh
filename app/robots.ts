import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

const privateAreas = ["/admin", "/kitchen", "/login", "/account"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", ...privateAreas, ...["en", "ar"].flatMap((locale) => privateAreas.map((path) => `/${locale}${path}`))],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}

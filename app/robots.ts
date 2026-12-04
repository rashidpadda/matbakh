import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api", "/admin", "/kitchen", "/en/admin", "/ar/admin", "/en/admin/login", "/ar/admin/login", "/en/kitchen", "/ar/kitchen", "/en/login", "/ar/login", "/en/account", "/ar/account"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}

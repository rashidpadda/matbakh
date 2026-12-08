import type { MetadataRoute } from "next";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getSiteSettings } from "@/lib/server/site-settings";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const [site, shop] = await Promise.all([getSiteSettings(), getBranchSettings()]);
  return {
    name: site.legal_name.en,
    short_name: shop.name_en,
    description: site.pages.home.seo_description.en,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: site.theme_color,
    lang: "en",
    dir: "auto",
    categories: ["food", "shopping"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

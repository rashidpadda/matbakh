import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/server/catalog";
import { getSiteSettings } from "@/lib/server/site-settings";
import { dishSeoSlug } from "@/lib/seo";

/** Read by proxy.ts so unknown dish URLs get a real 404 and old ones a real 308. */
export async function GET() {
  const [items, site] = await Promise.all([getCatalog(), getSiteSettings()]);
  return NextResponse.json(items.map((item) => ({ slug: item.slug, seoSlug: dishSeoSlug(item, site) })));
}

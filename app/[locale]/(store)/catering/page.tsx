import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CateringBuilder } from "@/components/CateringBuilder";
import { StructuredData, breadcrumbJsonLd } from "@/components/StructuredData";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getSiteSettings } from "@/lib/server/site-settings";
import { pick } from "@/lib/site-settings-schema";
import { brandName, pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const [site, shop] = await Promise.all([getSiteSettings(), getBranchSettings()]);
  const copy = site.pages.catering;
  return pageMetadata({ locale, path: "/catering", title: pick(copy.seo_title, locale), description: pick(copy.seo_description, locale), site, shop });
}

export default async function CateringPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [site, shop] = await Promise.all([getSiteSettings(), getBranchSettings()]);
  const copy = site.pages.catering;
  const heading = pick(copy.heading, locale);
  return (
    <>
      <StructuredData data={breadcrumbJsonLd(locale, [{ name: brandName(shop, locale), path: "" }, { name: heading, path: "/catering" }])} />
      <CateringBuilder heading anchor="catering" copy={{ eyebrow: pick(copy.eyebrow, locale), heading, intro: pick(copy.intro, locale) }} />
    </>
  );
}

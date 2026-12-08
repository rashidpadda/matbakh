import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CateringBuilder } from "@/components/CateringBuilder";
import { FaqSection } from "@/components/FaqSection";
import { Hero, TrustStrip } from "@/components/Hero";
import { MenuSection } from "@/components/MenuSection";
import { RamadanBanner } from "@/components/RamadanBanner";
import { StructuredData, compact, faqJsonLd } from "@/components/StructuredData";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getSiteSettings } from "@/lib/server/site-settings";
import { pick } from "@/lib/site-settings-schema";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const [site, shop] = await Promise.all([getSiteSettings(), getBranchSettings()]);
  const copy = site.pages.home;
  return pageMetadata({ locale, path: "", title: pick(copy.seo_title, locale), description: pick(copy.seo_description, locale), site, shop });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const site = await getSiteSettings();
  const catering = site.pages.catering;
  return (
    <>
      <StructuredData data={compact([faqJsonLd(locale, site.faqs)])} />
      <Hero locale={locale} />
      <MenuSection />
      <RamadanBanner locale={locale} />
      <TrustStrip />
      <CateringBuilder copy={{ eyebrow: pick(catering.eyebrow, locale), heading: pick(catering.heading, locale), intro: pick(catering.intro, locale) }} />
      <FaqSection locale={locale} site={site} />
    </>
  );
}

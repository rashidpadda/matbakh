import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CateringBuilder } from "@/components/CateringBuilder";
import { FaqSection } from "@/components/FaqSection";
import { Hero, TrustStrip } from "@/components/Hero";
import { MenuSection } from "@/components/MenuSection";
import { RamadanBanner } from "@/components/RamadanBanner";
import { StructuredData, faqJsonLd } from "@/components/StructuredData";
import { ZonesSection } from "@/components/ZonesSection";
import { seoCopy } from "@/lib/site-config";
import { pageAlternates, socialMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const copy = locale === "ar" ? seoCopy.ar : seoCopy.en;
  return {
    title: { absolute: copy.title },
    description: copy.description,
    alternates: pageAlternates(locale),
    ...socialMeta(locale, copy.title, copy.description),
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <StructuredData data={faqJsonLd(locale)} />
      <Hero locale={locale} />
      <TrustStrip />
      <RamadanBanner locale={locale} />
      <MenuSection />
      <CateringBuilder />
      <ZonesSection compact />
      <FaqSection locale={locale} />
    </>
  );
}

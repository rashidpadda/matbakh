import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { shimmer } from "@/lib/shimmer";
import { Link } from "@/i18n/navigation";
import { FaqSection } from "@/components/FaqSection";
import { StructuredData, breadcrumbJsonLd, compact, faqJsonLd, offersJsonLd } from "@/components/StructuredData";
import { OfferCards } from "@/components/OfferCards";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getCatalog } from "@/lib/server/catalog";
import { getOffers } from "@/lib/server/offers";
import { getSiteSettings } from "@/lib/server/site-settings";
import { pick } from "@/lib/site-settings-schema";
import { brandName, dishAlt, dishSeoSlug, pageMetadata } from "@/lib/seo";
import { btnPrimary } from "@/lib/styles";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const [site, shop, offers] = await Promise.all([getSiteSettings(), getBranchSettings(), getOffers(true)]);
  const copy = site.pages.ramadan;
  return pageMetadata({
    locale,
    path: "/ramadan-offers",
    title: pick(copy.seo_title, locale),
    description: pick(copy.seo_description, locale),
    site,
    shop,
    image: offers.find((offer) => offer.image_url)?.image_url,
  });
}

export default async function RamadanOffersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ar = locale === "ar";
  const t = await getTranslations({ locale, namespace: "pages" });
  const [offers, shop, site, items] = await Promise.all([getOffers(true), getBranchSettings(), getSiteSettings(), getCatalog()]);
  const copy = site.pages.ramadan;
  const heading = pick(copy.heading, locale);
  const iftar = items.filter((item) => item.tags.includes("iftar") && item.is_available);

  return (
    <>
      <StructuredData
        data={compact([
          breadcrumbJsonLd(locale, [{ name: brandName(shop, locale), path: "" }, { name: heading, path: "/ramadan-offers" }]),
          offersJsonLd(
            locale,
            heading,
            offers.map((offer) => ({
              name: ar ? offer.title_ar : offer.title_en,
              description: ar ? offer.subtitle_ar : offer.subtitle_en,
              price: offer.offer_price_aed,
              image: offer.image_url,
            })),
          ),
          faqJsonLd(locale, site.faqs),
        ])}
      />
      <article className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{pick(copy.eyebrow, locale)}</p>
        <h1 className="mt-2 max-w-3xl text-4xl font-semibold tracking-tight text-ink sm:text-5xl">{heading}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-mute">{pick(copy.intro, locale)}</p>
        <div className="mt-8">
          <OfferCards offers={offers} locale={locale} phone={shop.whatsapp_number} />
        </div>
        {iftar.length ? (
          <div className="mt-10">
            <h2 className="text-2xl font-semibold text-ink">{t("iftarBoxesTitle")}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {iftar.map((item) => (
                <Link key={item.id} href={`/menu/${dishSeoSlug(item, site)}`} className="reveal lift overflow-hidden rounded-2xl border border-line bg-white">
                  {item.image_url ? (
                    <Image placeholder={shimmer}
                      src={item.image_url}
                      alt={dishAlt(locale, item, site, shop)}
                      width={640}
                      height={480}
                      sizes="(min-width: 1024px) 240px, 50vw"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : null}
                  <div className="bg-[#ffe14a] px-3 py-3 text-center">
                    <p className="font-bold" dir="rtl" style={{ fontFamily: "var(--font-arabic)" }}>
                      {item.name_ar}
                    </p>
                    {ar ? null : <p className="text-xs font-extrabold uppercase">{item.name_en}</p>}
                  </div>
                </Link>
              ))}
            </div>
            <Link href="/#menu" className={`${btnPrimary} mt-6`}>
              {t("orderFromBoard")}
            </Link>
          </div>
        ) : null}
      </article>
      <FaqSection locale={locale} site={site} />
    </>
  );
}

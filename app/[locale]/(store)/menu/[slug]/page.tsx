import type { Metadata } from "next";
import Image from "next/image";
import { shimmer } from "@/lib/shimmer";
import { notFound, permanentRedirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { StructuredData, breadcrumbJsonLd, dishJsonLd } from "@/components/StructuredData";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getCatalog } from "@/lib/server/catalog";
import { getSiteSettings } from "@/lib/server/site-settings";
import { pick } from "@/lib/site-settings-schema";
import { brandName, dishAlt, dishSeoSlug, fillTemplate, pageMetadata, resolveDish } from "@/lib/seo";
import { formatAed } from "@/lib/format";
import { btnPrimary } from "@/lib/styles";

export const instant = false;

export async function generateStaticParams() {
  const [items, site] = await Promise.all([getCatalog(), getSiteSettings()]);
  return items.map((item) => ({ slug: dishSeoSlug(item, site) }));
}

async function load(slug: string) {
  const [items, site, shop] = await Promise.all([getCatalog(), getSiteSettings(), getBranchSettings()]);
  const found = resolveDish(items, decodeURIComponent(slug), site);
  return found ? { ...found, site, shop } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const found = await load(slug);
  if (!found) return { title: { absolute: "404" }, robots: { index: false, follow: true } };
  const { item, seoSlug, site, shop } = found;
  const ar = locale === "ar";
  const title = fillTemplate(pick(site.dish_title_template, locale), {
    name: ar ? item.name_ar : item.name_en,
    city: pick(site.city, locale),
    brand: brandName(shop, locale),
  });
  const description = (ar ? item.description_ar : item.description_en) || pick(site.pages.home.seo_description, locale);
  return pageMetadata({
    locale,
    path: `/menu/${seoSlug}`,
    title,
    description: description.slice(0, 300),
    site,
    shop,
    image: item.image_url,
    imageAlt: dishAlt(locale, item, site, shop),
    type: "article",
  });
}

export default async function MenuItemPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const found = await load(slug);
  if (!found) notFound();
  const { item, seoSlug, canonical, site, shop } = found;
  if (!canonical) permanentRedirect(`/${locale}/menu/${seoSlug}`);
  const ar = locale === "ar";
  const t = await getTranslations({ locale, namespace: "pages" });
  const city = pick(site.city, locale);
  const name = ar ? item.name_ar : item.name_en;
  const prices = item.portions.map((portion) => portion.price_aed);
  const low = prices.length ? Math.min(...prices) : item.base_price_aed;
  const high = prices.length ? Math.max(...prices) : item.base_price_aed;

  return (
    <article className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2">
      <StructuredData
        data={[
          dishJsonLd(locale, item, site),
          breadcrumbJsonLd(locale, [
            { name: brandName(shop, locale), path: "" },
            { name: t("menu"), path: "/#menu" },
            { name, path: `/menu/${seoSlug}` },
          ]),
        ]}
      />
      {item.image_url ? (
        <Image placeholder={shimmer}
          src={item.image_url}
          alt={dishAlt(locale, item, site, shop)}
          width={960}
          height={960}
          priority
          sizes="(min-width: 768px) 480px, 100vw"
          className="w-full rounded-[28px] border border-line bg-[#f4f1ec] object-cover"
        />
      ) : null}
      <div>
        <nav aria-label={t("breadcrumb")} className="text-sm text-mute">
          <Link href="/" className="hover:text-saffron">{brandName(shop, locale)}</Link>
          <span aria-hidden="true"> / </span>
          <Link href="/#menu" className="hover:text-saffron">{t("menu")}</Link>
        </nav>
        <p className="mt-3 text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{city}</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink">{t("dishIn", { name, city })}</h1>
        {ar ? null : (
          <p className="mt-2 text-lg font-bold text-[#e31c23]" dir="rtl" lang="ar" style={{ fontFamily: "var(--font-arabic)" }}>
            {item.name_ar}
          </p>
        )}
        <p className="mt-4 text-base leading-7 text-mute">{ar ? item.description_ar : item.description_en}</p>
        <p className="mt-4 text-sm font-semibold text-ink">
          {low === high ? formatAed(low, locale) : `${formatAed(low, locale)} – ${formatAed(high, locale)}`}
          {item.is_available ? null : <span className="ms-2 rounded-full bg-ink px-2.5 py-1 text-xs text-white">{t("soldOut")}</span>}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/#menu" className={btnPrimary}>
            {t("orderFromBoard")}
          </Link>
          <Link href="/ramadan-offers" className="inline-flex items-center text-sm font-semibold text-saffron">
            {t("ramadanOffers")}
          </Link>
        </div>
      </div>
    </article>
  );
}

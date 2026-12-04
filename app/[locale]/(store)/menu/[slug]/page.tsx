import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Image from "next/image";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { dishAlt, findSeoItem, seoMenu } from "@/lib/site-config";
import { pageAlternates, socialMeta } from "@/lib/seo";
import { formatAed } from "@/lib/format";
import { btnPrimary } from "@/lib/styles";

export const instant = false;

export function generateStaticParams() {
  return seoMenu.map((entry) => ({ slug: entry.seoSlug }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const found = findSeoItem(slug);
  if (!found) return {};
  const { item, seoSlug } = found;
  const ar = locale === "ar";
  const name = ar ? item.name_ar : item.name_en;
  const title = ar ? `${name} في الشارقة | التاج الرمادي` : `${item.name_en} in Sharjah | Al Taj Al Ramady`;
  const description = ar ? item.description_ar : item.description_en;
  return {
    title: { absolute: title },
    description,
    alternates: pageAlternates(locale, `/menu/${seoSlug}`),
    ...socialMeta(locale, title, description, `/menu/${seoSlug}`),
  };
}

export default async function MenuItemPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 3600, expire: 86400 });
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const found = findSeoItem(slug);
  if (!found) notFound();
  const { item } = found;
  const ar = locale === "ar";
  const low = Math.min(...item.portions.map((portion) => portion.price_aed));
  const high = Math.max(...item.portions.map((portion) => portion.price_aed));

  return (
    <article className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2">
      {item.image_url ? (
        <Image
          src={item.image_url}
          alt={dishAlt(locale, item.name_en, item.name_ar)}
          width={960}
          height={960}
          priority
          sizes="(min-width: 768px) 480px, 100vw"
          className="w-full rounded-[28px] border border-line bg-[#f4f1ec] object-cover"
        />
      ) : null}
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{ar ? "الشارقة" : "Sharjah"}</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink">{ar ? `${item.name_ar} في الشارقة` : `${item.name_en} in Sharjah`}</h1>
        <p className="mt-2 text-lg font-bold text-[#e31c23]" dir="rtl" style={{ fontFamily: "var(--font-arabic)" }}>
          {item.name_ar}
        </p>
        <p className="mt-4 text-base leading-7 text-mute">{ar ? item.description_ar : item.description_en}</p>
        <p className="mt-4 text-sm font-semibold text-ink">
          {low === high ? formatAed(low, locale) : `${formatAed(low, locale)} – ${formatAed(high, locale)}`}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/#menu" className={btnPrimary}>
            {ar ? "اطلب من اللوحة" : "Order from the board"}
          </Link>
          <Link href="/ramadan-offers" className="inline-flex items-center text-sm font-semibold text-saffron">
            {ar ? "عروض رمضان" : "Ramadan offers"}
          </Link>
        </div>
      </div>
    </article>
  );
}

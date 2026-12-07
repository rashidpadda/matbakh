import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { FaqSection } from "@/components/FaqSection";
import { StructuredData, faqJsonLd } from "@/components/StructuredData";
import { OfferCards } from "@/components/OfferCards";
import { dishAlt, seoMenu } from "@/lib/site-config";
import { pageAlternates, socialMeta } from "@/lib/seo";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getOffers } from "@/lib/server/offers";
import { btnPrimary } from "@/lib/styles";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const ar = locale === "ar";
  const title = ar ? "عروض إفطار رمضان في الشارقة | التاج الرمادي" : "Ramadan Iftar Offers in Sharjah | Al Taj Al Ramady";
  const description = ar
    ? "صناديق إفطار رمضان بـ ٧ دراهم مع لبن وتمرين وماء، وصواني برياني وبلاو للعائلة في الشارقة. توصيل إلى المجاز والنهضة والمويلح والخان."
    : "Ramadan iftar boxes at AED 7 with laban, dates, and water, plus family biryani and pulao trays in Sharjah. Delivery in Al Majaz, Al Nahda, Muwaileh, and Al Khan.";
  return {
    title: { absolute: title },
    description,
    alternates: pageAlternates(locale, "/ramadan-offers"),
    ...socialMeta(locale, title, description, "/ramadan-offers"),
  };
}

export default async function RamadanOffersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ar = locale === "ar";
  const [offers, shop] = await Promise.all([getOffers(true), getBranchSettings()]);
  const iftar = seoMenu.filter((entry) => entry.item.tags.includes("iftar"));

  return (
    <>
      <StructuredData data={faqJsonLd(locale)} />
      <article className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{ar ? "رمضان في الشارقة" : "Ramadan in Sharjah"}</p>
        <h1 className="mt-2 max-w-3xl text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          {ar ? "عروض إفطار وسحور من التاج الرمادي." : "Iftar and suhoor from Al Taj Al Ramady."}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-mute">
          {ar
            ? "الأسعار هي أسعار اللوحة: صندوق الإفطار ٧ دراهم، وصواني البرياني والبلاو ١٠ و١٥ و٢٠ درهماً. اطلب من السلة أو أكّد الكمية على واتساب."
            : "Prices are the board prices: an iftar box is AED 7, and biryani or pulao trays are AED 10, 15, and 20. Order in the cart, or confirm a larger count on WhatsApp."}
        </p>
        <div className="mt-8">
          <OfferCards offers={offers} locale={locale} phone={shop.whatsapp_number} />
        </div>
        <div className="mt-10">
          <h2 className="text-2xl font-semibold text-ink">{ar ? "صناديق الإفطار على اللوحة" : "Iftar boxes on the board"}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {iftar.map(({ item, seoSlug }) => (
              <Link key={item.id} href={`/menu/${seoSlug}`} className="overflow-hidden rounded-2xl border border-line bg-white">
                {item.image_url ? (
                  <Image
                    src={item.image_url}
                    alt={dishAlt(locale, item.name_en, item.name_ar)}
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
            {ar ? "اطلب من اللوحة" : "Order from the board"}
          </Link>
        </div>
      </article>
      <FaqSection locale={locale} />
    </>
  );
}

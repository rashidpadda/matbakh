import { Link } from "@/i18n/navigation";
import { OfferCards } from "@/components/OfferCards";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getOffers } from "@/lib/server/offers";
import { getSiteSettings } from "@/lib/server/site-settings";
import { pick } from "@/lib/site-settings-schema";
import { btnPrimary } from "@/lib/styles";

export async function RamadanBanner({ locale }: { locale: string }) {
  const [offers, shop, site] = await Promise.all([getOffers(true), getBranchSettings(), getSiteSettings()]);
  if (!site.ramadan_banner_enabled || offers.length === 0) return null;
  const banner = site.ramadan_banner;
  return (
    <section className="mx-auto max-w-6xl px-4 py-6 md:py-10">
      <div className="reveal overflow-hidden rounded-[28px] border border-[#146b28] bg-[#1c8c38] p-5 text-white shadow-card sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffe14a]">{pick(banner.eyebrow, locale)}</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
          {pick(banner.heading, locale)}
        </h2>
        <div className="mt-6">
          <OfferCards offers={offers} locale={locale} phone={shop.whatsapp_number} />
        </div>
        <Link href="/ramadan-offers" className={`${btnPrimary} mt-5`}>
          {pick(banner.cta, locale)}
        </Link>
      </div>
    </section>
  );
}

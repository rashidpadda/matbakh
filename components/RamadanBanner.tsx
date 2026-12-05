import { Link } from "@/i18n/navigation";
import { OfferCards } from "@/components/OfferCards";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getOffers } from "@/lib/server/offers";
import { ENABLE_RAMADAN_BANNER } from "@/lib/site-config";
import { btnPrimary } from "@/lib/styles";

export async function RamadanBanner({ locale }: { locale: string }) {
  if (!ENABLE_RAMADAN_BANNER) return null;
  const [offers, shop] = await Promise.all([getOffers(true), getBranchSettings()]);
  if (offers.length === 0) return null;
  const ar = locale === "ar";
  return (
    <section className="mx-auto max-w-6xl px-4 py-6 md:py-10">
      <div className="overflow-hidden rounded-[28px] border border-[#146b28] bg-[#1c8c38] p-5 text-white shadow-card sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffe14a]">{ar ? "عروض رمضان" : "Ramadan offers"}</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
          {ar ? "صناديق إفطار وصواني عائلية في الشارقة." : "Iftar boxes and family trays in Sharjah."}
        </h2>
        <div className="mt-6">
          <OfferCards offers={offers} locale={locale} phone={shop.whatsapp_number} />
        </div>
        <Link href="/ramadan-offers" className={`${btnPrimary} mt-5`}>
          {ar ? "تفاصيل عروض رمضان" : "See the Ramadan offers"}
        </Link>
      </div>
    </section>
  );
}

import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/BrandArt";
import { OpenInMaps } from "@/components/OpenInMaps";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { displayPhone } from "@/lib/format";

export async function Footer() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const locale = await getLocale();
  const shop = await getBranchSettings();
  const ar = locale === "ar";
  const phone = shop.whatsapp_number;
  return (
    <footer className="mt-auto bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-3 md:py-12">
        <div>
          <div className="flex items-center gap-2">
            <BrandLogo className="h-12 w-auto rounded-md bg-white" />
            <div>
              {ar ? (
                <p className="font-semibold" lang="ar">{shop.name_ar}</p>
              ) : (
                <>
                  <p className="font-semibold">{shop.name_en}</p>
                  <p className="text-sm text-white/70" lang="ar">{shop.name_ar}</p>
                </>
              )}
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/70">{t("blurb")}</p>
        </div>
        <div>
          <p className="text-sm font-semibold">{t("visit")}</p>
          <OpenInMaps />
          <p className="mt-2 text-sm text-white/70">{t("hours")}</p>
          <a className="mt-2 inline-block text-sm font-semibold text-saffron" href={`tel:+${phone}`}>
            {displayPhone(phone)}
          </a>
        </div>
        <div>
          <p className="text-sm font-semibold">{t("explore")}</p>
          <div className="mt-3 flex flex-col gap-2 text-sm text-white/80 [&_a]:transition-colors [&_a]:hover:text-saffron">
            <Link href="/#menu">{nav("menu")}</Link>
            <Link href="/ramadan-offers">{nav("iftar")}</Link>
            <Link href="/catering">{nav("catering")}</Link>
            <Link href="/zones">{nav("zones")}</Link>
            <Link href="/account">{nav("account")}</Link>
          </div>
          <p className="mt-4 text-xs text-white/50">{t("zones", { count: shop.delivery_zones.length })}</p>
        </div>
      </div>
    </footer>
  );
}

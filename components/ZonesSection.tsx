import { getLocale, getTranslations } from "next-intl/server";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getSiteSettings } from "@/lib/server/site-settings";
import { formatAed } from "@/lib/format";

export async function ZonesSection({ compact = false }: { compact?: boolean }) {
  const t = await getTranslations("zones");
  const locale = await getLocale();
  const [settings, site] = await Promise.all([getBranchSettings(), getSiteSettings()]);
  const zones = compact ? settings.delivery_zones.slice(0, 6) : settings.delivery_zones;
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 md:py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{t("eyebrow")}</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{t("title")}</h2>
      <p className="mt-3 max-w-2xl text-mute">{t("subtitle")}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {zones.map((zone, index) => (
          <article
            key={zone.id}
            className="lift rise rounded-2xl border border-line bg-white p-4"
            style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-ink">{locale === "ar" ? zone.name_ar : zone.name_en}</h3>
                {locale === "ar" ? null : <p className="text-sm text-mute" lang="ar">{zone.name_ar}</p>}
              </div>
              <p className="text-sm font-semibold text-saffron">{formatAed(zone.fee_aed, locale)}</p>
            </div>
          </article>
        ))}
      </div>
      {compact ? null : (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl bg-mist p-5">
            <h3 className="font-semibold">{t("hours")}</h3>
            <p className="mt-2 text-sm leading-6 text-mute">{t("hoursBody", { opens: site.opens, closes: site.closes })}</p>
          </article>
          <article className="rounded-2xl bg-ink p-5 text-white">
            <p className="text-sm leading-6 text-white/80">{t("outside")}</p>
          </article>
        </div>
      )}
    </section>
  );
}

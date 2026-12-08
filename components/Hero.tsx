import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { BoardSlider } from "@/components/BoardSlider";
import { Link } from "@/i18n/navigation";
import { isKitchenOpen } from "@/lib/format";
import { getCatalog } from "@/lib/server/catalog";
import { getPeopleDeals } from "@/lib/server/store-file";
import { getSiteSettings } from "@/lib/server/site-settings";
import { pick } from "@/lib/site-settings-schema";
import { btnPrimary, btnWhatsapp } from "@/lib/styles";

export async function Hero({ locale }: { locale: string }) {
  const t = await getTranslations("hero");
  const [menu, deals, site] = await Promise.all([getCatalog(), getPeopleDeals(), getSiteSettings()]);
  const copy = site.pages.home;
  const hours = { opens: site.opens, closes: site.closes };

  return (
    <section className="relative overflow-hidden">
      <div className="drift pointer-events-none absolute -top-24 end-0 h-72 w-72 rounded-full bg-saffron/20 blur-3xl" />
      <div className="drift pointer-events-none absolute bottom-0 start-0 h-56 w-56 rounded-full bg-[#1c8c38]/10 blur-3xl [animation-delay:-4s]" />
      <div className="mx-auto grid max-w-6xl items-center gap-5 px-4 py-5 md:grid-cols-2 md:gap-10 md:py-14">
        <div className="order-2 min-w-0 max-w-xl md:order-1">
          <p className="rise text-xs font-semibold uppercase tracking-[0.16em] text-saffron md:text-sm md:tracking-[0.18em]">{pick(copy.eyebrow, locale)}</p>
          <h1 className="rise mt-2 text-[1.75rem] font-semibold leading-[1.15] tracking-tight text-ink sm:text-5xl md:mt-3 lg:text-6xl [animation-delay:80ms]">
            {pick(copy.heading, locale)}
          </h1>
          <p className="rise mt-3 text-[15px] leading-6 text-mute sm:text-lg md:mt-4 md:leading-7 [animation-delay:140ms]">{pick(copy.intro, locale)}</p>
          <div className="rise mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 [animation-delay:180ms]">
            <Suspense fallback={<div className="h-9 w-64 rounded-full bg-white/70" />}>
              <OpenStatus openLabel={t("open")} closedLabel={t("closed", hours)} opens={site.opens} closes={site.closes} />
            </Suspense>
            <p className="text-sm text-mute">{t("hours", hours)}</p>
          </div>
          <div className="rise mt-6 flex flex-col gap-3 sm:flex-row [animation-delay:240ms]">
            <Link href="/#menu" className={btnPrimary}>
              {t("order")}
            </Link>
            <Link href="/catering" className={btnWhatsapp}>
              {t("whatsapp")}
            </Link>
          </div>
        </div>
        <BoardSlider locale={locale} items={menu} deals={deals} />
      </div>
    </section>
  );
}

async function OpenStatus({ openLabel, closedLabel, opens, closes }: { openLabel: string; closedLabel: string; opens: string; closes: string }) {
  await connection();
  const open = isKitchenOpen(opens, closes);
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink shadow-sm">
      <span className={`h-2 w-2 rounded-full ${open ? "pulse-dot bg-whatsapp" : "bg-mute"}`} />
      {open ? openLabel : closedLabel}
    </div>
  );
}

export async function TrustStrip() {
  const t = await getTranslations("trust");
  const points = [
    ["commission", "commissionBody"],
    ["pay", "payBody"],
  ] as const;
  return (
    <section>
      <div className="chip-row mx-auto flex max-w-6xl snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:grid md:grid-cols-2 md:overflow-visible">
        {points.map(([title, body], index) => (
          <article
            key={title}
            className="lift rise w-[82%] shrink-0 snap-start rounded-2xl border border-line bg-white p-5 md:w-auto"
            style={{ animationDelay: `${index * 90}ms` }}
          >
            <h2 className="font-semibold text-ink">{t(title)}</h2>
            <p className="mt-2 text-sm leading-6 text-mute">{t(body)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

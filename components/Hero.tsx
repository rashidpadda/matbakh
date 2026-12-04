import { Suspense } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { Link } from "@/i18n/navigation";
import { seedMenu } from "@/lib/seed-data";
import { dishAlt } from "@/lib/site-config";
import { formatAed, isKitchenOpen } from "@/lib/format";
import { btnPrimary, btnWhatsapp } from "@/lib/styles";

export async function Hero({ locale }: { locale: string }) {
  const t = await getTranslations("hero");
  const chicken = seedMenu.find((item) => item.slug === "chicken-biryani");
  const mutton = seedMenu.find((item) => item.slug === "mutton-biryani");

  return (
    <section className="relative overflow-hidden">
      <div className="drift pointer-events-none absolute -top-24 end-0 h-72 w-72 rounded-full bg-saffron/20 blur-3xl" />
      <div className="drift pointer-events-none absolute bottom-0 start-0 h-56 w-56 rounded-full bg-[#1c8c38]/10 blur-3xl [animation-delay:-4s]" />
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-2 md:gap-10 md:py-14">
        <div className="max-w-xl">
          <p className="rise text-sm font-semibold uppercase tracking-[0.18em] text-saffron">{t("eyebrow")}</p>
          <h1 className="rise mt-3 text-4xl font-semibold tracking-tight text-ink sm:text-5xl lg:text-6xl [animation-delay:80ms]">
            {t("title")}
          </h1>
          <p className="rise mt-4 text-base leading-7 text-mute sm:text-lg [animation-delay:140ms]">{t("subtitle")}</p>
          <div className="rise mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 [animation-delay:180ms]">
            <Suspense fallback={<div className="h-9 w-64 rounded-full bg-white/70" />}>
              <OpenStatus openLabel={t("open")} closedLabel={t("closed")} />
            </Suspense>
            <p className="text-sm text-mute">{t("hours")}</p>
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
        <div className="rise [animation-delay:120ms]">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-saffron">{t("showcase")}</p>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {[chicken, mutton].map((dish, index) =>
              dish ? (
                <Link
                  key={dish.id}
                  href={`/menu/${dish.slug}-sharjah`}
                  className="group overflow-hidden rounded-[24px] border border-line bg-white shadow-card"
                >
                  {dish.image_url ? (
                    <div className="overflow-hidden bg-[#f4f1ec]">
                      <Image
                        src={dish.image_url}
                        alt={dishAlt(locale, dish.name_en, dish.name_ar)}
                        width={640}
                        height={640}
                        priority={index === 0}
                        sizes="(min-width: 768px) 280px, 46vw"
                        className="aspect-square w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      />
                    </div>
                  ) : null}
                  <div className="bg-[#ffe14a] px-3 py-3 text-center">
                    <p className="text-lg font-bold leading-tight sm:text-xl" dir="rtl" style={{ fontFamily: "var(--font-arabic)" }}>
                      {dish.name_ar}
                    </p>
                    <p className="mt-0.5 text-xs font-extrabold uppercase tracking-wide">{dish.name_en}</p>
                    <p className="mt-1 text-sm font-bold text-[#e31c23]" dir="ltr">
                      {formatAed(dish.portions[0]?.price_aed ?? dish.base_price_aed, locale)}
                      {dish.portions.length > 1
                        ? ` – ${formatAed(dish.portions[dish.portions.length - 1]?.price_aed ?? dish.base_price_aed, locale)}`
                        : ""}
                    </p>
                  </div>
                </Link>
              ) : null,
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

async function OpenStatus({ openLabel, closedLabel }: { openLabel: string; closedLabel: string }) {
  await connection();
  const open = isKitchenOpen();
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
    ["zones", "zonesBody"],
  ] as const;
  return (
    <section>
      <div className="mx-auto grid max-w-6xl gap-3 px-4 pb-2 md:grid-cols-3">
        {points.map(([title, body], index) => (
          <article
            key={title}
            className="lift rise rounded-2xl border border-line bg-white p-5"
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

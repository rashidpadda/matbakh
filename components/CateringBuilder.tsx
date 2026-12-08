"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { shimmer } from "@/lib/shimmer";
import { useLocale, useTranslations } from "next-intl";
import { useCatalog, useDeals, useShopSettings } from "@/components/CatalogProvider";
import { cateringDishes, estimateCatering, isCateringDish, isCateringSize, isPersonDeal, personOffer, sizesForDish } from "@/lib/catering";
import { formatAed, formatKg } from "@/lib/format";
import { cateringQuotes } from "@/lib/persons";
import { cateringInquiryLink } from "@/lib/whatsapp";
import { btnWhatsapp, fieldClass } from "@/lib/styles";
import type { CateringDish, CateringSize, Locale } from "@/lib/types";

export function CateringBuilder({
  anchor = "iftar",
  heading = false,
  copy,
}: {
  anchor?: string;
  heading?: boolean;
  /** Eyebrow, heading, and intro from the admin "Site & SEO" tab, already in the page language. */
  copy: { eyebrow: string; heading: string; intro: string };
}) {
  const shop = useShopSettings();
  const t = useTranslations("catering");
  const locale = useLocale() as Locale;
  const catalog = useCatalog();
  const deals = useDeals();
  const [chosen, setDish] = useState<CateringDish>("chicken-biryani");
  const [size, setSize] = useState<CateringSize>("g900");
  const [spice, setSpice] = useState<"mild" | "medium" | "spicy">("medium");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("19:00");
  const [notes, setNotes] = useState("");
  const spices = useTranslations("spices");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextDish = params.get("dish");
    const nextSize = params.get("size");
    if (isCateringDish(nextDish)) setDish(nextDish);
    if (isCateringSize(nextSize)) setSize(nextSize);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setDate(tomorrow.toISOString().slice(0, 10));
  }, []);

  /** Only dishes still on the admin's menu and in stock, named as the admin named them. */
  const options = useMemo(
    () =>
      cateringDishes
        .map((slug) => ({ slug, item: catalog.find((entry) => entry.slug === slug && !entry.tags.includes("iftar")) }))
        .filter((option): option is { slug: CateringDish; item: NonNullable<typeof option.item> } => Boolean(option.item?.is_available)),
    [catalog],
  );
  const dish = options.some((option) => option.slug === chosen) ? chosen : (options[0]?.slug ?? chosen);
  const dishName = (slug: CateringDish) => {
    const item = options.find((option) => option.slug === slug)?.item;
    return item ? (locale === "ar" ? item.name_ar : item.name_en) : t(`dishes.${slug}`);
  };
  const dishImage = (slug: CateringDish) => options.find((option) => option.slug === slug)?.item.image_url || `/dishes/${slug}.jpg`;
  const quotes = useMemo(() => cateringQuotes(catalog.find((item) => item.slug === dish), dish), [catalog, dish]);
  const estimate = useMemo(() => estimateCatering(dish, size, deals, quotes), [deals, dish, quotes, size]);
  const sizes = sizesForDish(dish);
  const partyTray = dish === "harees" || dish === "zarda";
  const dishLabel = dishName(dish);
  const sizeLabel = t(`sizes.${size}`);
  const spiceLabel = spices(spice);
  const link = cateringInquiryLink(locale, {
    dish: dishLabel,
    size: sizeLabel,
    spice: spiceLabel,
    when: `${date} ${time}`,
    tray: estimate.riceKg > 0 ? formatKg(estimate.riceKg, locale) : sizeLabel,
    estimate: formatAed(estimate.fromAed, locale),
    includes: isPersonDeal(size) && !partyTray ? t("dealIncludes") : undefined,
    notes,
  }, shop.whatsapp_number, locale === "ar" ? shop.name_ar : shop.name_en);

  return (
    <section id={anchor} className="bg-mist">
      <div className="reveal mx-auto grid max-w-6xl gap-8 px-4 py-8 md:py-14 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{copy.eyebrow}</p>
          {heading ? (
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{copy.heading}</h1>
          ) : (
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{copy.heading}</h2>
          )}
          <p className="mt-3 max-w-2xl text-mute">{copy.intro}</p>

          <div id="deals" className="mt-8">
            <h3 className="text-lg font-semibold text-ink">{partyTray ? t("peopleTitle") : t("dealsTitle")}</h3>
            <p className="mt-1 max-w-2xl text-sm text-mute">{partyTray ? t("peopleBody") : t("dealsBody")}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {deals.map((deal) => {
                const offer = personOffer(dish, deal.id, deals, quotes);
                return (
                  <button
                    key={deal.id}
                    type="button"
                    onClick={() => setSize(deal.id)}
                    aria-pressed={size === deal.id}
                    className={`overflow-hidden rounded-2xl border text-start transition duration-200 ${
                      size === deal.id ? "border-saffron bg-saffron text-white" : "border-line bg-white text-ink hover:border-saffron/40"
                    }`}
                  >
                    <Image placeholder={shimmer} src={partyTray ? dishImage(dish) : deal.image} alt="" width={480} height={320} className="h-24 w-full object-cover" />
                    <span className="block px-3 pt-2 text-sm font-semibold">{t(`sizes.${deal.id}`)}</span>
                    <span className={`mt-1 block px-3 text-xs ${size === deal.id ? "text-white/80" : "text-mute"}`}>{formatKg(offer?.riceKg ?? deal.kg, locale)}</span>
                    {partyTray ? null : (
                      <span className={`mt-1 block px-3 text-xs leading-4 text-balance ${size === deal.id ? "text-white/80" : "text-mute"}`}>{t("dealIncludes")}</span>
                    )}
                    <span className="mt-2 block px-3 pb-3 text-base font-semibold">{formatAed(offer?.fromAed ?? deal.aed, locale)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <ol className="mt-8 space-y-6">
            <li>
              <Step n="1" title={t("stepDish")} />
              <div className="mt-3 flex flex-wrap gap-2">
                {options.map(({ slug: option }) => (
                  <Choice
                    key={option}
                    active={dish === option}
                    onClick={() => {
                      setDish(option);
                      if (!sizesForDish(option).includes(size)) setSize("g900");
                    }}
                  >
                    {dishName(option)}
                  </Choice>
                ))}
              </div>
            </li>
            <li>
              <Step n="2" title={t("stepSize")} />
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {sizes.filter((option) => !isPersonDeal(option)).map((option) => (
                  <Choice key={option} active={size === option} onClick={() => setSize(option)}>
                    {t(`sizes.${option}`)}
                  </Choice>
                ))}
              </div>
            </li>
            <li>
              <Step n="3" title={t("stepDetails")} />
              <div className="mt-3 flex flex-wrap gap-2">
                {(["mild", "medium", "spicy"] as const).map((level) => (
                  <Choice key={level} active={spice === level} onClick={() => setSpice(level)}>
                    {spices(level)}
                  </Choice>
                ))}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-ink">
                  {t("date")}
                  <input className={`${fieldClass} mt-2`} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
                </label>
                <label className="text-sm font-medium text-ink">
                  {t("time")}
                  <input className={`${fieldClass} mt-2`} type="time" value={time} onChange={(event) => setTime(event.target.value)} />
                </label>
              </div>
              <label className="mt-3 block text-sm font-medium text-ink">
                {t("notes")}
                <textarea
                  className={`${fieldClass} mt-2 min-h-24`}
                  value={notes}
                  maxLength={400}
                  placeholder={t("notesPlaceholder")}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </label>
            </li>
          </ol>
        </div>
        <aside className="h-fit rounded-2xl border border-line bg-white p-5 shadow-card lg:sticky lg:top-24">
          <div key={`${dish}-${size}`} className="rise">
          <p className="text-sm text-mute">{dishLabel}</p>
          <h3 className="mt-1 text-2xl font-semibold text-ink">{sizeLabel}</h3>
          <dl className="mt-5 space-y-3 text-sm">
            {estimate.riceKg > 0 ? <Row label={t("rice")} value={formatKg(estimate.riceKg, locale)} /> : <Row label={t("includes")} value={t("iftarIncludes")} />}
            {isPersonDeal(size) && !partyTray ? <Row label={t("includes")} value={t("dealIncludes")} /> : null}
            <Row label={t("from")} value={formatAed(estimate.fromAed, locale)} />
          </dl>
          <a href={link} target="_blank" rel="noreferrer" className={`${btnWhatsapp} mt-6 w-full`}>
            {t("send")}
          </a>
          <p className="mt-3 text-xs leading-5 text-mute">{isPersonDeal(size) && !partyTray ? t("dealFine") : t("fine")}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}

function Step({ n, title }: { n: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">{n}</span>
      <h3 className="font-semibold text-ink">{title}</h3>
    </div>
  );
}

function Choice({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-3 py-2 text-start text-sm font-semibold transition duration-200 ${
        active ? "bg-saffron text-white shadow-sm" : "border border-line bg-white text-ink hover:border-saffron/40 hover:bg-saffron-tint"
      }`}
    >
      {children}
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line pb-3">
      <dt className="text-mute">{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}

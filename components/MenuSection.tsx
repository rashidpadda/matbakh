"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { shimmer } from "@/lib/shimmer";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCatalog, useCategories, useDeals, useDishSeo } from "@/components/CatalogProvider";
import { useCartStore } from "@/lib/store";
import { boardPortions, isPersonPortion } from "@/lib/persons";
import { addons } from "@/lib/seed-data";
import { formatAed, formatKg } from "@/lib/format";
import { btnPrimary } from "@/lib/styles";
import type { Locale, MenuItem, SpiceLevel } from "@/lib/types";

/** "deals", "all", or a category id. Category chips come from the admin's category list. */
type Filter = string;

export function MenuSection() {
  const t = useTranslations("menu");
  const catering = useTranslations("catering");
  const spices = useTranslations("spices");
  const locale = useLocale() as Locale;
  const items = useCatalog();
  const deals = useDeals();
  const categories = useCategories().filter((category) => items.some((item) => item.category_id === category.id));
  const [filter, setFilter] = useState<Filter>("all");
  const visible = items.filter((item) => matches(item, filter));

  useEffect(() => {
    const sync = () => {
      if (window.location.hash === "#best-deals") setFilter("deals");
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  function choose(key: Filter) {
    setFilter(key);
    const next = key === "deals" ? "#best-deals" : "#menu";
    if (window.location.hash !== next) history.replaceState(null, "", `${window.location.pathname}${window.location.search}${next}`);
  }

  return (
    <section id="menu" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-8 md:py-14">
      <div id="best-deals" className="scroll-mt-28" />
      <p className="rise text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{t("eyebrow")}</p>
      <div className="mt-2">
        <h2 className="rise text-3xl font-semibold tracking-tight text-ink [animation-delay:60ms] sm:text-4xl">
          {filter === "deals" ? t("filters.deals") : t("title")}
        </h2>
        <p className="rise mt-3 max-w-2xl text-mute [animation-delay:100ms]">{filter === "deals" ? t("dealsHint") : t("subtitle")}</p>
      </div>
      <div className="chip-row sticky top-28 z-30 -mx-4 mt-6 flex gap-2 overflow-x-auto bg-white/95 px-4 py-2 backdrop-blur md:top-16">
        {[
          { key: "deals", label: t("filters.deals") },
          { key: "all", label: t("filters.all") },
          ...categories.map((category) => ({ key: category.id, label: locale === "ar" ? category.name_ar : category.name_en })),
        ].map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => choose(key)}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition duration-200 ${
              filter === key ? "bg-saffron text-white shadow-sm" : "border border-line bg-white text-ink hover:border-saffron/40 hover:bg-saffron-tint"
            }`}
            aria-pressed={filter === key}
          >
            {label}
          </button>
        ))}
      </div>
      {filter === "deals" ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {deals.map((deal) => (
            <article key={deal.id} className="flex flex-col overflow-hidden rounded-[28px] border border-line bg-white shadow-card">
              <Image placeholder={shimmer}
                src={deal.image}
                alt={catering("dealIncludes")}
                width={640}
                height={640}
                sizes="(min-width: 1280px) 280px, (min-width: 640px) 50vw, 100vw"
                className="aspect-square w-full object-cover"
              />
              <div className="bg-[#ffe14a] px-4 py-3 text-center">
                <h3 className="text-xl font-bold leading-tight text-ink">{catering(`sizes.${deal.id}`)}</h3>
                <p className="mt-0.5 text-sm font-semibold text-ink/70" dir="ltr">{formatKg(deal.kg, locale)}</p>
                <p className="mt-1 text-xs font-semibold leading-snug text-ink/80">{catering("dealIncludes")}</p>
                <p className="mt-1 text-sm font-extrabold text-[#e31c23]" dir="ltr">{formatAed(deal.aed, locale)}</p>
              </div>
              <div className="p-4">
                <Link href={`/catering?size=${deal.id}#deals`} className={`${btnPrimary} w-full`}>
                  {t("orderDeal")}
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-8 text-mute">{t("empty")}</p>
      ) : (
        <div key={filter} className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item, index) => (
            <DishCard key={item.id} item={item} index={index} locale={locale} label={t} spiceLabel={spices} />
          ))}
        </div>
      )}
    </section>
  );
}

function matches(item: MenuItem, filter: Filter) {
  if (filter === "deals") return false;
  if (filter === "all") return true;
  return item.category_id === filter;
}

function DishCard({
  item,
  index,
  locale,
  label,
  spiceLabel,
}: {
  item: MenuItem;
  index: number;
  locale: Locale;
  label: ReturnType<typeof useTranslations<"menu">>;
  spiceLabel: ReturnType<typeof useTranslations<"spices">>;
}) {
  const addLine = useCartStore((state) => state.addLine);
  const [portionId, setPortionId] = useState(item.portions[0]?.id ?? null);
  const [spice, setSpice] = useState<SpiceLevel>("medium");
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [added, setAdded] = useState(false);
  const dishSeo = useDishSeo();
  const description = locale === "ar" ? item.description_ar : item.description_en;
  const serves = locale === "ar" ? item.serves_pax_ar : item.serves_pax;
  const soldOut = !item.is_available;

  function toggleAddon(id: string) {
    setAddonIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  const sizes = boardPortions(item);
  const people = item.portions.filter((portion) => isPersonPortion(portion.id));
  const selected = item.portions.find((portion) => portion.id === portionId) ?? sizes[0] ?? null;
  const boardPrices = isPersonPortion(selected?.id) && selected
    ? [selected.price_aed]
    : [...new Set(sizes.map((portion) => portion.price_aed))];

  return (
    <article
      className={`dish-card rise flex flex-col overflow-hidden rounded-[28px] border border-line bg-white shadow-card ${soldOut ? "opacity-80" : ""}`}
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
    >
      <div className="relative overflow-hidden bg-[#f4f1ec]">
        {item.image_url ? (
          <Image placeholder={shimmer}
            src={item.image_url}
            alt={dishSeo.alt(locale, item)}
            width={800}
            height={640}
            sizes="(min-width: 1280px) 360px, (min-width: 640px) 50vw, 100vw"
            className="dish-photo-img aspect-[5/4] w-full object-cover"
          />
        ) : null}
        {item.tags.includes("bestseller") ? (
          <span className="absolute start-3 top-3 rounded-full bg-[#ffe14a] px-2.5 py-1 text-xs font-bold text-ink shadow-sm">
            {label("bestseller")}
          </span>
        ) : null}
        {soldOut ? (
          <span className="absolute end-3 top-3 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">
            {label("soldOut")}
          </span>
        ) : (
          <span className="absolute bottom-3 end-3 rounded-full bg-[#e31c23] px-3 py-1.5 text-xs font-extrabold tracking-wide text-white shadow-md">
            {boardPrices.join(" · ")}
          </span>
        )}
      </div>
      <Link href={dishSeo.href(item)} className="block bg-[#ffe14a] px-4 py-3 text-center">
        <h3 className="text-2xl font-bold leading-tight text-ink" dir="rtl" style={{ fontFamily: "var(--font-arabic)" }}>
          {item.name_ar}
        </h3>
        {locale === "ar" ? null : (
          <p className="mt-0.5 text-sm font-extrabold uppercase tracking-wide text-ink">{item.name_en}</p>
        )}
        <p className="mt-1 text-xs font-semibold text-ink/70">{serves}</p>
      </Link>
      <div className="flex flex-1 flex-col gap-3 bg-white p-4">
        <p className="sr-only">{description}</p>
        {people.length > 0 ? (
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-mute">{label("people")}</legend>
            <div className="flex flex-wrap gap-2">
              {people.map((portion) => (
                <button
                  key={portion.id}
                  type="button"
                  onClick={() => setPortionId(portion.id)}
                  className={`inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-semibold transition duration-200 ${
                    portionId === portion.id ? "bg-ink text-white" : "border border-line text-ink hover:border-ink/30"
                  }`}
                  aria-pressed={portionId === portion.id}
                >
                  {(locale === "ar" ? portion.label_ar : portion.label_en).split(" · ")[0]}
                </button>
              ))}
            </div>
            {isPersonPortion(selected?.id) ? (
              <p className="mt-2 text-xs font-semibold text-mute">{locale === "ar" ? selected?.label_ar : selected?.label_en}</p>
            ) : null}
          </fieldset>
        ) : null}
        {sizes.length > 1 ? (
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-mute">{label("portion")}</legend>
            <div className="flex flex-wrap gap-2">
              {sizes.map((portion) => (
                <button
                  key={portion.id}
                  type="button"
                  onClick={() => setPortionId(portion.id)}
                  className={`inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-semibold transition duration-200 ${
                    portionId === portion.id ? "bg-ink text-white" : "border border-line text-ink hover:border-ink/30"
                  }`}
                  aria-pressed={portionId === portion.id}
                >
                  {locale === "ar" ? portion.label_ar : portion.label_en}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}
        {item.allows_spice && !item.is_deg_or_catering ? (
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-mute">{label("spice")}</legend>
            <div className="flex flex-wrap gap-2">
              {(["mild", "medium", "spicy"] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setSpice(level)}
                  className={`inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-semibold transition duration-200 ${
                    spice === level ? "bg-saffron text-white" : "border border-saffron-line bg-saffron-tint text-ink hover:border-saffron"
                  }`}
                  aria-pressed={spice === level}
                >
                  {spiceLabel(level)}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}
        {item.allows_addons ? (
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-mute">{label("addons")}</legend>
            <div className="flex flex-wrap gap-2">
              {addons.map((addon) => {
                const on = addonIds.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    onClick={() => toggleAddon(addon.id)}
                    className={`inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-semibold ${on ? "bg-ink text-white" : "border border-line text-ink"}`}
                    aria-pressed={on}
                  >
                    {locale === "ar" ? addon.name_ar : addon.name_en} · {formatAed(addon.price_aed, locale)}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : null}
        <div className="mt-auto pt-2">
          {item.is_deg_or_catering ? (
            <Link
              href={
                item.catering
                  ? `/catering?dish=${item.catering.dish}&size=${item.catering.size}`
                  : "/catering"
              }
              className={`${btnPrimary} w-full`}
            >
              {label("inquire")}
            </Link>
          ) : (
            <button
              type="button"
              disabled={soldOut}
              onClick={() => {
                addLine({
                  itemId: item.id,
                  portionId,
                  spice: item.allows_spice ? spice : null,
                  addonIds,
                  quantity: 1,
                });
                setAdded(true);
                window.setTimeout(() => setAdded(false), 1200);
              }}
              aria-live="polite"
              className={`${btnPrimary} w-full ${added ? "added-flash !bg-whatsapp" : ""}`}
            >
              {added ? <CheckIcon /> : null}
              {soldOut ? label("soldOut") : added ? label("added") : label("add")}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="check-draw h-4 w-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

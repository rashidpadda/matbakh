"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCatalog } from "@/components/CatalogProvider";
import { useCartStore } from "@/lib/store";
import { addons } from "@/lib/seed-data";
import { formatAed } from "@/lib/format";
import { btnPrimary } from "@/lib/styles";
import { dishAlt, findSeoItem } from "@/lib/site-config";
import type { Locale, MenuItem, SpiceLevel } from "@/lib/types";

const filters = ["all", "biryani", "pulao", "house", "iftar"] as const;
type Filter = (typeof filters)[number];

export function MenuSection() {
  const t = useTranslations("menu");
  const spices = useTranslations("spices");
  const locale = useLocale() as Locale;
  const items = useCatalog();
  const [filter, setFilter] = useState<Filter>("all");
  const visible = items.filter((item) => matches(item, filter));

  return (
    <section id="menu" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-8 md:py-14">
      <p className="rise text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{t("eyebrow")}</p>
      <div className="mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h2 className="rise text-3xl font-semibold tracking-tight text-ink [animation-delay:60ms] sm:text-4xl">{t("title")}</h2>
          <p className="rise mt-3 max-w-2xl text-mute [animation-delay:100ms]">{t("subtitle")}</p>
        </div>
      </div>
      <div className="chip-row mt-6 flex gap-2 overflow-x-auto pb-1">
        {filters.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition duration-200 ${
              filter === key ? "bg-saffron text-white shadow-sm" : "border border-line bg-white text-ink hover:border-saffron/40 hover:bg-saffron-tint"
            }`}
            aria-pressed={filter === key}
          >
            {t(`filters.${key}`)}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="mt-8 text-mute">{t("empty")}</p>
      ) : (
        <div key={filter} className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item, index) => (
            <DishCard key={item.id} item={item} index={index} locale={locale} label={t} spiceLabel={spices} />
          ))}
        </div>
      )}
    </section>
  );
}

function matches(item: MenuItem, filter: Filter) {
  if (filter === "all") return true;
  if (filter === "iftar") return item.tags.includes("iftar");
  if (filter === "house") return item.tags.includes("house");
  if (item.tags.includes("iftar")) return false;
  if (filter === "biryani") return item.tags.includes("biryani");
  return item.tags.includes("pulao");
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
  const name = locale === "ar" ? item.name_ar : item.name_en;
  const description = locale === "ar" ? item.description_ar : item.description_en;
  const serves = locale === "ar" ? item.serves_pax_ar : item.serves_pax;
  const soldOut = !item.is_available;

  function toggleAddon(id: string) {
    setAddonIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  const boardPrices = [...new Set(item.portions.map((portion) => portion.price_aed))];

  return (
    <article
      className={`dish-card rise flex flex-col overflow-hidden rounded-[28px] border border-line bg-white shadow-card ${soldOut ? "opacity-80" : ""}`}
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
    >
      <div className="relative overflow-hidden bg-[#f4f1ec]">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt={dishAlt(locale, item.name_en, item.name_ar)}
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
      <Link href={`/menu/${findSeoItem(item.slug)?.seoSlug ?? item.slug}`} className="block bg-[#ffe14a] px-4 py-3 text-center">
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
        {item.portions.length > 1 ? (
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-mute">{label("portion")}</legend>
            <div className="flex flex-wrap gap-2">
              {item.portions.map((portion) => (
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
              className={`${btnPrimary} w-full`}
            >
              {soldOut ? label("soldOut") : added ? label("added") : label("add")}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

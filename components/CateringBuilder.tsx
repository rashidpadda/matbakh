"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { cateringDishes, estimateCatering, isCateringDish, isCateringSize, sizesForDish } from "@/lib/catering";
import { useShopSettings } from "@/components/CatalogProvider";
import { formatAed, formatKg } from "@/lib/format";
import { cateringInquiryLink } from "@/lib/whatsapp";
import { btnWhatsapp, fieldClass } from "@/lib/styles";
import type { CateringDish, CateringSize, Locale } from "@/lib/types";

export function CateringBuilder({
  anchor = "iftar",
  heading = false,
}: {
  anchor?: string;
  heading?: boolean;
}) {
  const t = useTranslations("catering");
  const locale = useLocale() as Locale;
  const shop = useShopSettings();
  const [dish, setDish] = useState<CateringDish>("chicken-biryani");
  const [size, setSize] = useState<CateringSize>("g900");
  const [spice, setSpice] = useState<"mild" | "medium" | "spicy">("medium");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("19:00");
  const [area, setArea] = useState(shop.delivery_zones[0]?.id ?? "al-majaz");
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

  const estimate = useMemo(() => estimateCatering(dish, size), [dish, size]);
  const sizes = sizesForDish(dish);
  const zone = shop.delivery_zones.find((entry) => entry.id === area) ?? shop.delivery_zones[0] ?? { id: area, name_en: area, name_ar: area, fee_aed: 0 };
  const dishLabel = t(`dishes.${dish}`);
  const sizeLabel = t(`sizes.${size}`);
  const areaLabel = locale === "ar" ? zone.name_ar : zone.name_en;
  const spiceLabel = spices(spice);
  const link = cateringInquiryLink(locale, {
    dish: dishLabel,
    size: sizeLabel,
    spice: spiceLabel,
    when: `${date} ${time}`,
    area: areaLabel,
    tray: estimate.riceKg > 0 ? formatKg(estimate.riceKg, locale) : sizeLabel,
    estimate: formatAed(estimate.fromAed, locale),
    notes,
  });

  return (
    <section id={anchor} className="bg-mist">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:py-14 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{t("eyebrow")}</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {heading ? t("pageTitle") : t("title")}
          </h2>
          <p className="mt-3 max-w-2xl text-mute">{heading ? t("pageSubtitle") : t("subtitle")}</p>

          <ol className="mt-8 space-y-6">
            <li>
              <Step n="1" title={t("stepDish")} />
              <div className="mt-3 flex flex-wrap gap-2">
                {cateringDishes.map((option) => (
                  <Choice
                    key={option}
                    active={dish === option}
                    onClick={() => {
                      setDish(option);
                      if (!sizesForDish(option).includes(size)) setSize("g900");
                    }}
                  >
                    {t(`dishes.${option}`)}
                  </Choice>
                ))}
              </div>
            </li>
            <li>
              <Step n="2" title={t("stepSize")} />
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {sizes.map((option) => (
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
                {t("area")}
                <select className={`${fieldClass} mt-2`} value={area} onChange={(event) => setArea(event.target.value)}>
                  {shop.delivery_zones.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {locale === "ar" ? entry.name_ar : entry.name_en}
                    </option>
                  ))}
                </select>
              </label>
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
            <Row label={t("from")} value={formatAed(estimate.fromAed, locale)} />
          </dl>
          <a href={link} target="_blank" rel="noreferrer" className={`${btnWhatsapp} mt-6 w-full`}>
            {t("send")}
          </a>
          <p className="mt-3 text-xs leading-5 text-mute">{t("fine")}</p>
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

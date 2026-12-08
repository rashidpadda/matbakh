"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { shimmer } from "@/lib/shimmer";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useDishSeo } from "@/components/CatalogProvider";
import type { PersonDeal } from "@/lib/catering";
import { formatAed } from "@/lib/format";
import { boardPortions } from "@/lib/persons";
import type { MenuItem } from "@/lib/types";

const boardGroups = [
  ["chicken-biryani", "mutton-biryani"],
  ["chicken-pulao", "mutton-pulao"],
  ["harees", "zarda"],
] as const;

const dealGroups = [
  ["p2", "p4"],
  ["p6", "p10"],
] as const;

type Slide =
  | { id: string; kind: "board"; items: MenuItem[] }
  | { id: string; kind: "deals"; items: PersonDeal[] };

function slides(menu: MenuItem[], deals: PersonDeal[]): Slide[] {
  const bySlug = new Map(menu.map((item) => [item.slug, item]));
  const boards: Slide[] = boardGroups.flatMap((group) => {
    const items = group.map((slug) => bySlug.get(slug)).filter((item): item is MenuItem => Boolean(item));
    return items.length ? [{ id: group.join("-"), kind: "board" as const, items }] : [];
  });
  const dealSlides: Slide[] = dealGroups.flatMap((group) => {
    const items = group.map((id) => deals.find((deal) => deal.id === id)).filter((deal): deal is PersonDeal => Boolean(deal));
    return items.length ? [{ id: group.join("-"), kind: "deals" as const, items }] : [];
  });
  return [...boards, ...dealSlides];
}

export function BoardSlider({ locale, items, deals }: { locale: string; items: MenuItem[]; deals: PersonDeal[] }) {
  const dishSeo = useDishSeo();
  const t = useTranslations("hero");
  const copy = useTranslations("catering");
  const frames = slides(items, deals);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const active = frames[index] ?? frames[0];

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (paused || reduced || frames.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % frames.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, reduced, frames.length, index]);

  const count = Math.max(frames.length, 1);

  return (
    <div
      className="rise order-1 min-w-0 md:order-2 [animation-delay:120ms]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-saffron">
        {active?.kind === "deals" ? copy("dealsTitle") : t("showcase")}
      </p>
      <div className="w-full min-w-0 overflow-hidden" dir="ltr" aria-roledescription="carousel">
        <div
          className="flex items-start transition-transform duration-700 ease-out motion-reduce:transition-none"
          style={{
            width: `${count * 100}%`,
            transform: `translateX(-${(index * 100) / count}%)`,
          }}
        >
          {frames.map((frame, frameIndex) => (
            <div
              key={frame.id}
              className={`grid shrink-0 items-start gap-3 sm:gap-4 ${frame.items.length < 2 ? "grid-cols-1 justify-items-center" : "grid-cols-2"}`}
              style={{ width: `${100 / count}%` }}
              aria-hidden={frameIndex !== index}
            >
              {frame.kind === "board"
                ? frame.items.map((dish, itemIndex) => (
                    <Link
                      key={dish.id}
                      href={dishSeo.href(dish)}
                      tabIndex={frameIndex === index ? 0 : -1}
                      className={`group overflow-hidden rounded-[24px] border border-line bg-white shadow-card ${frame.items.length < 2 ? "w-full max-w-[calc(50%-0.5rem)]" : "w-full"}`}
                    >
                      <div className="overflow-hidden bg-[#f4f1ec]">
                        <Image placeholder={shimmer}
                          src={dish.image_url || `/dishes/${dish.slug}.jpg`}
                          alt={dishSeo.alt(locale, dish)}
                          width={640}
                          height={640}
                          priority={frameIndex === 0 && itemIndex === 0}
                          sizes="(min-width: 768px) 280px, 46vw"
                          className="aspect-square w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                        />
                      </div>
                      <div className="bg-[#ffe14a] px-3 py-3 text-center">
                        <p className="text-lg font-bold leading-tight sm:text-xl" dir="rtl" style={{ fontFamily: "var(--font-arabic)" }}>
                          {dish.name_ar}
                        </p>
                        {locale === "ar" ? null : (
                          <p className="mt-0.5 text-xs font-extrabold uppercase tracking-wide">{dish.name_en}</p>
                        )}
                        <p className="mt-1 text-sm font-bold text-[#e31c23]" dir="ltr">
                          {formatAed(boardPortions(dish)[0]?.price_aed ?? dish.base_price_aed, locale)}
                          {boardPortions(dish).length > 1
                            ? ` – ${formatAed(boardPortions(dish).at(-1)?.price_aed ?? dish.base_price_aed, locale)}`
                            : ""}
                        </p>
                      </div>
                    </Link>
                  ))
                : frame.items.map((deal) => (
                    <Link
                      key={deal.id}
                      href={`/catering?size=${deal.id}#deals`}
                      tabIndex={frameIndex === index ? 0 : -1}
                      className={`group overflow-hidden rounded-[24px] border border-line bg-white shadow-card ${frame.items.length < 2 ? "w-full max-w-[calc(50%-0.5rem)]" : "w-full"}`}
                    >
                      <div className="overflow-hidden bg-[#f4f1ec]">
                        <Image placeholder={shimmer}
                          src={deal.image}
                          alt={copy("dealIncludes")}
                          width={640}
                          height={640}
                          sizes="(min-width: 768px) 280px, 46vw"
                          className="aspect-square w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                        />
                      </div>
                      <div className="bg-[#ffe14a] px-3 py-3 text-center">
                        <p className="text-lg font-bold leading-tight sm:text-xl">{copy(`sizes.${deal.id}`)}</p>
                        <p className="mt-0.5 text-[11px] font-semibold leading-snug text-balance">{copy("dealIncludes")}</p>
                        <p className="mt-1 text-sm font-bold text-[#e31c23]" dir="ltr">{formatAed(deal.aed, locale)}</p>
                      </div>
                    </Link>
                  ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex justify-center gap-2">
        {frames.map((frame, dot) => (
          <button
            key={frame.id}
            type="button"
            aria-label={t("slide", { n: dot + 1 })}
            aria-current={dot === index ? "true" : undefined}
            onClick={() => setIndex(dot)}
            className={`h-2 rounded-full transition-all duration-300 ${dot === index ? "w-6 bg-saffron" : "w-2 bg-ink/20"}`}
          />
        ))}
      </div>
    </div>
  );
}

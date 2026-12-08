"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { shimmer } from "@/lib/shimmer";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useDishSeo } from "@/components/CatalogProvider";
import type { PersonDeal } from "@/lib/catering";
import { formatAed } from "@/lib/format";
import { boardPortions } from "@/lib/persons";
import type { MenuItem } from "@/lib/types";

const INTERVAL = 5000;
const MAX_DISH_SLIDES = 6;

type Slide = { id: string; kind: "board"; dish: MenuItem } | { id: string; kind: "deals"; deal: PersonDeal };

/** One item per slide, in the admin menu order: available dishes first, then the people deals. */
function slides(menu: MenuItem[], deals: PersonDeal[]): Slide[] {
  const boards: Slide[] = menu
    .filter((item) => item.is_available && !item.is_deg_or_catering)
    .slice(0, MAX_DISH_SLIDES)
    .map((dish) => ({ id: dish.slug, kind: "board" as const, dish }));
  const dealSlides: Slide[] = deals.map((deal) => ({ id: `deal-${deal.id}`, kind: "deals" as const, deal }));
  return [...boards, ...dealSlides];
}

function priceLabel(dish: MenuItem, locale: string) {
  const portions = boardPortions(dish);
  const low = formatAed(portions[0]?.price_aed ?? dish.base_price_aed, locale);
  if (portions.length < 2) return <bdi>{low}</bdi>;
  return (
    <>
      <bdi>{low}</bdi> – <bdi>{formatAed(portions.at(-1)?.price_aed ?? dish.base_price_aed, locale)}</bdi>
    </>
  );
}

function Arrow({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 ${flip ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12.5 4.5 7 10l5.5 5.5" />
    </svg>
  );
}

export function BoardSlider({ locale, items, deals }: { locale: string; items: MenuItem[]; deals: PersonDeal[] }) {
  const dishSeo = useDishSeo();
  const t = useTranslations("hero");
  const copy = useTranslations("catering");
  const frames = slides(items, deals);
  const count = Math.max(frames.length, 1);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const moved = useRef(false);
  const width = useRef(1);
  const safeIndex = index < frames.length ? index : 0;
  const active = frames[safeIndex];
  const paused = hovered || hidden || reduced || drag !== null || frames.length < 2;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReduced(media.matches);
    const syncVisible = () => setHidden(document.hidden);
    syncMotion();
    media.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisible);
    return () => {
      media.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisible);
    };
  }, []);

  const go = (next: number) => setIndex(((next % count) + count) % count);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    moved.current = false;
    width.current = event.currentTarget.clientWidth || 1;
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const origin = start.current;
    if (!origin || origin.id !== event.pointerId) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (!moved.current) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        start.current = null;
        return;
      }
      if (Math.abs(dx) < 8) return;
      moved.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const edge = (safeIndex === 0 && dx > 0) || (safeIndex === count - 1 && dx < 0);
    setDrag(edge ? dx / 3 : dx);
  }

  function onPointerUp() {
    if (drag !== null && Math.abs(drag) > Math.min(80, width.current * 0.18)) go(safeIndex + (drag < 0 ? 1 : -1));
    start.current = null;
    setDrag(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") go(safeIndex + 1);
    else if (event.key === "ArrowLeft") go(safeIndex - 1);
    else return;
    event.preventDefault();
  }

  const offset = `calc(${(-safeIndex * 100) / count}% + ${drag ?? 0}px)`;
  const card = "group relative flex h-full flex-col overflow-hidden rounded-[26px] border border-black/5 bg-white shadow-card transition-shadow duration-300 hover:shadow-[0_22px_48px_-22px_rgba(15,23,42,0.45)]";
  const photo = "aspect-[4/3] w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]";

  return (
    <div
      className="rise order-1 min-w-0 md:order-2 [animation-delay:120ms]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHovered(false);
      }}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <p key={active?.kind} className="slide-label text-xs font-bold uppercase tracking-[0.16em] text-saffron">
          {active?.kind === "deals" ? copy("dealsTitle") : t("showcase")}
        </p>
        {frames.length > 1 ? (
          <div className="flex items-center gap-2" dir="ltr">
            <span className="me-1 font-mono text-xs tabular-nums text-mute" aria-hidden="true">
              <span className="font-semibold text-ink">{String(safeIndex + 1).padStart(2, "0")}</span> / {String(count).padStart(2, "0")}
            </span>
            <button type="button" onClick={() => go(safeIndex - 1)} aria-label={t("prev")} className="slider-arrow">
              <Arrow />
            </button>
            <button type="button" onClick={() => go(safeIndex + 1)} aria-label={t("next")} className="slider-arrow">
              <Arrow flip />
            </button>
          </div>
        ) : null}
      </div>

      <div
        className="relative min-w-0 touch-pan-y select-none overflow-hidden rounded-[30px] -mx-2 -mt-3 -mb-8 px-2 pt-3 pb-8 outline-none focus-visible:ring-2 focus-visible:ring-saffron"
        dir="ltr"
        role="region"
        aria-roledescription="carousel"
        aria-label={t("showcase")}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(event) => {
          if (moved.current) {
            event.preventDefault();
            event.stopPropagation();
            moved.current = false;
          }
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        <div
          className={`flex items-stretch ${drag === null ? "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none" : ""}`}
          style={{ width: `${count * 100}%`, transform: `translateX(${offset})` }}
        >
          {frames.map((frame, frameIndex) => {
            const current = frameIndex === safeIndex;
            const isDish = frame.kind === "board";
            return (
              <div
                key={frame.id}
                role="group"
                aria-roledescription="slide"
                aria-label={t("slide", { n: frameIndex + 1 })}
                aria-hidden={!current}
                inert={!current}
                className={`shrink-0 px-1 transition duration-700 ease-out ${current ? "scale-100 opacity-100" : "scale-[0.94] opacity-40"}`}
                style={{ width: `${100 / count}%` }}
              >
                <Link href={isDish ? dishSeo.href(frame.dish) : `/catering?size=${frame.deal.id}#deals`} draggable={false} className={card}>
                  <div className="relative overflow-hidden bg-[#f4f1ec]">
                    <Image
                      placeholder={shimmer}
                      src={isDish ? frame.dish.image_url || `/dishes/${frame.dish.slug}.jpg` : frame.deal.image}
                      alt={isDish ? dishSeo.alt(locale, frame.dish) : copy("dealIncludes")}
                      width={960}
                      height={700}
                      draggable={false}
                      priority={frameIndex === 0}
                      sizes="(min-width: 1152px) 560px, (min-width: 768px) 48vw, 94vw"
                      className={photo}
                    />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/30 to-transparent" />
                    {isDish ? null : (
                      <span className="absolute start-4 top-4 rounded-full bg-[#e31c23] px-3 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-sm">{copy("dealsTitle")}</span>
                    )}
                    <span className="absolute end-4 top-4 rounded-full bg-white/95 px-3.5 py-1.5 text-sm font-extrabold text-[#e31c23] shadow-md backdrop-blur sm:text-base" dir={locale === "ar" ? "rtl" : "ltr"}>
                      {isDish ? priceLabel(frame.dish, locale) : <bdi>{formatAed(frame.deal.aed, locale)}</bdi>}
                    </span>
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-3 bg-[#ffe14a] px-5 py-4" dir={locale === "ar" ? "rtl" : "ltr"}>
                    <div className="min-w-0 text-start">
                      {isDish ? (
                        <>
                          <p className="truncate text-xl font-bold leading-tight sm:text-2xl" style={{ fontFamily: "var(--font-arabic)" }}>
                            <bdi dir="rtl" lang="ar">{frame.dish.name_ar}</bdi>
                          </p>
                          {locale === "ar" ? null : <p className="mt-0.5 truncate text-xs font-extrabold uppercase tracking-wide sm:text-sm">{frame.dish.name_en}</p>}
                        </>
                      ) : (
                        <>
                          <p className="text-xl font-bold leading-tight sm:text-2xl">{copy(`sizes.${frame.deal.id}`)}</p>
                          <p className="mt-0.5 line-clamp-1 text-xs font-semibold sm:text-sm">{copy("dealIncludes")}</p>
                        </>
                      )}
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink px-4 py-2 text-xs font-bold text-white transition-colors duration-300 group-hover:bg-saffron sm:text-sm">
                      {isDish ? t("viewDish") : t("orderDeal")}
                      <span className={locale === "ar" ? "" : "rotate-180"}>
                        <Arrow />
                      </span>
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {frames.length > 1 ? (
        <div className="mt-2 flex justify-center gap-1.5" dir="ltr">
          {frames.map((frame, dot) => (
            <button
              key={frame.id}
              type="button"
              aria-label={t("slide", { n: dot + 1 })}
              aria-current={dot === safeIndex ? "true" : undefined}
              onClick={() => go(dot)}
              className="group grid h-6 place-items-center px-0.5"
            >
              <span className={`relative block h-1.5 overflow-hidden rounded-full transition-all duration-500 ${dot === safeIndex ? "w-9 bg-ink/15" : "w-1.5 bg-ink/20 group-hover:bg-ink/40"}`}>
                {dot === safeIndex ? (
                  <span
                    key={`${frame.id}-${safeIndex}`}
                    className="slide-progress absolute inset-0 rounded-full bg-saffron"
                    style={{ animationDuration: `${INTERVAL}ms`, animationPlayState: paused ? "paused" : "running" }}
                    onAnimationEnd={() => {
                      if (!paused) go(safeIndex + 1);
                    }}
                  />
                ) : null}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

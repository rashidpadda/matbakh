"use client";

import { useTranslations } from "next-intl";

/** Shown while a store page streams in: the page's shape, so nothing jumps when it arrives. */
export default function StoreLoading() {
  const t = useTranslations("pages");
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12" role="status" aria-label={t("loading")}>
      <div className="skeleton h-4 w-32" />
      <div className="skeleton mt-4 h-10 w-full max-w-xl" />
      <div className="skeleton mt-3 h-4 w-full max-w-lg" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-[28px] border border-line bg-white" style={{ animationDelay: `${index * 80}ms` }}>
            <div className="skeleton aspect-[5/4] rounded-none" />
            <div className="space-y-2 p-4">
              <div className="skeleton h-5 w-2/3" />
              <div className="skeleton h-4 w-1/3" />
              <div className="skeleton mt-4 h-11 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useTranslations } from "next-intl";

export default function DishLoading() {
  const t = useTranslations("pages");
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2" role="status" aria-label={t("loading")}>
      <div className="skeleton aspect-square w-full rounded-[28px]" />
      <div>
        <div className="skeleton h-4 w-40" />
        <div className="skeleton mt-5 h-4 w-24" />
        <div className="skeleton mt-3 h-10 w-4/5" />
        <div className="skeleton mt-3 h-6 w-1/3" />
        <div className="mt-5 space-y-2">
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-11/12" />
          <div className="skeleton h-4 w-3/4" />
        </div>
        <div className="skeleton mt-6 h-12 w-48 rounded-full" />
      </div>
    </div>
  );
}

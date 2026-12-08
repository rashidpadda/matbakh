"use client";

import { useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useShopSettings, useSiteSettings } from "@/components/CatalogProvider";
import { mapLinks } from "@/lib/maps";

export function OpenInMaps() {
  const t = useTranslations("footer");
  const locale = useLocale();
  const shop = useShopSettings();
  const site = useSiteSettings();
  const android = useSyncExternalStore(noop, () => /Android/i.test(navigator.userAgent), () => false);

  const place = { latitude: site.latitude, longitude: site.longitude, legal_en: site.legal_name.en, map_url: site.map_url };
  const links = mapLinks(place).filter((link) => link.href).filter((link) => link.id !== "mapsOther" || android);

  return (
    <div className="mt-3">
      {locale === "ar" ? (
        <p className="text-sm leading-6 text-white/70" lang="ar">{shop.address_ar}</p>
      ) : (
        <>
          <p className="text-sm leading-6 text-white/70">{shop.address_en}</p>
          <p className="text-sm leading-6 text-white/70" lang="ar">{shop.address_ar}</p>
        </>
      )}
      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-white/50">{t("openIn")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {links.map((link) => (
          <a
            key={link.id}
            href={link.href}
            {...(link.id === "mapsOther" ? {} : { target: "_blank", rel: "noreferrer" })}
            className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
          >
            {t(link.id)}
          </a>
        ))}
      </div>
    </div>
  );
}

function noop() {
  return () => {};
}

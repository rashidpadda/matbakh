"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { BrandLogo } from "@/components/BrandArt";
import { useShopSettings, useSiteSettings } from "@/components/CatalogProvider";
import { useCartStore } from "@/lib/store";
import { useCatalog } from "@/components/CatalogProvider";
import { priceLines } from "@/lib/pricing";
import { formatAed } from "@/lib/format";
import { quickWhatsappLink } from "@/lib/whatsapp";
import type { Locale } from "@/lib/types";

const links = [
  { href: "/#best-deals", key: "deals" },
  { href: "/#menu", key: "menu" },
  { href: "/ramadan-offers", key: "iftar" },
  { href: "/catering", key: "catering" },
] as const;

export function Navbar() {
  const t = useTranslations("nav");
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const hydrated = useCartStore((state) => state.hydrated);
  const openCart = useCartStore((state) => state.openCart);
  const catalog = useCatalog();
  const shop = useShopSettings();
  const site = useSiteSettings();
  const priced = hydrated ? priceLines(catalog, items).filter((line) => line != null) : [];
  const count = priced.reduce((sum, line) => sum + (line?.quantity ?? 0), 0);
  const total = priced.reduce((sum, line) => sum + (line?.total ?? 0), 0);

  function switchLocale(next: Locale) {
    const search = window.location.search;
    const hash = window.location.hash;
    router.replace(`${pathname}${search}${hash}`, { locale: next });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 md:h-16 md:gap-3 md:px-4">
        <Link href="/" className="flex min-w-0 items-center gap-2">
          <BrandLogo src={site.logo_url} alt={locale === "ar" ? site.legal_name.ar : site.legal_name.en} className="h-9 w-auto max-w-[6.5rem] object-contain md:h-11 md:max-w-[9.5rem]" />
          <span className="hidden min-w-0 leading-tight sm:block">
            {locale === "ar" ? (
              <span className="block truncate text-sm font-bold text-ink" lang="ar">
                {shop.name_ar}
              </span>
            ) : (
              <>
                <span className="block truncate text-sm font-bold text-ink">{shop.name_en}</span>
                <span className="block truncate text-xs text-mute" lang="ar">
                  {shop.name_ar}
                </span>
              </>
            )}
          </span>
        </Link>
        <nav className="ms-auto hidden items-center gap-5 md:flex">
          {links.map((link) => (
            <Link
              key={link.key}
              href={link.href}
              className={
                link.key === "deals"
                  ? "rounded-full bg-saffron-tint px-3 py-1.5 text-sm font-semibold text-ink"
                  : "nav-link text-sm font-medium text-mute transition-colors hover:text-ink"
              }
            >
              {t(link.key)}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1.5 md:ms-0 md:gap-2">
          <div className="flex rounded-full border border-line bg-white p-0.5 text-xs font-semibold">
            {(["en", "ar"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => switchLocale(code)}
                className={`min-h-9 rounded-full px-2.5 transition duration-200 ${locale === code ? "bg-ink text-white" : "text-mute hover:text-ink"}`}
                aria-pressed={locale === code}
              >
                <span className="sm:hidden">{code === "en" ? "EN" : "عربي"}</span>
                <span className="hidden sm:inline">{code === "en" ? "EN" : "العربية"}</span>
              </button>
            ))}
          </div>
          <a
            href={quickWhatsappLink(locale, shop.whatsapp_number, locale === "ar" ? shop.name_ar : shop.name_en)}
            target="_blank"
            rel="noreferrer"
            aria-label={t("whatsapp")}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-whatsapp text-white transition duration-200 active:scale-[0.98] md:hover:-translate-y-0.5 md:hover:bg-whatsapp-hover"
          >
            <WhatsAppIcon />
          </a>
          <button
            type="button"
            onClick={openCart}
            aria-label={`${t("cart")} ${count} ${formatAed(total, locale)}`}
            className="inline-flex h-11 items-center gap-1.5 rounded-full bg-saffron px-3 text-sm font-semibold text-white transition duration-200 active:scale-[0.98] md:hover:-translate-y-0.5 md:hover:bg-saffron-hover"
          >
            <span>{t("cart")}</span>
            <span key={count} className="cart-pop rounded-full bg-white/20 px-1.5 text-xs">
              {count}
            </span>
            <span className="hidden sm:inline">{formatAed(total, locale)}</span>
          </button>
        </div>
      </div>
      <nav className="chip-row flex gap-2 overflow-x-auto px-3 pb-2.5 md:hidden">
        {links.map((link) => (
          <Link
            key={link.key}
            href={link.href}
            className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-sm font-semibold ${
              link.key === "deals" ? "bg-saffron text-white" : "border border-line bg-mist text-ink"
            }`}
          >
            {t(link.key)}
          </Link>
        ))}
        <Link href="/account" className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-line px-3.5 text-sm font-semibold text-mute">
          {t("account")}
        </Link>
      </nav>
    </header>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="currentColor">
      <path d="M12.04 3C7.31 3 3.47 6.84 3.47 11.57c0 1.5.39 2.96 1.14 4.25L3 21l5.33-1.56a8.5 8.5 0 0 0 3.71.84h.01c4.73 0 8.57-3.84 8.57-8.57C20.62 6.84 16.77 3 12.04 3zm4.95 12.16c-.2.58-1.18 1.1-1.64 1.16-.42.06-.96.08-1.55-.1-.36-.1-.82-.26-1.41-.51-2.48-1.07-4.1-3.57-4.22-3.74-.12-.16-1-1.33-1-2.54s.63-1.8.86-2.05c.22-.24.49-.3.65-.3h.47c.15 0 .35-.06.55.42.2.5.7 1.73.76 1.86.06.12.1.27.02.43-.08.16-.12.27-.24.41-.12.14-.25.32-.36.43-.12.12-.24.24-.1.47.14.24.62 1.02 1.33 1.66.92.82 1.69 1.07 1.93 1.19.24.12.38.1.52-.06.14-.16.6-.7.76-.94.16-.24.32-.2.54-.12.22.08 1.4.66 1.64.78.24.12.4.18.46.28.06.1.06.58-.14 1.16z" />
    </svg>
  );
}

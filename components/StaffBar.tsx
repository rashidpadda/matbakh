"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { logout } from "@/app/actions/auth";
import { BrandLogo } from "@/components/BrandArt";
import { Icon } from "@/components/Icons";
import type { Locale } from "@/lib/types";

export function StaffBar({ area }: { area: "kitchen" | "admin" }) {
  const t = useTranslations(area);
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-ink pt-[env(safe-area-inset-top)] text-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 md:h-16 md:px-4">
        <Link href="/" className="flex min-w-0 items-center gap-2">
          <BrandLogo className="h-9 w-auto rounded-md bg-white" />
          <span className="truncate text-sm font-semibold">{t("title")}</span>
        </Link>
        <div className="ms-auto flex items-center gap-1.5">
          {area === "admin" ? (
            <Link href="/kitchen" className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold text-white/80">
              <Icon name="utensils" className="h-4 w-4" />
              {locale === "ar" ? "المطبخ" : "Kitchen"}
            </Link>
          ) : null}
          <button
            type="button"
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 px-3 text-xs font-semibold"
            onClick={() => router.replace(pathname, { locale: locale === "ar" ? "en" : "ar" })}
          >
            <Icon name="globe" className="h-4 w-4" />
            {locale === "ar" ? "EN" : "عربي"}
          </button>
          <button type="button" className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 text-xs font-semibold text-ink" onClick={() => void logout(locale, area === "admin" ? "admin" : "staff")}>
            <Icon name="logout" className="h-4 w-4 rtl:-scale-x-100" />
            {locale === "ar" ? "خروج" : "Log out"}
          </button>
        </div>
      </div>
    </header>
  );
}

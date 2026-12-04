"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { logout } from "@/app/actions/auth";
import { BrandLogo } from "@/components/BrandArt";
import type { Locale } from "@/lib/types";

export function StaffBar({ area }: { area: "kitchen" | "admin" }) {
  const t = useTranslations(area);
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-ink text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link href="/" className="flex items-center gap-2">
          <BrandLogo className="h-9 w-auto rounded-md bg-white" />
          <span className="text-sm font-semibold">{t("title")}</span>
        </Link>
        <div className="ms-auto flex items-center gap-2">
          {area === "admin" ? (
            <Link href="/kitchen" className="rounded-full px-3 py-1.5 text-xs font-semibold text-white/80">
              {locale === "ar" ? "المطبخ" : "Kitchen"}
            </Link>
          ) : null}
          <button
            type="button"
            className="rounded-full border border-white/20 px-2.5 py-1 text-xs font-semibold"
            onClick={() => router.replace(pathname, { locale: locale === "ar" ? "en" : "ar" })}
          >
            {locale === "ar" ? "EN" : "العربية"}
          </button>
          <button type="button" className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink" onClick={() => void logout(locale, area === "admin" ? "admin" : "staff")}>
            {locale === "ar" ? "خروج" : "Log out"}
          </button>
        </div>
      </div>
    </header>
  );
}

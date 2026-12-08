"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { btnGhost, btnPrimary } from "@/lib/styles";

export default function StoreError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("pages");
  return (
    <section role="alert" className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <span className="rise grid h-16 w-16 place-items-center rounded-full bg-saffron-tint text-3xl" aria-hidden="true">
        🍽️
      </span>
      <h1 className="rise mt-5 text-2xl font-semibold text-ink [animation-delay:60ms]">{t("errorTitle")}</h1>
      <p className="rise mt-2 text-mute [animation-delay:120ms]">{t("errorBody")}</p>
      <div className="rise mt-6 flex flex-col gap-3 sm:flex-row [animation-delay:180ms]">
        <button type="button" className={btnPrimary} onClick={() => reset()}>
          {t("retry")}
        </button>
        <Link href="/" className={btnGhost}>
          {t("backHome")}
        </Link>
      </div>
    </section>
  );
}

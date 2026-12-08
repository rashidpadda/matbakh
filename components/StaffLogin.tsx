"use client";

import { Spinner } from "@/components/ui/Spinner";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { loginWithPassword, loginWithPin } from "@/app/actions/auth";
import { btnDark, btnPrimary, fieldClass } from "@/lib/styles";
import type { Locale } from "@/lib/types";

export function StaffLogin() {
  const t = useTranslations("login");
  const errors = useTranslations("errors");
  const locale = useLocale() as Locale;
  const params = useSearchParams();
  const nextPath = params.get("next") ?? "";
  const [pin, setPin] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="mt-3 text-sm leading-6 text-mute">{t("subtitle")}</p>
      <form
        className="mt-8 space-y-3 rounded-2xl border border-line bg-white p-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          setError(null);
          const result = await loginWithPin(pin, locale, nextPath);
          setPending(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          window.location.assign(result.next);
        }}
      >
        <label className="block text-sm font-medium">
          {t("pin")}
          <input className={`${fieldClass} mt-2`} inputMode="numeric" value={pin} onChange={(event) => setPin(event.target.value)} />
        </label>
        <p className="text-xs leading-5 text-mute">{t("pinHelp")}</p>
        <button className={`${btnPrimary} w-full`} disabled={pending}>{pending ? <Spinner /> : null}{t("enter")}</button>
      </form>
      <form
        className="mt-4 space-y-3 rounded-2xl border border-line bg-mist p-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          setError(null);
          const result = await loginWithPassword(email, password, locale, nextPath);
          setPending(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          window.location.assign(result.next);
        }}
      >
        <p className="text-sm font-semibold">{t("or")}</p>
        <input className={fieldClass} type="email" placeholder={t("email")} value={email} onChange={(event) => setEmail(event.target.value)} />
        <input className={fieldClass} type="password" placeholder={t("password")} value={password} onChange={(event) => setPassword(event.target.value)} />
        <button className={`${btnDark} w-full`} disabled={pending}>{pending ? <Spinner /> : null}{t("emailEnter")}</button>
      </form>
      {error ? <p className="mt-4 text-sm">{errors(error as "generic")}</p> : null}
    </div>
  );
}

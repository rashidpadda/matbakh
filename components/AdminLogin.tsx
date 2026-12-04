"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { loginWithPassword, loginWithPin } from "@/app/actions/auth";
import { btnPrimary, fieldClass } from "@/lib/styles";
import type { Locale } from "@/lib/types";

export function AdminLogin({ allowPin }: { allowPin: boolean }) {
  const t = useTranslations("login");
  const errors = useTranslations("errors");
  const locale = useLocale() as Locale;
  const params = useSearchParams();
  const nextPath = params.get("next") || `/${locale}/admin`;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const ar = locale === "ar";

  return (
    <div className="mx-auto flex min-h-svh max-w-md items-center px-4 py-12">
      <div className="w-full rounded-[28px] border border-line bg-white p-6 shadow-card">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-saffron">{ar ? "التاج الرمادي" : "Al Taj Al Ramady"}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">{ar ? "دخول الإدارة" : "Admin sign in"}</h1>
        <p className="mt-2 text-sm leading-6 text-mute">
          {ar ? "البريد وكلمة المرور من Supabase، مع دور admin في staff_roles." : "Use the Supabase email and password for an account whose staff_roles row is admin."}
        </p>
        <form
          className="mt-6 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            setPending(true);
            setError(null);
            const result = await loginWithPassword(email, password, locale, nextPath, "admin");
            setPending(false);
            if (!result.ok) {
              setError(result.error === "role" ? (ar ? "هذا الحساب ليس مدير المطعم." : "This account is not a restaurant admin.") : errors(result.error as "credentials"));
              return;
            }
            window.location.assign(result.next);
          }}
        >
          <label className="block text-sm font-medium">
            {ar ? "البريد" : "Email"}
            <input className={`${fieldClass} mt-1`} type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label className="block text-sm font-medium">
            {ar ? "كلمة المرور" : "Password"}
            <input className={`${fieldClass} mt-1`} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </label>
          <button className={`${btnPrimary} w-full`} disabled={pending}>{ar ? "دخول" : "Sign in"}</button>
        </form>
        {allowPin ? (
          <form
            className="mt-6 space-y-3 border-t border-line pt-5"
            onSubmit={async (event) => {
              event.preventDefault();
              setPending(true);
              setError(null);
              const result = await loginWithPin(pin, locale, nextPath, "admin");
              setPending(false);
              if (!result.ok) {
                setError(errors(result.error as "pin"));
                return;
              }
              window.location.assign(`/${locale}/admin`);
            }}
          >
            <p className="text-sm font-semibold">{t("pin")}</p>
            <p className="text-xs leading-5 text-mute">{t("pinHelp")}</p>
            <input className={fieldClass} inputMode="numeric" value={pin} onChange={(event) => setPin(event.target.value)} />
            <button className="text-sm font-semibold text-saffron" disabled={pending}>{t("enter")}</button>
          </form>
        ) : null}
        {error ? <p className="mt-4 text-sm text-[#e31c23]">{error}</p> : null}
      </div>
    </div>
  );
}

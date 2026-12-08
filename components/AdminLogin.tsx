"use client";

import { Spinner } from "@/components/ui/Spinner";
import { useState } from "react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { loginWithPassword, loginWithPin } from "@/app/actions/auth";
import { BrandLogo } from "@/components/BrandArt";
import { Icon } from "@/components/Icons";
import { usePathname, useRouter } from "@/i18n/navigation";
import { btnPrimary, fieldClass } from "@/lib/styles";
import type { Locale } from "@/lib/types";

export function AdminLogin({ allowPin }: { allowPin: boolean }) {
  const locale = useLocale() as Locale;
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const nextPath = params.get("next") || `/${locale}/admin`;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const ar = locale === "ar";
  const tx = (en: string, arabic: string) => (ar ? arabic : en);

  return (
    <div className="min-h-svh">
      <header className="border-b border-white/10 bg-ink pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex h-14 max-w-md items-center gap-2 px-4">
          <BrandLogo className="h-9 w-auto rounded-md bg-white" />
          <span className="truncate text-sm font-semibold">{tx("Restaurant desk", "مكتب المطعم")}</span>
          <button
            type="button"
            className="ms-auto inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/20 px-3 text-xs font-semibold"
            onClick={() => router.replace(pathname, { locale: ar ? "en" : "ar" })}
          >
            <Icon name="globe" className="h-4 w-4" />
            {ar ? "EN" : "عربي"}
          </button>
        </div>
      </header>
      <div className="mx-auto flex max-w-md items-center px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="w-full rounded-[28px] border border-line bg-white p-6 shadow-card">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-saffron">{tx("Al Taj Al Ramady", "التاج الرمادي")}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">{tx("Sign in", "تسجيل الدخول")}</h1>
          <p className="mt-2 text-sm leading-6 text-mute">{tx("Use the email and password for this kitchen.", "استخدم بريد المطبخ وكلمة المرور.")}</p>
          <form
            className="mt-6 space-y-3"
            noValidate
            onSubmit={async (event) => {
              event.preventDefault();
              const nextEmail = email.trim();
              if (!nextEmail.includes("@") || !password) {
                setError(tx("Enter the kitchen email and password.", "أدخل بريد المطبخ وكلمة المرور."));
                return;
              }
              setPending(true);
              setError(null);
              const result = await loginWithPassword(nextEmail, password, locale, nextPath, "admin");
              setPending(false);
              if (!result.ok) {
                setError(signInError(result.error, ar));
                return;
              }
              window.location.assign(result.next);
            }}
          >
            <label className="block text-sm font-medium">
              {tx("Email", "البريد")}
              <span className="relative mt-1 block">
                <Icon name="mail" className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
                <input
                  className={`${fieldClass} [padding-inline-start:2.75rem]`}
                  type="email"
                  inputMode="email"
                  autoCapitalize="none"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </span>
            </label>
            <div className="block text-sm font-medium">
              <label htmlFor="admin-password">{tx("Password", "كلمة المرور")}</label>
              <span className="relative mt-1 block">
                <Icon name="lock" className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
                <input
                  id="admin-password"
                  className={`${fieldClass} pe-12 [padding-inline-start:2.75rem]`}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  className="absolute inset-y-1 end-1 inline-flex items-center rounded-full px-2 text-mute"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? tx("Hide password", "إخفاء كلمة المرور") : tx("Show password", "إظهار كلمة المرور")}
                >
                  <Icon name={showPassword ? "eyeOff" : "eye"} className="h-4 w-4" />
                </button>
              </span>
            </div>
            {error ? <p role="alert" className="rounded-2xl bg-[#fff1f0] px-4 py-3 text-sm font-semibold text-[#e31c23]">{error}</p> : null}
            <button className={`${btnPrimary} w-full`} disabled={pending} type="submit">
              {pending ? <Spinner /> : <Icon name="login" className="h-4 w-4 rtl:-scale-x-100" />}
              {pending ? tx("Signing in", "جارٍ الدخول") : tx("Sign in", "دخول")}
            </button>
          </form>
          {allowPin ? (
            <form
              className="mt-6 space-y-3 border-t border-line pt-5"
              onSubmit={async (event) => {
                event.preventDefault();
                if (pin.trim().length < 4) {
                  setError(tx("Enter the desk PIN.", "أدخل رمز المكتب."));
                  return;
                }
                setPending(true);
                setError(null);
                const result = await loginWithPin(pin, locale, nextPath, "admin");
                setPending(false);
                if (!result.ok) {
                  setError(signInError(result.error, ar));
                  return;
                }
                window.location.assign(`/${locale}/admin`);
              }}
            >
              <p className="text-sm font-semibold">{tx("This computer", "هذا الجهاز")}</p>
              <label className="block text-sm font-medium">
                {tx("Desk PIN", "رمز المكتب")}
                <span className="relative mt-1 block">
                  <Icon name="key" className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
                  <input className={`${fieldClass} [padding-inline-start:2.75rem]`} inputMode="numeric" autoComplete="off" value={pin} onChange={(event) => setPin(event.target.value)} />
                </span>
              </label>
              <button className="text-sm font-semibold text-saffron" disabled={pending} type="submit">{tx("Enter with PIN", "الدخول بالرمز")}</button>
            </form>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function signInError(code: string, ar: boolean) {
  if (code === "credentials") return ar ? "البريد أو كلمة المرور غير صحيحة." : "That email or password is not correct.";
  if (code === "role") return ar ? "هذا الحساب ليس مدير المطعم." : "This account is not a restaurant admin.";
  if (code === "pin") return ar ? "الرمز غير صحيح." : "That PIN is not correct.";
  if (code === "supabase" || code === "secret") return ar ? "تسجيل الدخول غير متاح الآن." : "Sign-in is not available right now.";
  return ar ? "تعذر تسجيل الدخول. حاول مرة أخرى." : "Sign-in did not complete. Try again.";
}

import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { getTextOverrides } from "@/lib/server/text-overrides";
import { applyOverrides } from "@/lib/text-overrides";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const [base, overrides] = await Promise.all([import(`../messages/${locale}.json`).then((mod) => mod.default), getTextOverrides()]);
  return {
    locale,
    messages: applyOverrides(base, overrides, locale === "ar" ? "ar" : "en"),
  };
});

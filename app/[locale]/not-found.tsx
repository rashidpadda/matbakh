import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("nav");
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-saffron">404</p>
      <h1 className="mt-3 text-3xl font-semibold">{t("home")}</h1>
      <Link href="/" className="mt-6 inline-flex rounded-full bg-saffron px-5 py-3 text-sm font-semibold text-white">
        {t("menu")}
      </Link>
    </div>
  );
}

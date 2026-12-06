import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Providers } from "@/components/Providers";
import { routing } from "@/i18n/routing";
import { branch } from "@/lib/seed-data";
import { seoCopy } from "@/lib/site-config";
import { pageAlternates, socialMeta } from "@/lib/seo";
import "../globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#F97316",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const copy = locale === "ar" ? seoCopy.ar : seoCopy.en;
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    title: { default: copy.title, template: `%s · ${locale === "ar" ? branch.name_ar : branch.name_en}` },
    description: copy.description,
    applicationName: branch.legal_en,
    alternates: { languages: pageAlternates(locale)?.languages },
    ...socialMeta(locale, copy.title, copy.description),
    appleWebApp: { capable: true, title: locale === "ar" ? branch.name_ar : branch.legal_en, statusBarStyle: "default" },
    other: { google: "notranslate" },
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} translate="no" className={`${jakarta.variable} ${plexArabic.variable} h-full`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col bg-white text-ink antialiased">
        <NextIntlClientProvider messages={messages}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

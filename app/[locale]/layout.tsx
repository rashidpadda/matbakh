import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { NavigationProgress } from "@/components/NavigationProgress";
import { Providers } from "@/components/Providers";
import { routing } from "@/i18n/routing";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getSiteSettings } from "@/lib/server/site-settings";
import { pick } from "@/lib/site-settings-schema";
import { brandName, keywordList, languageAlternates, siteUrl, socialMeta } from "@/lib/seo";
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

export async function generateViewport(): Promise<Viewport> {
  const site = await getSiteSettings();
  return { themeColor: site.theme_color, width: "device-width", initialScale: 1, viewportFit: "cover" };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const [site, shop] = await Promise.all([getSiteSettings(), getBranchSettings()]);
  const title = pick(site.pages.home.seo_title, locale);
  const description = pick(site.pages.home.seo_description, locale);
  const brand = brandName(shop, locale);
  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: `%s · ${brand}` },
    description,
    applicationName: pick(site.legal_name, locale),
    keywords: keywordList(site, locale),
    creator: pick(site.legal_name, locale),
    publisher: pick(site.legal_name, locale),
    category: "food",
    formatDetection: { telephone: true, address: true, email: false },
    alternates: { languages: languageAlternates() },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    verification: {
      google: site.google_verification || undefined,
      other: site.bing_verification ? { "msvalidate.01": site.bing_verification } : undefined,
    },
    // app/icon.svg, app/favicon.ico and app/apple-icon.png apply unless the admin uploaded a favicon.
    icons: site.favicon_url ? { icon: site.favicon_url, shortcut: site.favicon_url, apple: site.favicon_url } : undefined,
    ...socialMeta({ locale, title, description, site, shop }),
    appleWebApp: { capable: true, title: brand, statusBarStyle: "default" },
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
        <NavigationProgress />
        <NextIntlClientProvider messages={messages}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

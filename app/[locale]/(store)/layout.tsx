import { setRequestLocale } from "next-intl/server";
import { CatalogProvider } from "@/components/CatalogProvider";
import { CartDrawer, MobileCartBar } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { StructuredData, restaurantJsonLd, websiteJsonLd } from "@/components/StructuredData";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getCatalog } from "@/lib/server/catalog";
import { getCategories } from "@/lib/server/categories";
import { getSiteSettings } from "@/lib/server/site-settings";
import { getPeopleDeals } from "@/lib/server/store-file";

export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [items, settings, deals, site, categories] = await Promise.all([getCatalog(), getBranchSettings(), getPeopleDeals(), getSiteSettings(), getCategories()]);
  return (
    <CatalogProvider
      initialItems={items}
      settings={settings}
      deals={deals}
      categories={categories}
      site={{ legal_name: site.legal_name, city: site.city, latitude: site.latitude, longitude: site.longitude, map_url: site.map_url, logo_url: site.logo_url }}
    >
      <div className="store-shell flex min-h-svh flex-1 flex-col">
        <StructuredData data={[restaurantJsonLd(locale, site, settings, items, categories), websiteJsonLd(locale, site, settings)]} />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <CartDrawer />
        <MobileCartBar />
      </div>
    </CatalogProvider>
  );
}

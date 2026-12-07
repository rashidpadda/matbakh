import { setRequestLocale } from "next-intl/server";
import { CatalogProvider } from "@/components/CatalogProvider";
import { CartDrawer, MobileCartBar } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { StructuredData, restaurantJsonLd } from "@/components/StructuredData";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getCatalog } from "@/lib/server/catalog";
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
  const [items, settings, deals] = await Promise.all([getCatalog(), getBranchSettings(), getPeopleDeals()]);
  return (
    <CatalogProvider initialItems={items} settings={settings} deals={deals}>
      <div className="store-shell flex min-h-svh flex-1 flex-col">
        <StructuredData data={restaurantJsonLd(locale)} />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <CartDrawer />
        <MobileCartBar />
      </div>
    </CatalogProvider>
  );
}

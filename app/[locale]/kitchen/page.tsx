import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { KitchenBoard } from "@/components/KitchenBoard";
import { dataMode, listOrders } from "@/lib/server/orders";
import { getBranchSettings } from "@/lib/server/branch-settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("kitchenTitle"), robots: { index: false, follow: false } };
}

export default async function KitchenPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 p-4 md:grid-cols-2 md:p-6 xl:grid-cols-3" role="status" aria-busy="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="space-y-3 rounded-2xl border border-line bg-white p-4">
              <div className="flex justify-between">
                <div className="skeleton h-5 w-24" />
                <div className="skeleton h-5 w-16 rounded-full" />
              </div>
              <div className="skeleton h-4 w-3/4" />
              <div className="skeleton h-4 w-1/2" />
              <div className="skeleton h-12 w-full rounded-full" />
            </div>
          ))}
        </div>
      }
    >
      <KitchenLoader />
    </Suspense>
  );
}

async function KitchenLoader() {
  const [orders, shop] = await Promise.all([listOrders(), getBranchSettings()]);
  return <KitchenBoard initialOrders={orders} mode={dataMode()} zones={shop.delivery_zones} />;
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { KitchenBoard } from "@/components/KitchenBoard";
import { dataMode, listOrders } from "@/lib/server/orders";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("kitchenTitle"), robots: { index: false, follow: false } };
}

export default async function KitchenPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense fallback={<div className="grid gap-4 p-6 md:grid-cols-2"><div className="h-64 animate-pulse rounded-2xl bg-white" /><div className="h-64 animate-pulse rounded-2xl bg-white" /></div>}>
      <KitchenLoader />
    </Suspense>
  );
}

async function KitchenLoader() {
  const orders = await listOrders();
  return <KitchenBoard initialOrders={orders} mode={dataMode()} />;
}

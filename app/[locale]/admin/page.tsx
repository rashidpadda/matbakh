import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminDesk } from "@/components/AdminDesk";
import { StaffBar } from "@/components/StaffBar";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getCatalog } from "@/lib/server/catalog";
import { getManageableOffers } from "@/lib/server/offers";
import { listOrders } from "@/lib/server/orders";
import { getPeopleDeals } from "@/lib/server/store-file";
import { dataBackend } from "@/lib/supabase";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("adminTitle"), robots: { index: false, follow: false } };
}

export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <StaffBar area="admin" />
      <Suspense fallback={<div className="p-6"><div className="h-40 animate-pulse rounded-2xl bg-white" /></div>}>
        <AdminLoader />
      </Suspense>
    </>
  );
}

async function AdminLoader() {
  const [items, orders, offers, branch, deals, mode] = await Promise.all([
    getCatalog(),
    listOrders(),
    getManageableOffers(),
    getBranchSettings(),
    getPeopleDeals(),
    dataBackend(),
  ]);
  return <AdminDesk initialItems={items} initialOrders={orders} initialOffers={offers} initialBranch={branch} initialDeals={deals} mode={mode} />;
}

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
import { getSiteSettings } from "@/lib/server/site-settings";
import { siteUrl } from "@/lib/seo";
import { getCategories } from "@/lib/server/categories";
import { getTextOverrides } from "@/lib/server/text-overrides";
import { flattenMessages } from "@/lib/text-overrides";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";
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
      <Suspense fallback={<DeskSkeleton />}>
        <AdminLoader />
      </Suspense>
    </>
  );
}

async function AdminLoader() {
  const [items, orders, offers, branch, deals, site, categories, text, mode] = await Promise.all([
    getCatalog(),
    listOrders(),
    getManageableOffers(),
    getBranchSettings(),
    getPeopleDeals(),
    getSiteSettings(),
    getCategories(),
    getTextOverrides(),
    dataBackend(),
  ]);
  return (
    <AdminDesk initialItems={items} initialOrders={orders} initialOffers={offers} initialBranch={branch} initialDeals={deals} initialSite={site}
      siteUrl={siteUrl}
      initialCategories={categories}
      baseText={{ en: flattenMessages(en), ar: flattenMessages(ar) }}
      initialText={text}
      mode={mode}
    />
  );
}

/** Same layout as the desk (title, four stats, tabs, dish cards) so nothing jumps when it loads. */
function DeskSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-3 py-4 md:px-4 md:py-6" role="status" aria-busy="true">
      <div className="skeleton h-8 w-56" />
      <div className="skeleton mt-2 h-4 w-80 max-w-full" />
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="skeleton h-20 rounded-2xl" />
        ))}
      </div>
      <div className="mt-4 flex gap-2 overflow-hidden">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="skeleton h-11 w-32 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex gap-3 rounded-2xl border border-line bg-white p-3">
            <div className="skeleton h-[4.5rem] w-[4.5rem] shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-4 w-2/3" />
              <div className="skeleton h-3 w-1/3" />
              <div className="skeleton h-9 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

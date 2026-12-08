"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { dishAlt, dishSeoSlug } from "@/lib/seo";
import { defaultSiteSettings } from "@/lib/site-defaults";
import { personDeals, type PersonDeal } from "@/lib/catering";
import { branch, deliveryZones } from "@/lib/seed-data";
import { categories as seedCategories } from "@/lib/seed-data";
import type { BranchSettings, Category, ClientSite, MenuItem } from "@/lib/types";

const CatalogContext = createContext<MenuItem[]>([]);
const fallbackSettings: BranchSettings = {
  name_en: branch.name_en,
  name_ar: branch.name_ar,
  address_en: branch.address_en,
  address_ar: branch.address_ar,
  whatsapp_number: branch.whatsapp_number,
  delivery_zones: deliveryZones,
};

const SettingsContext = createContext<BranchSettings>(fallbackSettings);
const DealsContext = createContext<PersonDeal[]>(personDeals);
const CategoriesContext = createContext<Category[]>(seedCategories.map((category) => ({ ...category })));
const SiteContext = createContext<ClientSite>(defaultSiteSettings());

export function CatalogProvider({
  initialItems,
  settings = fallbackSettings,
  deals = personDeals,
  site,
  categories,
  children,
}: {
  initialItems: MenuItem[];
  settings?: BranchSettings;
  deals?: PersonDeal[];
  site: ClientSite;
  categories: Category[];
  children: React.ReactNode;
}) {
  const [items, setItems] = useState(initialItems);
  useEffect(() => setItems(initialItems), [initialItems]);
  return (
    <CatalogContext.Provider value={items}>
      <SettingsContext.Provider value={settings}>
        <DealsContext.Provider value={deals}>
          <SiteContext.Provider value={site}>
            <CategoriesContext.Provider value={categories}>{children}</CategoriesContext.Provider>
          </SiteContext.Provider>
        </DealsContext.Provider>
      </SettingsContext.Provider>
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  return useContext(CatalogContext);
}

export function useShopSettings() {
  return useContext(SettingsContext);
}

export function useDeals() {
  return useContext(DealsContext);
}

export function useCategories() {
  return useContext(CategoriesContext);
}

export function useSiteSettings() {
  return useContext(SiteContext);
}

/** Links and alt text for a dish, built from the admin's city and brand. */
export function useDishSeo() {
  const site = useSiteSettings();
  const shop = useShopSettings();
  return {
    href: (item: MenuItem) => `/menu/${dishSeoSlug(item, site)}`,
    alt: (locale: string, item: Pick<MenuItem, "name_en" | "name_ar">) => dishAlt(locale, item, site, shop),
  };
}

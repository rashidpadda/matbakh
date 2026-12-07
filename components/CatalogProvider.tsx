"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { personDeals, type PersonDeal } from "@/lib/catering";
import { branch, deliveryZones } from "@/lib/seed-data";
import type { BranchSettings, MenuItem } from "@/lib/types";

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

export function CatalogProvider({
  initialItems,
  settings = fallbackSettings,
  deals = personDeals,
  children,
}: {
  initialItems: MenuItem[];
  settings?: BranchSettings;
  deals?: PersonDeal[];
  children: React.ReactNode;
}) {
  const [items, setItems] = useState(initialItems);
  useEffect(() => setItems(initialItems), [initialItems]);
  return (
    <CatalogContext.Provider value={items}>
      <SettingsContext.Provider value={settings}>
        <DealsContext.Provider value={deals}>{children}</DealsContext.Provider>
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

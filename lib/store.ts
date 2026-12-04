"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartLine, OrderRecord, SpiceLevel } from "@/lib/types";

type CartState = {
  items: CartLine[];
  zoneId: string;
  customerName: string;
  customerPhone: string;
  address: string;
  recentOrders: OrderRecord[];
  cartOpen: boolean;
  hydrated: boolean;
  setHydrated: (value: boolean) => void;
  openCart: () => void;
  closeCart: () => void;
  setZone: (zoneId: string) => void;
  setCustomer: (patch: Partial<Pick<CartState, "customerName" | "customerPhone" | "address">>) => void;
  addLine: (line: Omit<CartLine, "lineId">) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  removeLine: (lineId: string) => void;
  clearCart: () => void;
  rememberOrder: (order: OrderRecord) => void;
};

function signature(line: Omit<CartLine, "lineId" | "quantity">) {
  return [line.itemId, line.portionId ?? "", line.spice ?? "", [...line.addonIds].sort().join(",")].join("|");
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      zoneId: "al-majaz",
      customerName: "",
      customerPhone: "",
      address: "",
      recentOrders: [],
      cartOpen: false,
      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
      openCart: () => set({ cartOpen: true }),
      closeCart: () => set({ cartOpen: false }),
      setZone: (zoneId) => set({ zoneId }),
      setCustomer: (patch) => set(patch),
      addLine: (line) =>
        set((state) => {
          const key = signature(line);
          const existing = state.items.find((item) => signature(item) === key);
          if (existing) {
            return {
              items: state.items.map((item) =>
                item.lineId === existing.lineId
                  ? { ...item, quantity: Math.min(20, item.quantity + line.quantity) }
                  : item,
              ),
            };
          }
          return {
            items: [
              ...state.items,
              { ...line, lineId: `${key}-${Date.now()}`, quantity: Math.min(20, Math.max(1, line.quantity)) },
            ],
          };
        }),
      setQuantity: (lineId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((item) => item.lineId !== lineId)
              : state.items.map((item) =>
                  item.lineId === lineId ? { ...item, quantity: Math.min(20, quantity) } : item,
                ),
        })),
      removeLine: (lineId) => set((state) => ({ items: state.items.filter((item) => item.lineId !== lineId) })),
      clearCart: () => set({ items: [] }),
      rememberOrder: (order) =>
        set((state) => ({
          recentOrders: [order, ...state.recentOrders.filter((entry) => entry.id !== order.id)].slice(0, 8),
        })),
    }),
    {
      name: "matbakh-cart",
      skipHydration: true,
      partialize: (state) => ({
        items: state.items,
        zoneId: state.zoneId,
        customerName: state.customerName,
        customerPhone: state.customerPhone,
        address: state.address,
        recentOrders: state.recentOrders,
      }),
    },
  ),
);

export function lineSpice(value: SpiceLevel | null) {
  return value;
}

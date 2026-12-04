"use client";

import { useEffect } from "react";
import { useCartStore } from "@/lib/store";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    void useCartStore.persist.rehydrate();
    const unsub = useCartStore.persist.onFinishHydration(() => {
      useCartStore.getState().setHydrated(true);
    });
    if (useCartStore.persist.hasHydrated()) useCartStore.getState().setHydrated(true);
    return unsub;
  }, []);

  return children;
}

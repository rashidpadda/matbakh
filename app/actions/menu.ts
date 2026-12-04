"use server";

import { getCatalog } from "@/lib/server/catalog";
import { persistMenuPatch, requireAdmin } from "@/lib/server/menu-admin";

export async function saveMenuItem(
  id: string,
  patch: { base_price_aed?: number; is_available?: boolean },
) {
  if (!(await requireAdmin())) return { ok: false as const, error: "auth" as const };

  if (patch.base_price_aed != null) {
    const price = Number(patch.base_price_aed);
    if (!Number.isFinite(price) || price < 0.5 || price > 2000) {
      return { ok: false as const, error: "price" as const };
    }
    patch = { ...patch, base_price_aed: Math.round(price * 100) / 100 };
  }

  return persistMenuPatch(id, patch);
}

export async function reloadCatalog() {
  return getCatalog();
}

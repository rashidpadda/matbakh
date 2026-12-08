import { cacheLife, cacheTag } from "next/cache";
import { BRANCH_ID } from "@/lib/seed-data";
import { createPublicClient } from "@/lib/supabase";
import { readStoreFile, seedBranchSettings } from "@/lib/server/store-file";
import type { BranchSettings, DeliveryZone } from "@/lib/types";

export async function getBranchSettings(): Promise<BranchSettings> {
  "use cache";
  cacheLife("minutes");
  cacheTag("branch");

  // A save that could not reach Supabase lands in the store file, so that copy is the newest.
  const store = await readStoreFile();
  if (store.branch) return store.branch;

  const client = createPublicClient();
  if (client) {
    const { data, error } = await client
      .from("branches")
      .select("name_en, name_ar, address_en, address_ar, whatsapp_number, delivery_zones")
      .eq("id", BRANCH_ID)
      .maybeSingle();
    if (!error && data) return normalizeBranch(data as BranchSettings);
  }

  return seedBranchSettings();
}

function normalizeBranch(row: BranchSettings): BranchSettings {
  const zones = Array.isArray(row.delivery_zones) ? row.delivery_zones : [];
  return {
    name_en: row.name_en,
    name_ar: row.name_ar,
    address_en: row.address_en,
    address_ar: row.address_ar,
    whatsapp_number: String(row.whatsapp_number || "").replace(/\D/g, ""),
    delivery_zones: zones
      .map((zone) => normalizeZone(zone))
      .filter((zone): zone is DeliveryZone => zone != null),
  };
}

function normalizeZone(zone: DeliveryZone): DeliveryZone | null {
  if (!zone?.id || !zone.name_en) return null;
  const fee = Number(zone.fee_aed);
  if (!Number.isFinite(fee) || fee < 0) return null;
  return { id: zone.id, name_en: zone.name_en, name_ar: zone.name_ar || zone.name_en, fee_aed: fee };
}

import { addons, deliveryZones } from "@/lib/seed-data";
import type { Addon, CartLine, MenuItem, OrderItemSnapshot, SpiceLevel } from "@/lib/types";

export function scalePortions(item: MenuItem, nextBase: number): MenuItem {
  if (!Number.isFinite(nextBase) || nextBase <= 0 || item.base_price_aed === nextBase) {
    return item;
  }
  const ratio = nextBase / item.base_price_aed;
  return {
    ...item,
    base_price_aed: nextBase,
    portions: item.portions.map((portion) => ({
      ...portion,
      price_aed:
        portion.price_aed === item.base_price_aed
          ? nextBase
          : Math.max(1, Math.round(portion.price_aed * ratio)),
    })),
  };
}

export function zoneById(id: string) {
  return deliveryZones.find((zone) => zone.id === id) ?? null;
}

export function selectedAddons(ids: string[]): Addon[] {
  const unique = [...new Set(ids)];
  return addons.filter((addon) => unique.includes(addon.id));
}

export function unitPrice(item: MenuItem, portionId: string | null, addonIds: string[]) {
  const portion =
    item.portions.find((entry) => entry.id === portionId) ?? item.portions[0] ?? null;
  const base = portion ? portion.price_aed : item.base_price_aed;
  const extras = selectedAddons(item.allows_addons ? addonIds : []).reduce(
    (sum, addon) => sum + addon.price_aed,
    0,
  );
  return { unit: base + extras, portion };
}

export function priceLines(items: MenuItem[], lines: CartLine[]) {
  const byId = new Map(items.map((item) => [item.id, item]));
  return lines.map((line) => {
    const item = byId.get(line.itemId);
    if (!item || item.is_deg_or_catering) return null;
    const { unit, portion } = unitPrice(item, line.portionId, line.addonIds);
    const quantity = clampQuantity(line.quantity);
    return { item, line, unit, portion, quantity, total: unit * quantity };
  });
}

export function clampQuantity(value: number) {
  if (!Number.isFinite(value)) return 1;
  return Math.min(20, Math.max(1, Math.round(value)));
}

export function spiceOrNull(item: MenuItem, spice: SpiceLevel | null): SpiceLevel | null {
  if (!item.allows_spice) return null;
  if (spice === "mild" || spice === "medium" || spice === "spicy") return spice;
  return "medium";
}

export function toSnapshot(
  item: MenuItem,
  portion: ReturnType<typeof unitPrice>["portion"],
  spice: SpiceLevel | null,
  addonIds: string[],
  quantity: number,
  unit: number,
): OrderItemSnapshot {
  const chosen = item.allows_addons ? selectedAddons(addonIds) : [];
  return {
    menu_item_id: item.id,
    slug: item.slug,
    name_en: item.name_en,
    name_ar: item.name_ar,
    portion_id: portion?.id ?? null,
    portion_label_en: portion?.label_en ?? null,
    portion_label_ar: portion?.label_ar ?? null,
    spice,
    addons: chosen,
    unit_price_aed: unit,
    quantity,
    line_total_aed: unit * quantity,
  };
}

export function isKitchenVisible(order: {
  payment_method: string;
  payment_status: string;
  order_status: string;
}) {
  if (order.order_status === "cancelled") return false;
  if (order.payment_method === "cod") return true;
  return order.payment_status === "paid";
}

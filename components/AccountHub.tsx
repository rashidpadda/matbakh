"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { lookupOrder } from "@/app/actions/checkout";
import { useCatalog } from "@/components/CatalogProvider";
import { useCartStore } from "@/lib/store";
import { deliveryZones } from "@/lib/seed-data";
import { formatAed, formatWhen } from "@/lib/format";
import { btnPrimary, fieldClass } from "@/lib/styles";
import type { Locale, OrderRecord } from "@/lib/types";

export function AccountHub() {
  const t = useTranslations("account");
  const cart = useTranslations("cart");
  const errors = useTranslations("errors");
  const locale = useLocale() as Locale;
  const catalog = useCatalog();
  const name = useCartStore((state) => state.customerName);
  const phone = useCartStore((state) => state.customerPhone);
  const address = useCartStore((state) => state.address);
  const zoneId = useCartStore((state) => state.zoneId);
  const setCustomer = useCartStore((state) => state.setCustomer);
  const setZone = useCartStore((state) => state.setZone);
  const recent = useCartStore((state) => state.recentOrders);
  const addLine = useCartStore((state) => state.addLine);
  const openCart = useCartStore((state) => state.openCart);
  const [orderNumber, setOrderNumber] = useState("");
  const [found, setFound] = useState<OrderRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(false);

  function reorder(order: OrderRecord) {
    let missed = false;
    for (const line of order.items) {
      const item = catalog.find((entry) => entry.id === line.menu_item_id);
      if (!item || !item.is_available || item.is_deg_or_catering) {
        missed = true;
        continue;
      }
      addLine({
        itemId: item.id,
        portionId: line.portion_id,
        spice: line.spice,
        addonIds: line.addons.map((addon) => addon.id),
        quantity: line.quantity,
      });
    }
    setSkipped(missed);
    openCart();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="mt-3 text-mute">{t("subtitle")}</p>
      <form
        className="mt-8 space-y-3 rounded-2xl border border-line bg-white p-5"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <h2 className="font-semibold">{t("saved")}</h2>
        <input className={fieldClass} value={name} placeholder={cart("name")} onChange={(event) => setCustomer({ customerName: event.target.value })} />
        <input className={fieldClass} value={phone} placeholder={cart("phone")} onChange={(event) => setCustomer({ customerPhone: event.target.value })} />
        <textarea className={`${fieldClass} min-h-20`} value={address} placeholder={cart("address")} onChange={(event) => setCustomer({ address: event.target.value })} />
        <select className={fieldClass} value={zoneId} onChange={(event) => setZone(event.target.value)}>
          {deliveryZones.map((zone) => (
            <option key={zone.id} value={zone.id}>
              {locale === "ar" ? zone.name_ar : zone.name_en}
            </option>
          ))}
        </select>
      </form>

      <section className="mt-8">
        <h2 className="font-semibold">{t("recent")}</h2>
        {recent.length === 0 ? <p className="mt-2 text-sm text-mute">{t("empty")}</p> : null}
        <div className="mt-3 space-y-3">
          {recent.map((order) => (
            <OrderCard key={order.id} order={order} locale={locale} onReorder={() => reorder(order)} label={t("reorder")} />
          ))}
        </div>
        {skipped ? <p className="mt-3 text-sm text-mute">{t("skipped")}</p> : null}
      </section>

      <form
        className="mt-8 space-y-3 rounded-2xl border border-line bg-mist p-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setError(null);
          const result = await lookupOrder(orderNumber, phone);
          if (!result.ok) {
            setFound(null);
            setError(result.error);
            return;
          }
          setFound(result.order);
        }}
      >
        <h2 className="font-semibold">{t("lookup")}</h2>
        <p className="text-sm text-mute">{t("lookupHelp")}</p>
        <input className={fieldClass} value={orderNumber} placeholder={t("orderNumber")} onChange={(event) => setOrderNumber(event.target.value)} />
        <button className={btnPrimary} type="submit">{t("find")}</button>
        {error ? <p className="text-sm">{errors(error as "generic")}</p> : null}
        {found ? <OrderCard order={found} locale={locale} onReorder={() => reorder(found)} label={t("reorder")} /> : null}
      </form>
    </div>
  );
}

function OrderCard({
  order,
  locale,
  onReorder,
  label,
}: {
  order: OrderRecord;
  locale: Locale;
  onReorder: () => void;
  label: string;
}) {
  return (
    <article className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{order.order_number}</p>
          <p className="text-xs text-mute">{formatWhen(order.created_at, locale)}</p>
        </div>
        <p className="text-sm font-semibold">{formatAed(order.total_aed, locale)}</p>
      </div>
      <ul className="mt-3 text-sm text-mute">
        {order.items.map((item, index) => (
          <li key={`${item.menu_item_id}-${index}`}>
            {item.quantity}× {locale === "ar" ? item.name_ar : item.name_en}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onReorder} className={`${btnPrimary} mt-4`}>
        {label}
      </button>
    </article>
  );
}

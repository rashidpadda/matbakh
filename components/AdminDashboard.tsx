"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { advanceOrder } from "@/app/actions/checkout";
import { saveMenuItem } from "@/app/actions/menu";
import { categoryById } from "@/lib/seed-data";
import { formatAed, formatWhen, isTodayInDubai } from "@/lib/format";
import type { Locale, MenuItem, OrderRecord } from "@/lib/types";

export function AdminDashboard({
  initialItems,
  initialOrders,
  mode,
}: {
  initialItems: MenuItem[];
  initialOrders: OrderRecord[];
  mode: "supabase" | "file";
}) {
  const t = useTranslations("admin");
  const status = useTranslations("status");
  const locale = useLocale() as Locale;
  const [items, setItems] = useState(initialItems);
  const [orders, setOrders] = useState(initialOrders);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const today = orders.filter((order) => isTodayInDubai(order.created_at) && order.order_status !== "cancelled");
  const revenue = today
    .filter((order) => order.payment_method === "cod" || order.payment_status === "paid")
    .reduce((sum, order) => sum + order.total_aed, 0);
  const soldOut = items.filter((item) => !item.is_available).length;

  async function toggle(item: MenuItem) {
    const next = !item.is_available;
    setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, is_available: next } : entry)));
    const result = await saveMenuItem(item.id, { is_available: next });
    if (!result.ok) {
      setItems((current) => current.map((entry) => (entry.id === item.id ? item : entry)));
      setNotice(result.error);
    }
  }

  async function savePrice(item: MenuItem) {
    const price = Number(drafts[item.id] ?? item.base_price_aed);
    const result = await saveMenuItem(item.id, { base_price_aed: price });
    setNotice(result.ok ? "saved" : result.error);
    if (result.ok) {
      setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, base_price_aed: price } : entry)));
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="mt-2 max-w-2xl text-sm text-mute">{t("subtitle")}</p>
      <p className="mt-2 text-xs text-mute">{mode === "supabase" ? t("modeSupabase") : t("modeFile")}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Stat label={t("todayOrders")} value={String(today.length)} />
        <Stat label={t("todayRevenue")} value={formatAed(revenue, locale)} />
        <Stat label={t("soldOut")} value={String(soldOut)} />
      </div>
      {notice ? <p className="mt-4 text-sm font-semibold text-ink">{notice === "saved" ? t("saved") : notice}</p> : null}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[760px] text-start text-sm">
          <thead className="bg-mist text-mute">
            <tr>
              <th className="px-4 py-3 font-medium">{t("dish")}</th>
              <th className="px-4 py-3 font-medium">{t("price")}</th>
              <th className="px-4 py-3 font-medium">{t("status")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const category = categoryById(item.category_id);
              return (
                <tr key={item.id} className="border-t border-line">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{locale === "ar" ? item.name_ar : item.name_en}</p>
                    <p className="text-xs text-mute">{category ? (locale === "ar" ? category.name_ar : category.name_en) : item.slug}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <input
                        inputMode="decimal"
                        className="w-24 rounded-xl border border-line px-3 py-2"
                        value={drafts[item.id] ?? String(item.base_price_aed)}
                        onChange={(event) => setDrafts((current) => ({ ...current, [item.id]: event.target.value }))}
                        aria-label={t("price")}
                      />
                      <button type="button" className="text-xs font-semibold text-saffron" onClick={() => void savePrice(item)}>
                        {t("save")}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void toggle(item)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${item.is_available ? "bg-emerald-50 text-emerald-700" : "bg-saffron-tint text-saffron-hover"}`}
                    >
                      {item.is_available ? t("markSoldOut") : t("markInStock")}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-mute">{t("priceHint")}</p>
      <h2 className="mt-8 text-lg font-semibold">{t("recent")}</h2>
      <div className="mt-3 space-y-2">
        {today.length === 0 ? <p className="text-sm text-mute">{t("none")}</p> : null}
        {today.map((order) => (
          <article key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3">
            <div>
              <p className="font-semibold">{order.order_number}</p>
              <p className="text-xs text-mute">
                {formatWhen(order.created_at, locale)} · {status(order.order_status)} · {formatAed(order.total_aed, locale)}
              </p>
            </div>
            {order.order_status === "new" || order.order_status === "preparing" ? (
              <button
                type="button"
                className="text-sm font-semibold text-mute"
                onClick={async () => {
                  const result = await advanceOrder(order.id, "cancelled");
                  if (result.ok) setOrders((current) => current.map((entry) => (entry.id === result.order.id ? result.order : entry)));
                }}
              >
                {t("cancel")}
              </button>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-line bg-white p-4">
      <p className="text-sm text-mute">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
    </article>
  );
}

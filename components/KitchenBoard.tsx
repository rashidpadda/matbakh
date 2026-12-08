"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { advanceOrder } from "@/app/actions/checkout";
import { isTodayInDubai, formatAed, formatWhen } from "@/lib/format";
import { isKitchenVisible } from "@/lib/pricing";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import type { Locale, OrderRecord, OrderStatus, DeliveryZone } from "@/lib/types";

export function KitchenBoard({ initialOrders, mode, zones }: { initialOrders: OrderRecord[]; mode: "supabase" | "file"; zones: DeliveryZone[] }) {
  const t = useTranslations("kitchen");
  const status = useTranslations("status");
  const payment = useTranslations("payment");
  const locale = useLocale() as Locale;
  const [orders, setOrders] = useState(initialOrders);
  const [sound, setSound] = useState(false);
  const seen = useRef<Set<string> | null>(null);

  async function refresh() {
    const response = await fetch("/api/orders", { cache: "no-store" });
    if (!response.ok) return;
    const body = (await response.json()) as { orders: OrderRecord[] };
    setOrders(body.orders);
  }

  useEffect(() => {
    const timer = window.setInterval(() => void refresh(), 5000);
    const supabase = createBrowserSupabase();
    if (!supabase) return () => window.clearInterval(timer);
    const channel = supabase
      .channel("kitchen-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        void refresh();
      })
      .subscribe();
    return () => {
      window.clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const fresh = new Set(orders.filter((order) => order.order_status === "new" && isKitchenVisible(order)).map((order) => order.id));
    if (seen.current && sound) {
      for (const id of fresh) {
        if (!seen.current.has(id)) playChime();
      }
    }
    seen.current = fresh;
  }, [orders, sound]);

  const active = orders.filter((order) => isKitchenVisible(order) && order.order_status !== "delivered");
  const done = orders.filter(
    (order) => order.order_status === "delivered" && isKitchenVisible(order) && isTodayInDubai(order.created_at),
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-sm text-mute">{t("subtitle")}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            unlockChime();
            setSound(true);
          }}
          className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white"
        >
          {sound ? t("soundOn") : t("soundOff")}
        </button>
      </div>
      <p className="mt-3 text-xs text-mute">{mode === "supabase" ? t("modeSupabase") : t("modeFile")}</p>
      {active.length === 0 ? <p className="mt-8 text-mute">{t("empty")}</p> : null}
      <div className="mt-5 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {active.map((order) => (
          <Ticket
                zones={zones}
            key={order.id}
            order={order}
            locale={locale}
            statusLabel={status(order.order_status)}
            payLabel={payment(order.payment_method)}
            onAdvance={async (next) => {
              const result = await advanceOrder(order.id, next);
              if (result.ok) setOrders((current) => current.map((entry) => (entry.id === result.order.id ? result.order : entry)));
            }}
            accept={t("accept")}
            dispatch={t("dispatch")}
            delivered={t("delivered")}
          />
        ))}
      </div>
      {done.length > 0 ? (
        <div className="mt-10">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-mute">{t("done")}</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {done.map((order) => (
              <article key={order.id} className="rounded-2xl border border-line bg-white p-4 opacity-70">
                <p className="font-semibold">{order.order_number}</p>
                <p className="text-sm text-mute">{order.customer_name}</p>
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Ticket({
  order,
  zones,
  locale,
  statusLabel,
  payLabel,
  onAdvance,
  accept,
  dispatch,
  delivered,
}: {
  order: OrderRecord;
  zones: DeliveryZone[];
  locale: Locale;
  statusLabel: string;
  payLabel: string;
  onAdvance: (status: OrderStatus) => Promise<void>;
  accept: string;
  dispatch: string;
  delivered: string;
}) {
  const zone = zones.find((entry) => entry.id === order.delivery_area);
  const area = zone ? (locale === "ar" ? zone.name_ar : zone.name_en) : order.delivery_area;
  const next =
    order.order_status === "new"
      ? { status: "preparing" as const, label: accept }
      : order.order_status === "preparing"
        ? { status: "out_for_delivery" as const, label: dispatch }
        : order.order_status === "out_for_delivery"
          ? { status: "delivered" as const, label: delivered }
          : null;
  return (
    <article className={`rounded-2xl border-2 bg-white p-4 ${borderFor(order.order_status)}`}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">{order.order_number}</h2>
        <span className="rounded-full bg-mist px-2.5 py-1 text-xs font-semibold">{statusLabel}</span>
      </div>
      <p className="mt-2 text-sm text-mute">{formatWhen(order.created_at, locale)}</p>
      <p className="mt-3 font-semibold">{order.customer_name}</p>
      {area ? <p className="text-sm text-mute">{area}</p> : null}
      <p className="text-sm text-mute">{order.delivery_address}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {order.items.map((item, index) => (
          <li key={`${item.menu_item_id}-${index}`}>
            <span className="font-semibold">{item.quantity}× </span>
            {locale === "ar" ? item.name_ar : item.name_en}
            <span className="block text-mute">
              {[
                locale === "ar" ? item.portion_label_ar : item.portion_label_en,
                item.spice,
                ...item.addons.map((addon) => (locale === "ar" ? addon.name_ar : addon.name_en)),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </li>
        ))}
      </ul>
      {order.order_notes ? <p className="mt-3 rounded-xl bg-saffron-tint px-3 py-2 text-sm">{order.order_notes}</p> : null}
      <div className="mt-4 flex items-center justify-between text-sm font-semibold">
        <span>{payLabel}</span>
        <span>{formatAed(order.total_aed, locale)}</span>
      </div>
      {next ? (
        <button type="button" onClick={() => void onAdvance(next.status)} className="mt-4 min-h-12 w-full rounded-2xl bg-ink text-sm font-semibold text-white">
          {next.label}
        </button>
      ) : null}
    </article>
  );
}

function borderFor(status: OrderStatus) {
  if (status === "new") return "border-saffron";
  if (status === "preparing") return "border-status-preparing";
  if (status === "out_for_delivery") return "border-status-delivery";
  return "border-line";
}

let audio: AudioContext | null = null;

function unlockChime() {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  audio = audio ?? new Ctx();
  if (audio.state === "suspended") void audio.resume();
}

function playChime() {
  if (!audio) return;
  const now = audio.currentTime;
  [880, 1175].forEach((freq, index) => {
    const osc = audio!.createOscillator();
    const gain = audio!.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02 + index * 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3 + index * 0.12);
    osc.connect(gain);
    gain.connect(audio!.destination);
    osc.start(now + index * 0.12);
    osc.stop(now + 0.34 + index * 0.12);
  });
}

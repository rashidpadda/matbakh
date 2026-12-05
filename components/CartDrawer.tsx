"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { finalizeStripePayment, placeOrder } from "@/app/actions/checkout";
import { useCatalog } from "@/components/CatalogProvider";
import { useCartStore } from "@/lib/store";
import { priceLines } from "@/lib/pricing";
import { useShopSettings } from "@/components/CatalogProvider";
import { formatAed } from "@/lib/format";
import { btnGhost, btnPrimary, fieldClass } from "@/lib/styles";
import type { Locale, OrderRecord, PaymentMethod } from "@/lib/types";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

export function CartDrawer() {
  const t = useTranslations("cart");
  const open = useCartStore((state) => state.cartOpen);
  const closeCart = useCartStore((state) => state.closeCart);
  const [mounted, setMounted] = useState(false);
  const [present, setPresent] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, closeCart]);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const frame = window.requestAnimationFrame(() => setPresent(true));
      return () => window.cancelAnimationFrame(frame);
    }
    setPresent(false);
    const timer = window.setTimeout(() => setMounted(false), 340);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className={`drawer-backdrop absolute inset-0 bg-ink/45 ${present ? "is-open" : ""}`}
        aria-label={t("close")}
        onClick={closeCart}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`drawer-panel absolute inset-x-0 bottom-0 flex h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-card md:inset-y-0 md:end-0 md:start-auto md:h-full md:max-w-md md:rounded-none ${present ? "is-open" : ""}`}
      >
        <div className="mx-auto mt-2 h-1.5 w-12 shrink-0 rounded-full bg-line md:hidden" aria-hidden="true" />
        <div className="flex min-h-0 flex-1 flex-col">
          <CartPanel />
        </div>
      </div>
    </div>
  );
}

export function MobileCartBar() {
  const t = useTranslations("nav");
  const locale = useLocale() as Locale;
  const open = useCartStore((state) => state.cartOpen);
  const openCart = useCartStore((state) => state.openCart);
  const hydrated = useCartStore((state) => state.hydrated);
  const items = useCartStore((state) => state.items);
  const catalog = useCatalog();
  const priced = hydrated ? priceLines(catalog, items).filter((line) => line != null) : [];
  const count = priced.reduce((sum, line) => sum + (line?.quantity ?? 0), 0);
  const total = priced.reduce((sum, line) => sum + (line?.total ?? 0), 0);
  if (!hydrated || count === 0 || open) return null;
  return (
    <>
      <div className="h-[4.75rem] md:hidden" aria-hidden="true" />
      <div className="mobile-bar fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-3 pt-3 shadow-[0_-12px_40px_-24px_rgba(15,23,42,0.45)] backdrop-blur-md md:hidden">
        <button type="button" onClick={openCart} className={`${btnPrimary} w-full`}>
          {t("cart")} · {count} · {formatAed(total, locale)}
        </button>
      </div>
    </>
  );
}

function CartPanel() {
  const t = useTranslations("cart");
  const errors = useTranslations("errors");
  const locale = useLocale() as Locale;
  const catalog = useCatalog();
  const items = useCartStore((state) => state.items);
  const zoneId = useCartStore((state) => state.zoneId);
  const setZone = useCartStore((state) => state.setZone);
  const customerName = useCartStore((state) => state.customerName);
  const customerPhone = useCartStore((state) => state.customerPhone);
  const address = useCartStore((state) => state.address);
  const setCustomer = useCartStore((state) => state.setCustomer);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeLine = useCartStore((state) => state.removeLine);
  const clearCart = useCartStore((state) => state.clearCart);
  const closeCart = useCartStore((state) => state.closeCart);
  const rememberOrder = useCartStore((state) => state.rememberOrder);
  const [notes, setNotes] = useState("");
  const [method, setMethod] = useState<PaymentMethod>(publishableKey ? "stripe" : "cod");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [soldName, setSoldName] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  const shop = useShopSettings();
  const priced = useMemo(() => priceLines(catalog, items).filter((line) => line != null), [catalog, items]);
  const subtotal = priced.reduce((sum, line) => sum + (line?.total ?? 0), 0);
  const zone = shop.delivery_zones.find((entry) => entry.id === zoneId) ?? shop.delivery_zones[0] ?? { id: zoneId, name_en: zoneId, name_ar: zoneId, fee_aed: 0 };
  const total = subtotal + zone.fee_aed;

  async function submit() {
    setPending(true);
    setError(null);
    const result = await placeOrder({
      lines: items,
      customerName,
      customerPhone,
      zoneId,
      address,
      notes,
      paymentMethod: method,
    });
    setPending(false);
    if (!result.ok) {
      setSoldName(
        result.error === "soldout" && "name_en" in result
          ? locale === "ar"
            ? result.name_ar ?? null
            : result.name_en ?? null
          : null,
      );
      setError(result.error);
      return;
    }
    if (result.clientSecret) {
      setOrder(result.order);
      setClientSecret(result.clientSecret);
      return;
    }
    rememberOrder(result.order);
    clearCart();
    setOrder(result.order);
  }

  if (order && !clientSecret) {
    return (
      <div className="flex h-full flex-col p-5">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{t("confirmed")}</p>
        <h2 className="mt-3 text-4xl font-semibold tracking-tight text-ink">{order.order_number}</h2>
        <p className="mt-3 text-mute">{t("confirmedBody")}</p>
        <p className="mt-6 text-2xl font-semibold">{formatAed(order.total_aed, locale)}</p>
        <button type="button" className={`${btnPrimary} mt-auto`} onClick={closeCart}>
          {t("close")}
        </button>
      </div>
    );
  }

  if (order && clientSecret && stripePromise) {
    return (
      <Elements stripe={stripePromise} options={{ clientSecret, appearance: { variables: { colorPrimary: "#F97316", borderRadius: "12px" } } }}>
        <StripeStep
          order={order}
          onPaid={(paid) => {
            if (paid) rememberOrder(paid);
            clearCart();
            setClientSecret(null);
            if (paid) setOrder(paid);
          }}
          onClose={closeCart}
        />
      </Elements>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <button type="button" onClick={closeCart} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-mute">
          {t("close")}
        </button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {priced.length === 0 ? (
          <p className="text-sm leading-6 text-mute">{t("empty")}</p>
        ) : (
          priced.map((line) =>
            line ? (
              <div key={line.line.lineId} className="rounded-2xl border border-line p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{locale === "ar" ? line.item.name_ar : line.item.name_en}</p>
                    <p className="text-xs text-mute">
                      {[
                        line.portion ? (locale === "ar" ? line.portion.label_ar : line.portion.label_en) : null,
                        line.line.spice,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">{formatAed(line.total, locale)}</p>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button type="button" className={qty} aria-label={t("decrease")} onClick={() => setQuantity(line.line.lineId, line.quantity - 1)}>
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">{line.quantity}</span>
                  <button type="button" className={qty} aria-label={t("increase")} onClick={() => setQuantity(line.line.lineId, line.quantity + 1)}>
                    +
                  </button>
                  <button type="button" className="ms-auto text-xs font-semibold text-mute" onClick={() => removeLine(line.line.lineId)}>
                    {t("remove")}
                  </button>
                </div>
              </div>
            ) : null,
          )
        )}
        {priced.length > 0 ? (
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <label className="block text-sm font-medium">
              {t("zone")}
              <select className={`${fieldClass} mt-1`} value={zoneId} onChange={(event) => setZone(event.target.value)}>
                {shop.delivery_zones.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {(locale === "ar" ? entry.name_ar : entry.name_en) + " · " + formatAed(entry.fee_aed, locale)}
                  </option>
                ))}
              </select>
            </label>
            <input className={fieldClass} placeholder={t("name")} autoComplete="name" value={customerName} onChange={(event) => setCustomer({ customerName: event.target.value })} required />
            <input className={fieldClass} placeholder={t("phone")} autoComplete="tel" inputMode="tel" value={customerPhone} onChange={(event) => setCustomer({ customerPhone: event.target.value })} required />
            <textarea className={`${fieldClass} min-h-20`} placeholder={t("address")} autoComplete="street-address" value={address} onChange={(event) => setCustomer({ address: event.target.value })} required />
            <textarea className={`${fieldClass} min-h-16`} placeholder={t("notes")} value={notes} maxLength={400} onChange={(event) => setNotes(event.target.value)} />
            <fieldset>
              <legend className="mb-2 text-sm font-medium">{t("payment")}</legend>
              <div className="grid grid-cols-2 gap-2">
                <PayChoice active={method === "cod"} onClick={() => setMethod("cod")}>
                  {t("cod")}
                </PayChoice>
                <PayChoice active={method === "stripe"} onClick={() => setMethod("stripe")} disabled={!publishableKey}>
                  {t("card")}
                </PayChoice>
              </div>
              {!publishableKey ? <p className="mt-2 text-xs text-mute">{t("stripeMissing")}</p> : null}
            </fieldset>
            <Totals subtotal={subtotal} fee={zone.fee_aed} total={total} locale={locale} />
            {error ? (
              <p className="rounded-xl bg-saffron-tint px-3 py-2 text-sm text-ink">
                {errors(error as "generic")}
                {soldName ? `: ${soldName}` : ""}
              </p>
            ) : null}
            <button type="submit" className={`${btnPrimary} w-full`} disabled={pending}>
              {pending ? t("processing") : method === "cod" ? t("placeCod") : t("placeCard")}
            </button>
          </form>
        ) : (
          <button type="button" className={btnGhost} onClick={closeCart}>
            {t("browse")}
          </button>
        )}
      </div>
    </div>
  );
}

function StripeStep({
  order,
  onPaid,
  onClose,
}: {
  order: OrderRecord;
  onPaid: (order: OrderRecord | null) => void;
  onClose: () => void;
}) {
  const t = useTranslations("cart");
  const errors = useTranslations("errors");
  const stripe = useStripe();
  const elements = useElements();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="flex h-full flex-col gap-4 p-5"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!stripe || !elements) return;
        setPending(true);
        const result = await stripe.confirmPayment({ elements, redirect: "if_required" });
        if (result.error || !result.paymentIntent) {
          setError("unpaid");
          setPending(false);
          return;
        }
        const saved = await finalizeStripePayment(order.order_number, result.paymentIntent.id);
        setPending(false);
        if (!saved.ok) {
          setError(saved.error);
          return;
        }
        onPaid(saved.order);
      }}
    >
      <h2 className="text-lg font-semibold">{order.order_number}</h2>
      <PaymentElement />
      {error ? <p className="text-sm text-ink">{errors(error as "generic")}</p> : null}
      <button className={`${btnPrimary} mt-auto`} disabled={pending || !stripe}>
        {pending ? t("processing") : t("pay")}
      </button>
      <button type="button" className={btnGhost} onClick={onClose}>
        {t("close")}
      </button>
    </form>
  );
}

function Totals({ subtotal, fee, total, locale }: { subtotal: number; fee: number; total: number; locale: string }) {
  const t = useTranslations("cart");
  return (
    <dl className="space-y-2 rounded-2xl bg-mist p-3 text-sm">
      <div className="flex justify-between"><dt>{t("subtotal")}</dt><dd>{formatAed(subtotal, locale)}</dd></div>
      <div className="flex justify-between"><dt>{t("delivery")}</dt><dd>{formatAed(fee, locale)}</dd></div>
      <div className="flex justify-between text-base font-semibold"><dt>{t("total")}</dt><dd>{formatAed(total, locale)}</dd></div>
    </dl>
  );
}

function PayChoice({ active, children, onClick, disabled }: { active: boolean; children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-2xl border px-3 py-3 text-sm font-semibold ${active ? "border-saffron bg-saffron-tint text-ink" : "border-line text-ink"} disabled:opacity-40`}
    >
      {children}
    </button>
  );
}

const qty = "inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-lg";

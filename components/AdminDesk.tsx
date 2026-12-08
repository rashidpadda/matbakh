"use client";

import { Spinner } from "@/components/ui/Spinner";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { deleteDish, saveBranchSettings, saveDish, saveOfferList, savePeopleDeals, setAdminOrderStatus, setDishAvailability, setDishPrice, uploadDishImage } from "@/app/actions/admin";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { formatAed, formatWhen, isTodayInDubai } from "@/lib/format";
import { scalePortions } from "@/lib/pricing";
import { boardPortions } from "@/lib/persons";
import { whatsappLink } from "@/lib/whatsapp";
import { Icon, type IconName } from "@/components/Icons";
import { AdminSiteSettings } from "@/components/AdminSiteSettings";
import { AdminTextEditor } from "@/components/AdminTextEditor";
import { AdminCategories } from "@/components/AdminCategories";
import type { TextOverrides } from "@/lib/text-overrides";
import { btnGhost, btnPrimary, fieldClass } from "@/lib/styles";
import type { PersonDeal } from "@/lib/catering";
import type { BranchSettings, Category, Locale, MenuItem, Offer, OrderRecord, OrderStatus, SiteSettings } from "@/lib/types";

const tabs = ["menu", "offers", "orders", "settings", "site", "text"] as const;
type Tab = (typeof tabs)[number];
const tagOptions = ["bestseller", "chicken", "mutton", "spicy"] as const;
const orderStatuses: OrderStatus[] = ["new", "preparing", "out_for_delivery", "delivered", "cancelled"];

const blankDish = {
  id: "",
  name_en: "",
  name_ar: "",
  description_en: "",
  description_ar: "",
  category_id: "",
  image_url: null as string | null,
  base_price_aed: 10,
  is_deg_or_catering: false,
  serves_pax: "1 person",
  serves_pax_ar: "شخص واحد",
  is_available: true,
  tags: [] as string[],
  previousTags: [] as string[],
};

export function AdminDesk({
  initialItems,
  initialOrders,
  initialOffers,
  initialBranch,
  initialDeals,
  initialSite,
  siteUrl,
  initialCategories,
  baseText,
  initialText,
  mode,
}: {
  initialItems: MenuItem[];
  initialOrders: OrderRecord[];
  initialOffers: Offer[];
  initialBranch: BranchSettings;
  initialDeals: PersonDeal[];
  initialSite: SiteSettings;
  siteUrl: string;
  initialCategories: Category[];
  baseText: { en: Record<string, string>; ar: Record<string, string> };
  initialText: TextOverrides;
  mode: "session" | "service" | "file";
}) {
  const locale = useLocale() as Locale;
  const ar = locale === "ar";
  const tx = (en: string, arabic: string) => (ar ? arabic : en);
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("menu");
  const [items, setItems] = useState(initialItems);
  const [orders, setOrders] = useState(initialOrders);
  const [offers, setOffers] = useState(initialOffers);
  const [branch, setBranch] = useState(initialBranch);
  const [deals, setDeals] = useState(initialDeals);
  const [categories, setCategories] = useState(initialCategories);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<typeof blankDish | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const keptDishes = useRef<MenuItem[]>([]);
  const stockEdits = useRef<Map<string, boolean>>(new Map());
  const priceEdits = useRef<Map<string, number>>(new Map());
  const [offerEdit, setOfferEdit] = useState<Offer | null>(null);
  const [query, setQuery] = useState("");
  const [dishQuery, setDishQuery] = useState("");
  const [stockFilter, setStockFilter] = useState<"all" | "in" | "out">("all");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState<{ kind: "dish" | "offer"; id: string; name: string; altName: string } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    const incoming = new Set(initialItems.map((item) => item.id));
    const extra = keptDishes.current.filter((item) => !incoming.has(item.id));
    const merged = initialItems.map((item) => {
      let next = item;
      if (priceEdits.current.has(item.id)) {
        const price = priceEdits.current.get(item.id)!;
        if (item.base_price_aed === price) priceEdits.current.delete(item.id);
        else next = scalePortions(item, price);
      }
      if (stockEdits.current.has(item.id)) {
        const available = stockEdits.current.get(item.id)!;
        if (next.is_available === available) stockEdits.current.delete(item.id);
        else next = { ...next, is_available: available };
      }
      return next;
    });
    setItems(extra.length ? [...extra, ...merged] : merged);
  }, [initialItems]);
  useEffect(() => setOrders(initialOrders), [initialOrders]);
  useEffect(() => setOffers(initialOffers), [initialOffers]);
  useEffect(() => setBranch(initialBranch), [initialBranch]);
  useEffect(() => setDeals(initialDeals), [initialDeals]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const timer = window.setInterval(() => void refreshOrders(), 8000);
    const supabase = createBrowserSupabase();
    if (!supabase) return () => window.clearInterval(timer);
    const channel = supabase
      .channel("admin-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => void refreshOrders())
      .subscribe();
    return () => {
      window.clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, []);

  async function refreshOrders() {
    const response = await fetch("/api/orders", { cache: "no-store" });
    if (!response.ok) return;
    const body = (await response.json()) as { orders: OrderRecord[] };
    setOrders(body.orders);
  }

  const soldOut = items.filter((item) => !item.is_available).length;
  const visibleItems = items.filter((item) => {
    if (stockFilter === "in" && !item.is_available) return false;
    if (stockFilter === "out" && item.is_available) return false;
    const haystack = `${item.name_en} ${item.name_ar}`.toLowerCase();
    return haystack.includes(dishQuery.trim().toLowerCase());
  });
  const newOrders = orders.filter((order) => order.order_status === "new").length;
  const today = orders.filter((order) => isTodayInDubai(order.created_at) && order.order_status !== "cancelled");
  const revenue = today.filter((order) => order.payment_method === "cod" || order.payment_status === "paid").reduce((sum, order) => sum + order.total_aed, 0);
  const visibleOrders = orders.filter((order) => {
    if (statusFilter !== "all" && order.order_status !== statusFilter) return false;
    const haystack = `${order.order_number} ${order.customer_name} ${order.customer_phone} ${order.delivery_area}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  async function toggle(item: MenuItem) {
    const next = !item.is_available;
    const name = ar ? item.name_ar : item.name_en;
    stockEdits.current.set(item.id, next);
    setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, is_available: next } : entry)));
    const result = await setDishAvailability(item.id, next);
    if (!result.ok) {
      stockEdits.current.delete(item.id);
      setItems((current) => current.map((entry) => (entry.id === item.id ? item : entry)));
      setNotice(tx("Stock could not be updated. Try again.", "تعذر تحديث المخزون. حاول مرة أخرى."));
      return;
    }
    setNotice(next ? tx(`${name} is back in stock.`, `${name} متوفر الآن.`) : tx(`${name} is sold out.`, `${name} نفد.`));
    router.refresh();
  }

  async function savePrice(item: MenuItem, value: string) {
    const price = Number(value);
    const result = await setDishPrice(item.id, price);
    if (!result.ok) {
      setNotice(dishError(result.error, tx));
      return;
    }
    priceEdits.current.set(item.id, price);
    setItems((current) => current.map((entry) => (entry.id === item.id ? scalePortions(entry, price) : entry)));
    setNotice(tx("Price updated.", "تم تحديث السعر."));
    router.refresh();
  }

  async function runConfirm() {
    if (!confirming || confirmBusy) return;
    setConfirmBusy(true);
    if (confirming.kind === "dish") {
      const result = await deleteDish(confirming.id);
      if (!result.ok) {
        setConfirmBusy(false);
        setNotice(tx("This dish could not be removed. Try again.", "تعذر حذف هذا الطبق. حاول مرة أخرى."));
        return;
      }
      keptDishes.current = keptDishes.current.filter((entry) => entry.id !== confirming.id);
      setItems((current) => current.filter((entry) => entry.id !== confirming.id));
      setNotice(tx(`${confirming.name} was removed from the menu.`, `تم حذف ${confirming.name} من القائمة.`));
      router.refresh();
    } else {
      const result = await submitOffers(offers.filter((entry) => entry.id !== confirming.id));
      if (!result.ok) {
        setConfirmBusy(false);
        return;
      }
      setNotice(tx(`${confirming.name} was removed.`, `تم حذف ${confirming.name}.`));
    }
    setConfirmBusy(false);
    setConfirming(null);
  }

  async function submitDish(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setPending(true);
    let imageUrl = editing.image_url;
    if (file) {
      const body = new FormData();
      body.set("file", file);
      const uploaded = await uploadDishImage(body);
      if (!uploaded.ok) {
        setPending(false);
        setNotice(uploaded.error);
        return;
      }
      imageUrl = uploaded.url;
    }
    const result = await saveDish({
      ...editing,
      id: editing.id || undefined,
      image_url: imageUrl,
      takenSlugs: items.map((item) => item.slug),
    });
    setPending(false);
    if (!result.ok) {
      const message = dishError(result.error, tx);
      setFormError(message);
      setNotice(message);
      return;
    }
    if (result.ok && "item" in result) {
      const saved = result.item;
      keptDishes.current = [saved, ...keptDishes.current.filter((entry) => entry.id !== saved.id)];
      setItems((current) => [saved, ...current.filter((entry) => entry.id !== saved.id)]);
      setDishQuery("");
      setStockFilter("all");
    }
    setFormError(null);
    setNotice(tx("Saved", "تم الحفظ"));
    setEditing(null);
    setFile(null);
    router.refresh();
  }

  async function submitOffers(next: Offer[]) {
    const result = await saveOfferList(next);
    setNotice(result.ok ? tx("Saved", "تم الحفظ") : "error" in result ? result.error : "save");
    if (result.ok) {
      setOffers(next);
      setOfferEdit(null);
      router.refresh();
    }
    return result;
  }

  return (
    <div className="mx-auto max-w-6xl px-3 py-4 md:px-4 md:py-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink md:text-3xl">{tx("Restaurant desk", "مكتب المطعم")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-mute">
            {mode === "file"
              ? tx("Saving on this computer until this kitchen’s branch is in Supabase.", "الحفظ على هذا الجهاز إلى أن يُضاف فرع المطبخ في Supabase.")
              : tx("Changes go to Supabase and refresh the live site.", "التعديلات تذهب إلى Supabase وتظهر في الموقع.")}
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label={tx("Orders today", "طلبات اليوم")} value={String(today.length)} onClick={() => setTab("orders")} active={tab === "orders"} />
        <Stat label={tx("Revenue today", "إيراد اليوم")} value={formatAed(revenue, locale)} />
        <Stat
          label={tx("In stock", "متوفر")}
          value={String(items.length - soldOut)}
          onClick={() => { setTab("menu"); setStockFilter(stockFilter === "in" ? "all" : "in"); }}
          active={tab === "menu" && stockFilter === "in"}
        />
        <Stat
          label={tx("Sold out", "نفد")}
          value={String(soldOut)}
          onClick={() => { setTab("menu"); setStockFilter(stockFilter === "out" ? "all" : "out"); }}
          active={tab === "menu" && stockFilter === "out"}
        />
      </div>
      <div className="chip-row sticky top-14 z-20 -mx-3 mt-4 flex gap-2 overflow-x-auto border-b border-line bg-mist/95 px-3 py-2 backdrop-blur md:top-16 md:mx-0 md:rounded-2xl md:border md:px-2">
        {tabs.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold ${tab === key ? "bg-ink text-white" : "bg-white text-ink"}`}
          >
            <Icon name={tabIcon(key)} className="h-4 w-4" />
            {label(key, ar)}
            {key === "orders" && newOrders > 0 ? <span className={`rounded-full px-1.5 text-xs ${tab === key ? "bg-white/20" : "bg-saffron text-white"}`}>{newOrders}</span> : null}
            {key === "menu" && soldOut > 0 ? <span className={`rounded-full px-1.5 text-xs ${tab === key ? "bg-white/20" : "bg-saffron-tint text-saffron-hover"}`}>{soldOut}</span> : null}
          </button>
        ))}
      </div>
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-8" role="status" aria-live="polite">
        {notice ? (
          <p key={notice} className="toast pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white shadow-card">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/15" aria-hidden="true">
              <Icon name="check" className="h-3.5 w-3.5" />
            </span>
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="ms-1 rounded-full px-2 text-white/60 hover:text-white" aria-label={tx("Dismiss", "إغلاق")}>
              ×
            </button>
          </p>
        ) : null}
      </div>

      {tab === "menu" ? (
        <AdminCategories key={JSON.stringify(categories)} categories={categories} items={items} ar={ar} onSaved={setCategories} onNotice={setNotice} />
      ) : null}

      {tab === "menu" ? (
        <section className="mt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <span className="relative block sm:max-w-xs sm:flex-1">
              <Icon name="search" className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
              <input
                className={`${fieldClass} [padding-inline-start:2.75rem]`}
                value={dishQuery}
                onChange={(event) => setDishQuery(event.target.value)}
                placeholder={tx("Search a dish", "ابحث عن طبق")}
              />
            </span>
            <div className="chip-row flex gap-2 overflow-x-auto">
              {(["all", "in", "out"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStockFilter(key)}
                  className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${stockFilter === key ? "bg-saffron text-white" : "border border-line bg-white text-ink"}`}
                >
                  {key === "all" ? tx("All", "الكل") : key === "in" ? tx("In stock", "متوفر") : tx("Sold out", "نفد")}
                  <span className="ms-1.5 text-xs opacity-80">{key === "all" ? items.length : key === "in" ? items.length - soldOut : soldOut}</span>
                </button>
              ))}
            </div>
            <button type="button" className={`${btnPrimary} sm:ms-auto`} onClick={() => { setFile(null); setFormError(null); setEditing({ ...blankDish, category_id: categories[0]?.id ?? "" }); }}>
              <Icon name="plus" className="h-4 w-4" />
              {tx("Add dish", "أضف طبقاً")}
            </button>
          </div>
          {visibleItems.length === 0 ? <p className="mt-6 text-sm text-mute">{tx("No dishes match.", "لا توجد أطباق.")}</p> : null}
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {visibleItems.map((item) => {
              const board = [...new Set(boardPortions(item).map((portion) => portion.price_aed))];
              const category = categories.find((entry) => entry.id === item.category_id);
              return (
                <article key={item.id} className={`overflow-hidden rounded-2xl border bg-white ${item.is_available ? "border-line" : "border-[#f3c1c1]"}`}>
                  <div className="flex gap-3 p-3">
                    <div className={`h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-[#f4f1ec] ${item.is_available ? "" : "opacity-50 grayscale"}`}>
                      {item.image_url ? <img src={item.image_url} alt="" className="h-full w-full object-cover" /> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className={`truncate font-semibold ${item.is_available ? "text-ink" : "text-mute line-through"}`}>{ar ? item.name_ar : item.name_en}</p>
                          <p className="truncate text-xs text-mute" lang={ar ? "en" : "ar"}>{ar ? item.name_en : item.name_ar}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.is_available}
                          onClick={() => void toggle(item)}
                          className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-2.5 text-xs font-semibold ${item.is_available ? "bg-emerald-50 text-emerald-800" : "bg-[#fff1f0] text-[#e31c23]"}`}
                        >
                          <span className={`relative h-5 w-9 rounded-full ${item.is_available ? "bg-emerald-600" : "bg-[#e31c23]"}`} aria-hidden>
                            <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${item.is_available ? "start-4" : "start-0.5"}`} />
                          </span>
                          {item.is_available ? tx("In stock", "متوفر") : tx("Sold out", "نفد")}
                        </button>
                      </div>
                      <p className="mt-1 truncate text-xs text-mute">{category ? (ar ? category.name_ar : category.name_en) : item.serves_pax}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(board.length ? board : [item.base_price_aed]).map((price) => (
                          <span key={price} className="rounded-full bg-mist px-2 py-0.5 text-xs font-semibold text-ink">{formatAed(price, locale)}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-end gap-2 border-t border-line px-3 py-3">
                    <label className="text-xs font-semibold text-mute">
                      AED
                      <input key={`${item.id}-${item.base_price_aed}`} id={`price-${item.id}`} className={`${fieldClass} mt-1 w-24`} defaultValue={item.base_price_aed} inputMode="decimal" />
                    </label>
                    <button type="button" className={`${btnPrimary} min-h-11 px-4`} onClick={() => void savePrice(item, (document.getElementById(`price-${item.id}`) as HTMLInputElement).value)}>
                      <Icon name="check" className="h-4 w-4" />
                      {tx("Save", "حفظ")}
                    </button>
                    <button
                      type="button"
                      className={`${btnGhost} min-h-11 px-4`}
                      onClick={() => {
                        setFile(null);
                        setFormError(null);
                        setEditing({
                          id: item.id,
                          name_en: item.name_en,
                          name_ar: item.name_ar,
                          description_en: item.description_en,
                          description_ar: item.description_ar,
                          category_id: item.category_id,
                          image_url: item.image_url,
                          base_price_aed: item.base_price_aed,
                          is_deg_or_catering: item.is_deg_or_catering,
                          serves_pax: item.serves_pax,
                          serves_pax_ar: item.serves_pax_ar,
                          is_available: item.is_available,
                          tags: item.tags.filter((tag) => tagOptions.includes(tag as (typeof tagOptions)[number])),
                          previousTags: item.tags,
                        });
                      }}
                    >
                      <Icon name="pencil" className="h-4 w-4" />
                      {tx("Edit", "تعديل")}
                    </button>
                    <button
                      type="button"
                      className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-[#e31c23]"
                      onClick={() => setConfirming({ kind: "dish", id: item.id, name: ar ? item.name_ar : item.name_en, altName: ar ? item.name_en : item.name_ar })}
                    >
                      <Icon name="trash" className="h-4 w-4" />
                      {tx("Delete", "حذف")}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {tab === "offers" ? (
        <section className="mt-5 space-y-3">
          <button
            type="button"
            className={btnPrimary}
            onClick={() =>
              setOfferEdit({
                id: "",
                title_en: "",
                title_ar: "",
                subtitle_en: "",
                subtitle_ar: "",
                badge_en: "",
                badge_ar: "",
                original_price_aed: null,
                offer_price_aed: null,
                image_url: null,
                cta_type: "whatsapp",
                menu_item_id: null,
                whatsapp_text_en: "",
                whatsapp_text_ar: "",
                is_active: true,
                sort_order: offers.length,
              })
            }
          >
            <Icon name="plus" className="h-4 w-4" />
            {tx("Add offer", "أضف عرضاً")}
          </button>
          {offers.length === 0 ? <p className="text-sm text-mute">{tx("No offers yet.", "لا توجد عروض.")}</p> : null}
          {offers.map((offer) => (
            <article key={offer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
              <div className="min-w-0">
                <p className="font-semibold">{ar ? offer.title_ar : offer.title_en}</p>
                <p className="mt-1 text-xs text-mute">
                  {offer.is_active ? tx("Active", "ظاهر") : tx("Hidden", "مخفي")} · {offer.cta_type === "cart" ? tx("Cart", "السلة") : "WhatsApp"}
                  {offer.offer_price_aed != null ? ` · ${formatAed(offer.offer_price_aed, locale)}` : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" className={`${btnGhost} min-h-11 px-4`} onClick={() => setOfferEdit(offer)}>
                  <Icon name="pencil" className="h-4 w-4" />
                  {tx("Edit", "تعديل")}
                </button>
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-[#e31c23]"
                  onClick={() => setConfirming({ kind: "offer", id: offer.id, name: ar ? offer.title_ar : offer.title_en, altName: ar ? offer.title_en : offer.title_ar })}
                >
                  <Icon name="trash" className="h-4 w-4" />
                  {tx("Delete", "حذف")}
                </button>
              </div>
            </article>
          ))}
        </section>
      ) : null}

      {tab === "orders" ? (
        <section className="mt-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Stat label={tx("Orders today", "طلبات اليوم")} value={String(today.length)} />
            <Stat label={tx("Revenue today", "إيراد اليوم")} value={formatAed(revenue, locale)} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <input className={`${fieldClass} max-w-xs`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={tx("Search name, phone, SHJ", "ابحث بالاسم أو الهاتف")} />
            <select className={`${fieldClass} max-w-[12rem]`} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as OrderStatus | "all")}>
              <option value="all">{tx("All statuses", "كل الحالات")}</option>
              {orderStatuses.map((status) => (
                <option key={status} value={status}>{statusLabel(status, ar)}</option>
              ))}
            </select>
          </div>
          <div className="mt-4 space-y-3">
            {visibleOrders.length === 0 ? <p className="text-sm text-mute">{tx("No matching orders.", "لا توجد طلبات.")}</p> : null}
            {visibleOrders.map((order) => (
              <article key={order.id} className="rounded-2xl border border-line bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{order.order_number}</p>
                    <p className="text-sm">{order.customer_name}</p>
                    <p className="text-xs text-mute">{formatWhen(order.created_at, locale)} · {order.payment_method === "cod" ? tx("Cash", "كاش") : "Stripe"} · {formatAed(order.total_aed, locale)}</p>
                  </div>
                  <select
                    className={`${fieldClass} max-w-[12rem]`}
                    value={order.order_status}
                    onChange={async (event) => {
                      const status = event.target.value as OrderStatus;
                      const result = await setAdminOrderStatus(order.id, status);
                      if (result.ok) setOrders((current) => current.map((entry) => (entry.id === order.id ? result.order : entry)));
                      else setNotice(result.error);
                    }}
                  >
                    {orderStatuses.map((status) => (
                      <option key={status} value={status}>{statusLabel(status, ar)}</option>
                    ))}
                  </select>
                </div>
                <p className="mt-2 text-sm text-mute">{[order.delivery_area, order.delivery_address].filter(Boolean).join(" · ")}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a className={`${btnGhost} min-h-11 px-4`} href={`tel:+${order.customer_phone.replace(/\D/g, "")}`}>{tx("Call", "اتصال")}</a>
                  <a className={`${btnPrimary} min-h-11 px-4`} href={whatsappLink(`${order.order_number}`, order.customer_phone)} target="_blank" rel="noreferrer">WhatsApp</a>
                </div>
                <ul className="mt-3 space-y-1 text-sm">
                  {order.items.map((line, index) => (
                    <li key={`${order.id}-${index}`}>
                      {ar ? line.name_ar : line.name_en}
                      {line.portion_label_en ? ` · ${ar ? line.portion_label_ar : line.portion_label_en}` : ""}
                      {line.spice ? ` · ${line.spice}` : ""} × {line.quantity}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {tab === "settings" ? (
        <form
          className="mt-5 space-y-3 rounded-2xl border border-line bg-white p-4"
          onSubmit={async (event) => {
            event.preventDefault();
            const result = await saveBranchSettings(branch);
            setNotice(
              result.ok
                ? tx("Saved", "تم الحفظ")
                : tx(
                    "Not saved. Check the names (2+ letters), the address (8+ letters), the WhatsApp number, and that every area has a name and a fee from 0 to 200.",
                    "لم يُحفظ. تحقق من الاسم (حرفان على الأقل) والعنوان (٨ أحرف على الأقل) ورقم واتساب، وأن لكل منطقة اسماً ورسوماً من ٠ إلى ٢٠٠.",
                  ),
            );
            if (result.ok) router.refresh();
          }}
        >
          <Field label={tx("Name (English)", "الاسم بالإنجليزية")} value={branch.name_en} onChange={(value) => setBranch({ ...branch, name_en: value })} />
          <Field label={tx("Name (Arabic)", "الاسم بالعربية")} value={branch.name_ar} onChange={(value) => setBranch({ ...branch, name_ar: value })} />
          <Field label="WhatsApp" value={branch.whatsapp_number} onChange={(value) => setBranch({ ...branch, whatsapp_number: value })} />
          <Field label={tx("Address (English)", "العنوان بالإنجليزية")} value={branch.address_en} onChange={(value) => setBranch({ ...branch, address_en: value })} />
          <Field label={tx("Address (Arabic)", "العنوان بالعربية")} value={branch.address_ar} onChange={(value) => setBranch({ ...branch, address_ar: value })} />
          <h3 className="pt-2 text-base font-semibold text-ink">{tx("Delivery areas", "مناطق التوصيل")}</h3>
          <p className="text-sm text-mute">{tx("Area names and fees shown to customers. Keep at least one.", "أسماء المناطق والرسوم التي يراها العملاء. أبقِ منطقة واحدة على الأقل.")}</p>
          {branch.delivery_zones.map((zone, index) => (
            <div key={index} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_1fr_7rem_auto]">
              <input className={fieldClass} aria-label={tx("Area (English)", "المنطقة بالإنجليزية")} placeholder={tx("Area (English)", "المنطقة بالإنجليزية")} value={zone.name_en} onChange={(event) => setBranch({ ...branch, delivery_zones: branch.delivery_zones.map((entry, entryIndex) => (entryIndex === index ? { ...entry, name_en: event.target.value } : entry)) })} />
              <input className={fieldClass} dir="rtl" aria-label={tx("Area (Arabic)", "المنطقة بالعربية")} placeholder={tx("Area (Arabic)", "المنطقة بالعربية")} value={zone.name_ar} onChange={(event) => setBranch({ ...branch, delivery_zones: branch.delivery_zones.map((entry, entryIndex) => (entryIndex === index ? { ...entry, name_ar: event.target.value } : entry)) })} />
              <input className={fieldClass} inputMode="decimal" aria-label={tx("Fee (AED)", "الرسوم بالدرهم")} placeholder={tx("Fee (AED)", "الرسوم")} value={String(zone.fee_aed)} onChange={(event) => setBranch({ ...branch, delivery_zones: branch.delivery_zones.map((entry, entryIndex) => (entryIndex === index ? { ...entry, fee_aed: event.target.value as unknown as number } : entry)) })} />
              <button type="button" className={`${btnGhost} min-h-11 px-3 text-xs text-[#e31c23]`} disabled={branch.delivery_zones.length === 1} onClick={() => setBranch({ ...branch, delivery_zones: branch.delivery_zones.filter((_, entryIndex) => entryIndex !== index) })}>
                {tx("Remove", "حذف")}
              </button>
            </div>
          ))}
          <button type="button" className={btnGhost} onClick={() => setBranch({ ...branch, delivery_zones: [...branch.delivery_zones, { id: "", name_en: "", name_ar: "", fee_aed: 0 }] })}>
            {tx("Add area", "إضافة منطقة")}
          </button>
          <button className={btnPrimary} type="submit">{tx("Save settings", "حفظ الإعدادات")}</button>
        </form>
      ) : null}

      {tab === "settings" ? (
        <form
          className="mt-5 space-y-3 rounded-2xl border border-line bg-white p-4"
          onSubmit={async (event) => {
            event.preventDefault();
            const result = await savePeopleDeals(deals);
            setNotice(result.ok ? tx("People prices saved. The menu uses these now.", "تم حفظ أسعار الأشخاص. القائمة تستخدمها الآن.") : tx("People prices could not be saved.", "تعذر حفظ أسعار الأشخاص."));
            if (result.ok) router.refresh();
          }}
        >
          <h2 className="text-lg font-semibold text-ink">{tx("People prices", "أسعار الأشخاص")}</h2>
          <p className="text-sm text-mute">
            {tx(
              "Biryani and pulao for 2, 4, 6, and 10 people, with water, a cold drink, and the decorated thali. Harees, zarda, and iftar follow the dish price on the menu.",
              "برياني وبلاو لـ ٢ و٤ و٦ و١٠ أشخاص، مع ماء ومشروب بارد والصينية المزينة. الهريس والزرطة والإفطار تتبع سعر الطبق في القائمة.",
            )}
          </p>
          {deals.map((deal, index) => (
            <div key={deal.id} className="grid gap-3 sm:grid-cols-3">
              <p className="self-end text-sm font-semibold">{tx(`${deal.persons} people`, `${deal.persons} أشخاص`)}</p>
              <Field
                label={tx("Weight (kg)", "الوزن (كغ)")}
                value={String(deal.kg)}
                onChange={(value) => setDeals(deals.map((entry, entryIndex) => (entryIndex === index ? { ...entry, kg: Number(value) } : entry)))}
              />
              <Field
                label={tx("Price (AED)", "السعر بالدرهم")}
                value={String(deal.aed)}
                onChange={(value) => setDeals(deals.map((entry, entryIndex) => (entryIndex === index ? { ...entry, aed: Number(value) } : entry)))}
              />
              <div className="flex items-center gap-3 sm:col-span-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
                <img src={deal.image} alt="" className="h-14 w-14 rounded-lg border border-line object-cover" />
                <label className={`${btnGhost} min-h-9 cursor-pointer px-3 text-xs`}>
                  {tx("Change photo", "تغيير الصورة")}
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/*"
                    onChange={async (event) => {
                      const picked = event.target.files?.[0];
                      if (!picked) return;
                      const body = new FormData();
                      body.set("file", picked);
                      const uploaded = await uploadDishImage(body);
                      if (uploaded.ok) setDeals(deals.map((entry, entryIndex) => (entryIndex === index ? { ...entry, image: uploaded.url } : entry)));
                      else setNotice(tx("The photo was not uploaded.", "لم تُرفع الصورة."));
                    }}
                  />
                </label>
                <span className="text-xs text-mute">{tx("Saved with the people prices.", "تُحفظ مع أسعار الأشخاص.")}</span>
              </div>
            </div>
          ))}
          <button className={btnPrimary} type="submit">{tx("Save people prices", "حفظ أسعار الأشخاص")}</button>
        </form>
      ) : null}

      {tab === "text" ? <AdminTextEditor key={JSON.stringify(initialText)} baseEn={baseText.en} baseAr={baseText.ar} initialOverrides={initialText} ar={ar} onNotice={setNotice} /> : null}

      {tab === "site" ? <AdminSiteSettings key={JSON.stringify(initialSite)} initialSite={initialSite} siteUrl={siteUrl} ar={ar} onNotice={setNotice} /> : null}

      {editing ? (
        <Modal title={editing.id ? tx("Edit dish", "تعديل الطبق") : tx("Add dish", "طبق جديد")} closeLabel={tx("Close", "إغلاق")} onClose={() => setEditing(null)}>
          <form className="space-y-3" onSubmit={(event) => void submitDish(event)}>
            <Field label={tx("English name", "الاسم بالإنجليزية")} value={editing.name_en} onChange={(value) => setEditing({ ...editing, name_en: value })} />
            <Field label={tx("Arabic name (optional)", "الاسم بالعربية (اختياري)")} value={editing.name_ar} onChange={(value) => setEditing({ ...editing, name_ar: value })} />
            <p className="-mt-2 text-xs text-mute">{tx("Leave Arabic blank and the English name is used.", "اترك العربية فارغة ليُستخدم الاسم الإنجليزي.")}</p>
            <label className="block text-sm font-medium">{tx("English description", "الوصف بالإنجليزية")}<textarea className={`${fieldClass} mt-1 min-h-20`} value={editing.description_en} onChange={(event) => setEditing({ ...editing, description_en: event.target.value })} /></label>
            <label className="block text-sm font-medium">{tx("Arabic description", "الوصف بالعربية")}<textarea className={`${fieldClass} mt-1 min-h-20`} value={editing.description_ar} onChange={(event) => setEditing({ ...editing, description_ar: event.target.value })} /></label>
            <label className="block text-sm font-medium">
              {tx("Category", "التصنيف")}
              <select className={`${fieldClass} mt-1`} value={editing.category_id} onChange={(event) => setEditing({ ...editing, category_id: event.target.value })}>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{ar ? category.name_ar : category.name_en}</option>
                ))}
              </select>
            </label>
            <Field label={tx("Price (AED)", "السعر بالدرهم")} value={String(editing.base_price_aed)} onChange={(value) => setEditing({ ...editing, base_price_aed: Number(value) })} />
            <Field label={tx("Serves", "يكفي")} value={editing.serves_pax} onChange={(value) => setEditing({ ...editing, serves_pax: value })} />
            <Field label={tx("Serves in Arabic", "يكفي بالعربية")} value={editing.serves_pax_ar} onChange={(value) => setEditing({ ...editing, serves_pax_ar: value })} />
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={editing.is_deg_or_catering} onChange={(event) => setEditing({ ...editing, is_deg_or_catering: event.target.checked })} />
              {tx("Deg / catering inquiry", "قدر أو طلب مناسبات")}
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={editing.is_available} onChange={(event) => setEditing({ ...editing, is_available: event.target.checked })} />
              {tx("In stock", "متوفر")}
            </label>
            <div className="flex flex-wrap gap-3 text-sm">
              {tagOptions.map((tag) => (
                <label key={tag} className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={editing.tags.includes(tag)}
                    onChange={(event) =>
                      setEditing({
                        ...editing,
                        tags: event.target.checked ? [...editing.tags, tag] : editing.tags.filter((entry) => entry !== tag),
                      })
                    }
                  />
                  {tag}
                </label>
              ))}
            </div>
            <label className="block text-sm font-medium">
              {tx("Photo", "الصورة")}
              <input className="mt-1 block w-full text-sm" type="file" accept="image/*" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
            </label>
            {formError ? <p className="rounded-2xl bg-[#fff1f0] px-4 py-3 text-sm font-semibold text-[#e31c23]">{formError}</p> : null}
            <div className="sticky bottom-0 -mx-5 border-t border-line bg-white px-5 py-3">
              <button className={`${btnPrimary} w-full`} disabled={pending} type="submit">{pending ? <Spinner /> : null}{pending ? tx("Saving", "جارٍ الحفظ") : tx("Save dish", "حفظ الطبق")}</button>
            </div>
          </form>
        </Modal>
      ) : null}

      {offerEdit ? (
        <Modal title={tx("Offer", "العرض")} closeLabel={tx("Close", "إغلاق")} onClose={() => setOfferEdit(null)}>
          <form
            className="space-y-3"
            onSubmit={async (event) => {
              event.preventDefault();
              const next = offers.some((offer) => offer.id === offerEdit.id)
                ? offers.map((offer) => (offer.id === offerEdit.id ? offerEdit : offer))
                : [...offers, offerEdit];
              await submitOffers(next);
            }}
          >
            <Field label={tx("English title", "العنوان بالإنجليزية")} value={offerEdit.title_en} onChange={(value) => setOfferEdit({ ...offerEdit, title_en: value })} />
            <Field label={tx("Arabic title", "العنوان بالعربية")} value={offerEdit.title_ar} onChange={(value) => setOfferEdit({ ...offerEdit, title_ar: value })} />
            <Field label={tx("English subtitle", "العنوان الفرعي بالإنجليزية")} value={offerEdit.subtitle_en} onChange={(value) => setOfferEdit({ ...offerEdit, subtitle_en: value })} />
            <Field label={tx("Arabic subtitle", "العنوان الفرعي بالعربية")} value={offerEdit.subtitle_ar} onChange={(value) => setOfferEdit({ ...offerEdit, subtitle_ar: value })} />
            <Field label={tx("Badge", "الشارة")} value={offerEdit.badge_en} onChange={(value) => setOfferEdit({ ...offerEdit, badge_en: value })} />
            <Field label={tx("Arabic badge", "الشارة بالعربية")} value={offerEdit.badge_ar} onChange={(value) => setOfferEdit({ ...offerEdit, badge_ar: value })} />
            <Field label={tx("Original AED", "السعر الأصلي")} value={offerEdit.original_price_aed ?? ""} onChange={(value) => setOfferEdit({ ...offerEdit, original_price_aed: value === "" ? null : Number(value) })} />
            <Field label={tx("Offer AED", "سعر العرض")} value={offerEdit.offer_price_aed ?? ""} onChange={(value) => setOfferEdit({ ...offerEdit, offer_price_aed: value === "" ? null : Number(value) })} />
            <label className="block text-sm font-medium">
              {tx("Button", "الزر")}
              <select className={`${fieldClass} mt-1`} value={offerEdit.cta_type} onChange={(event) => setOfferEdit({ ...offerEdit, cta_type: event.target.value as Offer["cta_type"] })}>
                <option value="whatsapp">WhatsApp</option>
                <option value="cart">{tx("Add to cart", "أضف إلى السلة")}</option>
              </select>
            </label>
            {offerEdit.cta_type === "cart" ? (
              <label className="block text-sm font-medium">
                {tx("Dish", "الطبق")}
                <select className={`${fieldClass} mt-1`} value={offerEdit.menu_item_id ?? ""} onChange={(event) => setOfferEdit({ ...offerEdit, menu_item_id: event.target.value || null })}>
                  <option value="">{tx("Choose", "اختر")}</option>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>{item.name_en}</option>
                  ))}
                </select>
              </label>
            ) : (
              <>
                <Field label={tx("WhatsApp text", "نص واتساب")} value={offerEdit.whatsapp_text_en} onChange={(value) => setOfferEdit({ ...offerEdit, whatsapp_text_en: value })} />
                <Field label={tx("Arabic WhatsApp text", "نص واتساب بالعربية")} value={offerEdit.whatsapp_text_ar} onChange={(value) => setOfferEdit({ ...offerEdit, whatsapp_text_ar: value })} />
              </>
            )}
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={offerEdit.is_active} onChange={(event) => setOfferEdit({ ...offerEdit, is_active: event.target.checked })} />
              {tx("Active on the website", "ظاهر في الموقع")}
            </label>
            <label className="block text-sm font-medium">
              {tx("Photo", "الصورة")}
              <input
                className="mt-1 block w-full text-sm"
                type="file"
                accept="image/*"
                onChange={async (event) => {
                  const picked = event.target.files?.[0];
                  if (!picked || !offerEdit) return;
                  const body = new FormData();
                  body.set("file", picked);
                  const uploaded = await uploadDishImage(body);
                  if (uploaded.ok) setOfferEdit({ ...offerEdit, image_url: uploaded.url });
                  else setNotice(uploaded.error);
                }}
              />
            </label>
            <button className={`${btnPrimary} w-full`} type="submit">{tx("Save offer", "حفظ العرض")}</button>
          </form>
        </Modal>
      ) : null}

      {confirming ? (
        <ConfirmDialog
          eyebrow={tx("Please confirm", "تأكيد")}
          title={confirming.kind === "dish" ? tx("Remove this dish?", "حذف هذا الطبق؟") : tx("Remove this offer?", "حذف هذا العرض؟")}
          name={confirming.name}
          altName={confirming.altName}
          body={
            confirming.kind === "dish"
              ? tx("It will leave the menu and the live website. You can add it again later.", "سيُحذف من القائمة والموقع. يمكنك إضافته لاحقاً.")
              : tx("It will stop showing on the website. You can add it again later.", "سيتوقف عن الظهور في الموقع. يمكنك إضافته لاحقاً.")
          }
          cancelLabel={confirming.kind === "dish" ? tx("Keep dish", "إبقاء الطبق") : tx("Keep offer", "إبقاء العرض")}
          confirmLabel={confirming.kind === "dish" ? tx("Remove dish", "حذف الطبق") : tx("Remove offer", "حذف العرض")}
          busyLabel={tx("Removing", "جارٍ الحذف")}
          busy={confirmBusy}
          onCancel={() => {
            if (!confirmBusy) setConfirming(null);
          }}
          onConfirm={() => void runConfirm()}
        />
      ) : null}
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string | number; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input className={`${fieldClass} mt-1`} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function ConfirmDialog({
  eyebrow,
  title,
  name,
  altName,
  body,
  cancelLabel,
  confirmLabel,
  busyLabel,
  busy,
  onCancel,
  onConfirm,
}: {
  eyebrow: string;
  title: string;
  name: string;
  altName: string;
  body: string;
  cancelLabel: string;
  confirmLabel: string;
  busyLabel: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;
  useEffect(() => {
    cancelRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onCancelRef.current();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 p-3 sm:items-center" onMouseDown={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fff1f0] text-[#e31c23]">
            <Icon name="alert" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#e31c23]">{eyebrow}</p>
            <h2 id="confirm-title" className="mt-1 text-xl font-semibold text-ink">{title}</h2>
          </div>
        </div>
        <p className="mt-4 text-lg font-semibold text-ink">{name}</p>
        {altName && altName !== name ? <p className="text-sm text-mute">{altName}</p> : null}
        <p className="mt-2 text-sm leading-6 text-mute">{body}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" className={`${btnGhost} min-h-11 px-5`} disabled={busy} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#e31c23] px-5 text-sm font-semibold text-white hover:bg-[#c4161c] disabled:opacity-50"
            disabled={busy}
            onClick={onConfirm}
          >
            <Icon name="trash" className="h-4 w-4" />
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function Modal({ title, closeLabel, onClose, children }: { title: string; closeLabel: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 sm:items-center">
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-mute">{closeLabel}</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Stat({ label, value, onClick, active }: { label: string; value: string; onClick?: () => void; active?: boolean }) {
  const className = `rounded-2xl border bg-white p-4 text-start ${active ? "border-ink ring-1 ring-ink" : "border-line"} ${onClick ? "transition hover:border-ink" : ""}`;
  const inner = (
    <>
      <p className="text-xs font-semibold uppercase tracking-wide text-mute">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
    </>
  );
  if (!onClick) return <article className={className}>{inner}</article>;
  return (
    <button type="button" onClick={onClick} className={className} aria-pressed={active}>
      {inner}
    </button>
  );
}

function dishError(code: string, tx: (en: string, ar: string) => string) {
  if (code === "name") return tx("Enter an English name with at least 2 letters.", "اكتب اسماً إنجليزياً من حرفين على الأقل.");
  if (code === "price") return tx("Enter a price from 0.50 to 99,999 AED.", "اكتب سعراً بين 0.50 و 99,999 درهماً.");
  if (code === "category") return tx("Choose a category.", "اختر تصنيفاً.");
  if (code === "auth" || code === "permission") return tx("This sign-in cannot add dishes yet. Sign in again as the restaurant admin.", "هذا الدخول لا يستطيع إضافة الأطباق. سجّل الدخول من جديد كمدير المطعم.");
  if (code === "save") return tx("The dish was not saved. Try again.", "لم يُحفظ الطبق. حاول مرة أخرى.");
  return tx("The dish was not saved. Try again.", "لم يُحفظ الطبق. حاول مرة أخرى.");
}

function tabIcon(tab: Tab): IconName {
  if (tab === "offers") return "tag";
  if (tab === "orders") return "receipt";
  if (tab === "settings") return "truck";
  if (tab === "site") return "globe";
  if (tab === "text") return "pencil";
  return "utensils";
}

function label(tab: Tab, ar: boolean) {
  const names = {
    menu: ["Menu & stock", "القائمة والمخزون"],
    offers: ["Offers", "العروض"],
    orders: ["Orders", "الطلبات"],
    settings: ["Kitchen & delivery", "المطبخ والتوصيل"],
    site: ["Site & SEO", "الموقع والبحث"],
    text: ["Website text", "نصوص الموقع"],
  } as const;
  return ar ? names[tab][1] : names[tab][0];
}

function statusLabel(status: OrderStatus, ar: boolean) {
  const names: Record<OrderStatus, [string, string]> = {
    new: ["New", "جديد"],
    preparing: ["Preparing", "قيد التحضير"],
    out_for_delivery: ["Out for delivery", "في الطريق"],
    delivered: ["Delivered", "تم التوصيل"],
    cancelled: ["Cancelled", "ملغي"],
  };
  return ar ? names[status][1] : names[status][0];
}

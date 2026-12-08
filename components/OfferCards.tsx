"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useCartStore } from "@/lib/store";
import { useCatalog } from "@/components/CatalogProvider";
import { whatsappLink } from "@/lib/whatsapp";
import { formatAed } from "@/lib/format";
import { btnPrimary, btnWhatsapp } from "@/lib/styles";
import type { Offer } from "@/lib/types";

export function OfferCards({ offers, locale, phone }: { offers: Offer[]; locale: string; phone: string }) {
  const ar = locale === "ar";
  if (offers.length === 0) return null;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {offers.map((offer) => (
        <OfferCard key={offer.id} offer={offer} ar={ar} phone={phone} />
      ))}
    </div>
  );
}

function OfferCard({ offer, ar, phone }: { offer: Offer; ar: boolean; phone: string }) {
  const catalog = useCatalog();
  const addLine = useCartStore((state) => state.addLine);
  const openCart = useCartStore((state) => state.openCart);
  const router = useRouter();
  const [note, setNote] = useState<string | null>(null);
  const t = useTranslations("pages");
  const item = offer.menu_item_id ? catalog.find((entry) => entry.id === offer.menu_item_id) : null;
  const text = ar ? offer.whatsapp_text_ar : offer.whatsapp_text_en;

  function add() {
    if (!item || item.is_deg_or_catering || !item.is_available) {
      router.push("/#menu");
      return;
    }
    addLine({
      itemId: item.id,
      portionId: item.portions[0]?.id ?? null,
      spice: item.allows_spice ? "medium" : null,
      addonIds: [],
      quantity: 1,
    });
    openCart();
    setNote(t("addedToCart"));
  }

  return (
    <article className="reveal lift flex flex-col rounded-[28px] border border-line bg-white p-5 text-ink shadow-card">
      {offer.image_url ? <img src={offer.image_url} alt={ar ? offer.title_ar : offer.title_en} className="mb-4 aspect-[4/3] w-full rounded-2xl object-cover" /> : null}
      <p className="text-sm font-bold text-[#e31c23]">{ar ? offer.badge_ar || offer.badge_en : offer.badge_en}</p>
      <h3 className="mt-2 text-2xl font-semibold">{ar ? offer.title_ar : offer.title_en}</h3>
      <p className="mt-3 flex-1 text-sm leading-6 text-mute">{ar ? offer.subtitle_ar : offer.subtitle_en}</p>
      {offer.original_price_aed != null && offer.offer_price_aed != null ? (
        <p className="mt-3 text-sm">
          <span className="text-mute line-through">{formatAed(offer.original_price_aed, ar ? "ar" : "en")}</span>{" "}
          <span className="font-semibold">{formatAed(offer.offer_price_aed, ar ? "ar" : "en")}</span>
        </p>
      ) : null}
      {offer.cta_type === "cart" ? (
        <button type="button" className={`${btnPrimary} mt-5 w-full`} onClick={add}>
          {t("addToCart")}
        </button>
      ) : (
        <a href={whatsappLink(text || (ar ? offer.title_ar : offer.title_en), phone)} target="_blank" rel="noreferrer" className={`${btnWhatsapp} mt-5 w-full`}>
          {t("bookWhatsapp")}
        </a>
      )}
      {note ? <p className="mt-2 text-center text-xs font-semibold text-ink">{note}</p> : null}
    </article>
  );
}

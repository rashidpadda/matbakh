import { branch } from "@/lib/seed-data";
import type { Locale } from "@/lib/types";

export function restaurantPhone() {
  const raw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || branch.whatsapp_number;
  return raw.replace(/\D/g, "");
}

export function whatsappLink(text: string, phone = restaurantPhone()) {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

export function quickWhatsappLink(locale: Locale, phone = restaurantPhone()) {
  const text =
    locale === "ar"
      ? "السلام عليكم، أبغى أستفسر عن طلب من التاج الرمادي."
      : "Hello Al Taj Al Ramady, I would like to ask about an order.";
  return whatsappLink(text, phone);
}

export type CateringInquiry = {
  dish: string;
  size: string;
  spice: string;
  when: string;
  area?: string;
  tray: string;
  estimate: string;
  notes: string;
  includes?: string;
};

export function cateringInquiryLink(locale: Locale, inquiry: CateringInquiry) {
  const text =
    locale === "ar"
      ? [
          "التاج الرمادي — طلب من اللوحة",
          `الطبق: ${inquiry.dish}`,
          `الحجم: ${inquiry.size}`,
          `الحرارة: ${inquiry.spice}`,
          `الموعد: ${inquiry.when}`,
          inquiry.area ? `المنطقة: ${inquiry.area}` : "",
          `الوزن: ${inquiry.tray}`,
          inquiry.includes ? `يشمل: ${inquiry.includes}` : "",
          `سعر اللوحة: ${inquiry.estimate}`,
          inquiry.notes ? `ملاحظات: ${inquiry.notes}` : "",
        ]
      : [
          "Al Taj Al Ramady — board order",
          `Dish: ${inquiry.dish}`,
          `Size: ${inquiry.size}`,
          `Spice: ${inquiry.spice}`,
          `When: ${inquiry.when}`,
          inquiry.area ? `Area: ${inquiry.area}` : "",
          `Tray: ${inquiry.tray}`,
          inquiry.includes ? `Includes: ${inquiry.includes}` : "",
          `Board price: ${inquiry.estimate}`,
          inquiry.notes ? `Notes: ${inquiry.notes}` : "",
        ];
  return whatsappLink(text.filter(Boolean).join("\n"));
}

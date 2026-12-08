import type { Locale } from "@/lib/types";

/** The number always comes from the admin's branch settings. */
export function whatsappLink(text: string, phone: string) {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

export function quickWhatsappLink(locale: Locale, phone: string, brand: string) {
  const text =
    locale === "ar"
      ? `السلام عليكم، أبغى أستفسر عن طلب من ${brand}.`
      : `Hello ${brand}, I would like to ask about an order.`;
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

export function cateringInquiryLink(locale: Locale, inquiry: CateringInquiry, phone: string, brand: string) {
  const text =
    locale === "ar"
      ? [
          `${brand} — طلب من اللوحة`,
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
          `${brand} — board order`,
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
  return whatsappLink(text.filter(Boolean).join("\n"), phone);
}

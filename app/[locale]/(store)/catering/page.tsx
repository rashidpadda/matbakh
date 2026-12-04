import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CateringBuilder } from "@/components/CateringBuilder";
import { pageAlternates, socialMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const ar = locale === "ar";
  const title = ar ? "صواني برياني وبلاو للعائلة في الشارقة | التاج الرمادي" : "Family Biryani & Pulao Trays in Sharjah | Al Taj Al Ramady";
  const description = ar
    ? "اطلب صواني برياني دجاج ولحم وبلاو وهريس وزرطة للعائلة في الشارقة. المقاسات ٧٠٠ و٩٠٠ و١٢٠٠ غ بأسعار اللوحة. أكّد الكمية على واتساب."
    : "Order chicken and mutton biryani, pulao, harees, and zarda trays for a family table in Sharjah. 700g, 900g, and 1200g at the board prices. Confirm the quantity on WhatsApp.";
  return {
    title: { absolute: title },
    description,
    alternates: pageAlternates(locale, "/catering"),
    ...socialMeta(locale, title, description, "/catering"),
  };
}

export default async function CateringPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CateringBuilder heading anchor="catering" />;
}

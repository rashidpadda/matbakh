import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ZonesSection } from "@/components/ZonesSection";
import { pageAlternates, socialMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const ar = locale === "ar";
  const title = ar ? "توصيل برياني وبلاو في الشارقة | المجاز والنهضة والمويلح والخان" : "Biryani & Pulao Delivery in Sharjah | Al Majaz, Al Nahda, Muwaileh & Al Khan";
  const description = ar
    ? "توصيل برياني دجاج ولحم وبلاو وهريس وزرطة داخل الشارقة. تظهر رسوم المنطقة قبل الدفع."
    : "Chicken and mutton biryani, pulao, harees, and zarda delivered across Sharjah. The area fee is shown before you pay.";
  return {
    title: { absolute: title },
    description,
    alternates: pageAlternates(locale, "/zones"),
    ...socialMeta(locale, title, description, "/zones"),
  };
}

export default async function ZonesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ZonesSection />;
}

import { packForPeople, personDeals, type CateringQuotes, type PersonDeal } from "@/lib/catering";
import type { MenuItem, Portion } from "@/lib/types";

export const personCounts = [2, 4, 6, 10] as const;

const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
const arabicPeople: Record<number, string> = {
  2: "شخصان",
  4: "٤ أشخاص",
  6: "٦ أشخاص",
  10: "١٠ أشخاص",
};

export function isPersonPortion(id: string | null | undefined) {
  return id === "p2" || id === "p4" || id === "p6" || id === "p10";
}

export function boardPortions(item: MenuItem) {
  return item.portions.filter((portion) => !isPersonPortion(portion.id));
}

export function personPortions(item: MenuItem, deals: readonly PersonDeal[] = personDeals): Portion[] {
  if (isIftar(item)) {
    const unit = boardPortions(item)[0]?.price_aed ?? item.base_price_aed;
    return personCounts.map((persons) =>
      portion(persons, unit * persons, `${persons} boxes`, boxLabel(persons)),
    );
  }
  if (isRice(item)) {
    return deals.map((deal) => portion(deal.persons, deal.aed, `${deal.kg.toFixed(1)} kg`, `${arabicNumber(deal.kg.toFixed(1))} كغ`));
  }
  if (item.slug === "harees" || item.slug === "zarda") {
    const small = priceById(item, "aed5", 5);
    const large = item.slug === "zarda" ? priceById(item, "aed10", 10) : priceById(item, "aed15", 15);
    return personCounts.map((persons) => {
      const packed = packForPeople(persons, small, large);
      return portion(persons, packed.price, `${packed.kg.toFixed(1)} kg`, `${arabicNumber(packed.kg.toFixed(1))} كغ`);
    });
  }
  return [];
}

export function withPersonPortions(item: MenuItem, deals: readonly PersonDeal[] = personDeals): MenuItem {
  const extra = personPortions(item, deals).filter((portion) => !item.portions.some((current) => current.id === portion.id));
  if (extra.length === 0) return item;
  return { ...item, portions: [...item.portions, ...extra] };
}

export function cateringQuotes(item: MenuItem | undefined, dish: string): CateringQuotes {
  if (!item) return {};
  const price = (id: string) => item.portions.find((portion) => portion.id === id)?.price_aed;
  if (dish === "harees") {
    const small = price("aed5");
    const large = price("aed15");
    return { g700: small, g900: price("aed10"), g1200: large, small, large };
  }
  if (dish === "zarda") {
    const small = price("aed5");
    const large = price("aed10");
    return { g700: small, g900: large, g1200: large, small, large };
  }
  return { g700: price("g700"), g900: price("g900"), g1200: price("g1200"), iftar: price("iftar") };
}

function isIftar(item: MenuItem) {
  return item.tags.includes("iftar") || item.category_id.endsWith("0001");
}

function isRice(item: MenuItem) {
  return item.tags.includes("biryani") || item.tags.includes("pulao") || item.category_id.endsWith("0002") || item.category_id.endsWith("0003");
}

function portion(persons: number, price: number, detailEn: string, detailAr: string): Portion {
  return {
    id: `p${persons}`,
    price_aed: Math.round(price * 100) / 100,
    label_en: `${persons} people · ${detailEn}`,
    label_ar: `${arabicPeople[persons]} · ${detailAr}`,
  };
}

function priceById(item: MenuItem, id: string, fallback: number) {
  return item.portions.find((entry) => entry.id === id)?.price_aed ?? fallback;
}

function boxLabel(persons: number) {
  if (persons === 2) return "صندوقان";
  return `${arabicNumber(String(persons))} صناديق`;
}

function arabicNumber(value: string) {
  return value.replace(/\d/g, (digit) => arabicDigits[Number(digit)]).replace(".", "٫");
}

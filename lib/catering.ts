import type { CateringDish, CateringSize } from "@/lib/types";

export const cateringDishes: CateringDish[] = [
  "chicken-biryani",
  "mutton-biryani",
  "chicken-pulao",
  "mutton-pulao",
  "harees",
  "zarda",
];

export const cateringSizes: CateringSize[] = ["p2", "p4", "p6", "p10", "g700", "g900", "g1200", "iftar"];

export type PersonDeal = {
  id: "p2" | "p4" | "p6" | "p10";
  persons: number;
  kg: number;
  aed: number;
  image: string;
};

export type CateringQuotes = {
  g700?: number;
  g900?: number;
  g1200?: number;
  iftar?: number;
  small?: number;
  large?: number;
};

/** Rice stays AED 6.25 a person. Each person adds AED 5 for water, a cold drink, and the decorated thali. */
export const personDeals: PersonDeal[] = [
  { id: "p2", persons: 2, kg: 1, aed: 22.5, image: "/dishes/deal-p2.jpg" },
  { id: "p4", persons: 4, kg: 2, aed: 45, image: "/dishes/deal-p4.jpg" },
  { id: "p6", persons: 6, kg: 3, aed: 67.5, image: "/dishes/deal-p6.jpg" },
  { id: "p10", persons: 10, kg: 5, aed: 112.5, image: "/dishes/deal-p10.jpg" },
];

type BoardSize = "g700" | "g900" | "g1200";

const ricePrice: Record<BoardSize, number> = { g700: 10, g900: 15, g1200: 20 };
const hareesPrice: Record<BoardSize, number> = { g700: 5, g900: 10, g1200: 15 };
const zardaPrice: Record<BoardSize, number> = { g700: 5, g900: 10, g1200: 10 };

export function isPersonDeal(size: CateringSize) {
  return personDeals.some((deal) => deal.id === size);
}

export function isCateringDish(value: string | null): value is CateringDish {
  return cateringDishes.includes(value as CateringDish);
}

export function isCateringSize(value: string | null): value is CateringSize {
  return cateringSizes.includes(value as CateringSize);
}

export function sizesForDish(dish: CateringDish): CateringSize[] {
  const people = personDeals.map((deal) => deal.id);
  if (dish === "harees" || dish === "zarda") return [...people, "g700", "g900", "g1200"];
  return cateringSizes;
}

/** Small tray feeds 2 people. Large tray feeds 4. */
export function packForPeople(persons: number, smallPrice: number, largePrice: number) {
  const largeCount = Math.floor(persons / 4);
  const smallCount = persons % 4 === 0 ? 0 : 1;
  return {
    kg: Math.round((largeCount * 1.2 + smallCount * 0.7) * 10) / 10,
    price: largeCount * largePrice + smallCount * smallPrice,
  };
}

export function personOffer(
  dish: CateringDish,
  size: CateringSize,
  deals: readonly PersonDeal[] = personDeals,
  quotes?: CateringQuotes,
) {
  const deal = deals.find((entry) => entry.id === size);
  if (!deal) return null;
  if (dish === "harees") {
    const packed = packForPeople(deal.persons, quotes?.small ?? 5, quotes?.large ?? 15);
    return { guests: deal.persons, riceKg: packed.kg, fromAed: packed.price };
  }
  if (dish === "zarda") {
    const packed = packForPeople(deal.persons, quotes?.small ?? 5, quotes?.large ?? 10);
    return { guests: deal.persons, riceKg: packed.kg, fromAed: packed.price };
  }
  return { guests: deal.persons, riceKg: deal.kg, fromAed: deal.aed };
}

export function estimateCatering(
  dish: CateringDish,
  size: CateringSize,
  deals: readonly PersonDeal[] = personDeals,
  quotes?: CateringQuotes,
) {
  const party = personOffer(dish, size, deals, quotes);
  if (party) return party;
  if (size === "iftar") return { guests: 1, riceKg: 0, fromAed: quotes?.iftar ?? boardPrice(dish, size) };
  const quoted = isBoardSize(size) ? quotes?.[size] : undefined;
  const fromAed = quoted ?? boardPrice(dish, size);
  const grams = Number(size.slice(1));
  return {
    guests: grams >= 1200 ? 4 : grams >= 900 ? 3 : 2,
    riceKg: grams / 1000,
    fromAed,
  };
}

function isBoardSize(size: CateringSize): size is BoardSize {
  return size === "g700" || size === "g900" || size === "g1200";
}

function boardPrice(dish: CateringDish, size: CateringSize) {
  if (!isBoardSize(size)) return size === "iftar" ? 7 : 0;
  if (dish === "harees") return hareesPrice[size];
  if (dish === "zarda") return zardaPrice[size];
  return ricePrice[size];
}

import type { CateringDish, CateringSize } from "@/lib/types";

export const cateringDishes: CateringDish[] = [
  "chicken-biryani",
  "mutton-biryani",
  "chicken-pulao",
  "mutton-pulao",
  "harees",
  "zarda",
];

export const cateringSizes: CateringSize[] = ["g700", "g900", "g1200", "iftar"];

const ricePrice: Record<Exclude<CateringSize, "iftar">, number> = { g700: 10, g900: 15, g1200: 20 };
const hareesPrice: Record<Exclude<CateringSize, "iftar">, number> = { g700: 5, g900: 10, g1200: 15 };
const zardaPrice: Record<Exclude<CateringSize, "iftar">, number> = { g700: 5, g900: 10, g1200: 10 };

export function isCateringDish(value: string | null): value is CateringDish {
  return cateringDishes.includes(value as CateringDish);
}

export function isCateringSize(value: string | null): value is CateringSize {
  return cateringSizes.includes(value as CateringSize);
}

export function sizesForDish(dish: CateringDish): CateringSize[] {
  if (dish === "harees" || dish === "zarda") return ["g700", "g900", "g1200"];
  return cateringSizes;
}

export function estimateCatering(dish: CateringDish, size: CateringSize) {
  const fromAed = boardPrice(dish, size);
  if (size === "iftar") {
    return { guests: 1, riceKg: 0, fromAed };
  }
  const grams = Number(size.slice(1));
  return {
    guests: grams >= 1200 ? 4 : grams >= 900 ? 3 : 2,
    riceKg: grams / 1000,
    fromAed,
  };
}

function boardPrice(dish: CateringDish, size: CateringSize) {
  if (size === "iftar") return 5.5;
  if (dish === "harees") return hareesPrice[size];
  if (dish === "zarda") return zardaPrice[size];
  return ricePrice[size];
}

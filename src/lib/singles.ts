import { CARDS, type Card } from "@/data/catalog";
import { PACKS_IN_RUN, PRINT_RUN } from "@/data/print-run";

/**
 * Single-card prices.
 *
 * 1. Pack revenue if the whole run sells: PACKS_IN_RUN × official pack price (40 × ₹599 = ₹23,960).
 * 2. Every printed copy gets points = (power + POWER_FLOOR) ÷ copies printed of that card,
 *    so stronger and rarer cards earn more; the floor keeps weak cards from being near-free.
 * 3. Estimated value of one copy = run revenue × its points ÷ the points of all copies in the run.
 *    (The values of all copies add up exactly to the run revenue.)
 * 4. Single price = estimated value × SINGLES_MARKUP, rounded UP to the next ₹10.
 */
export const SINGLES_MARKUP = 1.5;
export const POWER_FLOOR = 500;

export type Tier = "Common" | "Uncommon" | "Rare" | "Ultra Rare" | "Mythic";
export const TIERS: Tier[] = ["Common", "Uncommon", "Rare", "Ultra Rare", "Mythic"];

export function tierOf(c: Pick<Card, "cardClass" | "power">): Tier {
  if (c.cardClass === "God") return "Mythic";
  if (c.power >= 1100) return "Ultra Rare";
  if (c.power >= 900) return "Rare";
  if (c.power >= 500) return "Uncommon";
  return "Common";
}

export interface SinglePrice {
  card: Card;
  tier: Tier;
  value: number; // estimated value of one copy (unrounded)
  price: number; // what the customer pays
}

const points = (c: Card) => (c.power + POWER_FLOOR) / PRINT_RUN[c.number];

export function runRevenue(packPrice: number) {
  return PACKS_IN_RUN * packPrice;
}

export function singlePrices(packPrice: number): SinglePrice[] {
  const totalPoints = CARDS.reduce((s, c) => s + PRINT_RUN[c.number] * points(c), 0);
  const revenue = runRevenue(packPrice);
  return CARDS.map((card) => {
    const value = (revenue * points(card)) / totalPoints;
    return { card, tier: tierOf(card), value, price: Math.ceil((value * SINGLES_MARKUP) / 10) * 10 };
  });
}

export function singlePriceOf(slug: string, packPrice: number) {
  return singlePrices(packPrice).find((s) => s.card.slug === slug) ?? null;
}

export function singlePriceAmounts(packPrice: number) {
  return [...new Set(singlePrices(packPrice).map((s) => s.price))];
}

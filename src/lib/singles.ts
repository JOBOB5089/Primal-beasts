import { CARDS, type Card } from "@/data/catalog";
import { PACKS_IN_RUN, PRINT_RUN } from "@/data/print-run";

/**
 * Single-card prices (founder's formula).
 *
 * Run value = PACKS_IN_RUN × official pack price (40 × ₹599 = ₹23,960).
 * Tier value = run value ÷ number of cards of that tier printed in the run
 *   (e.g. Gods: ₹23,960 ÷ 6 Gods printed = ₹3,993).
 * Single price = tier value × the tier's multiplier, rounded UP to the next ₹10. Every card in a tier costs the same.
 */
export type Tier = "Common" | "Uncommon" | "Rare" | "Ultra Rare" | "Mythic";
export const TIERS: Tier[] = ["Common", "Uncommon", "Rare", "Ultra Rare", "Mythic"];

export function tierOf(c: Pick<Card, "cardClass" | "power">): Tier {
  if (c.cardClass === "God") return "Mythic";
  if (c.power >= 1100) return "Ultra Rare";
  if (c.power >= 900) return "Rare";
  if (c.power >= 500) return "Uncommon";
  return "Common";
}

export const TIER_MULTIPLIER: Record<Tier, number> = {
  Common: 0.5,
  Uncommon: 0.5,
  Rare: 1.2,
  "Ultra Rare": 1.2,
  Mythic: 1.5,
};

export interface SinglePrice {
  card: Card;
  tier: Tier;
  value: number; // run value ÷ cards of this tier printed (unrounded)
  multiplier: number;
  price: number; // what the customer pays
}

export function runRevenue(packPrice: number) {
  return PACKS_IN_RUN * packPrice;
}

export function tierCopies(tier: Tier) {
  return CARDS.filter((c) => tierOf(c) === tier).reduce((n, c) => n + PRINT_RUN[c.number], 0);
}

export function tierPrice(tier: Tier, packPrice: number) {
  const value = runRevenue(packPrice) / tierCopies(tier);
  return { value, price: Math.ceil((value * TIER_MULTIPLIER[tier]) / 10) * 10 };
}

export function singlePrices(packPrice: number): SinglePrice[] {
  return CARDS.map((card) => {
    const tier = tierOf(card);
    const { value, price } = tierPrice(tier, packPrice);
    return { card, tier, value, multiplier: TIER_MULTIPLIER[tier], price };
  });
}

export function singlePriceOf(slug: string, packPrice: number) {
  return singlePrices(packPrice).find((s) => s.card.slug === slug) ?? null;
}

export function singlePriceAmounts(packPrice: number) {
  return [...new Set(singlePrices(packPrice).map((s) => s.price))];
}

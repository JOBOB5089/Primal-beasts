import { singlePriceAmounts } from "@/lib/singles";
/**
 * Commercial policy — pure functions, enforced server-side for every customer-facing reply.
 *
 *  - Official price: settings.official_price (₹599).
 *  - Max discount: settings.max_discount (₹100) → lowest normal price ₹499.
 *  - Agents NEVER originate discounts or bargain. They may only *state* (a) founder-created active offers (≤ max discount)
 *    when the customer asks about offers/discounts, or (b) a founder approval code the customer presents.
 *  - Anything beyond the max discount exists only as a founder approval created through an authenticated BAZINGA instruction.
 */
export interface CommercialOffer {
  id: string;
  title: string;
  description: string;
  discount_amount: number;
}
export interface CommercialApproval {
  code: string;
  discount_amount: number;
  final_price: number;
}
export interface CommercialContext {
  officialPrice: number;
  maxDiscount: number;
  offers: CommercialOffer[];
  approval: CommercialApproval | null;
}

export function validOffers(ctx: Pick<CommercialContext, "offers" | "maxDiscount">) {
  return ctx.offers.filter((o) => Number.isInteger(o.discount_amount) && o.discount_amount > 0 && o.discount_amount <= ctx.maxDiscount);
}

/** Unit prices an agent is allowed to quote in this conversation. */
export function allowedUnitPrices(ctx: CommercialContext): number[] {
  const set = new Set<number>([ctx.officialPrice]);
  for (const o of validOffers(ctx)) set.add(ctx.officialPrice - o.discount_amount);
  if (ctx.approval) set.add(ctx.approval.final_price);
  return [...set];
}

/** Discount amounts ("₹100 off") an agent may mention. */
export function allowedDiscountAmounts(ctx: CommercialContext): number[] {
  const set = new Set<number>();
  for (const o of validOffers(ctx)) set.add(o.discount_amount);
  if (ctx.approval) set.add(ctx.approval.discount_amount);
  return [...set];
}

export function totalFor(quantity: number, unitPrice: number) {
  return quantity * unitPrice;
}

/** Validates a founder-created offer (no BAZINGA needed as long as it is within the limit). */
export function checkOfferAmount(amount: number, maxDiscount: number): string | null {
  if (!Number.isInteger(amount) || amount <= 0) return "Discount must be a positive whole number of rupees.";
  if (amount > maxDiscount) return `Offers cannot exceed ₹${maxDiscount} off. Larger exceptions need an authenticated BAZINGA instruction.`;
  return null;
}

const MONEY_RE = /(?:₹|\brs\.?|\binr)\s*(\d[\d,]*(?:\.\d+)?)|\b(\d[\d,]*(?:\.\d+)?)\s*(?:₹|rupees?\b|rs\b\.?|inr\b|\/-)/gi;

export function extractMoneyAmounts(text: string): { amount: number; index: number; context: string }[] {
  const out: { amount: number; index: number; context: string }[] = [];
  for (const m of text.matchAll(MONEY_RE)) {
    const raw = (m[1] ?? m[2]).replace(/,/g, "");
    const amount = Number(raw);
    if (!Number.isFinite(amount)) continue;
    const idx = m.index ?? 0;
    out.push({ amount, index: idx, context: text.slice(Math.max(0, idx - 30), idx + m[0].length + 30) });
  }
  return out;
}

/**
 * Checks every money amount in a reply. An amount is allowed if it is an allowed unit price × quantity (1–maxQty),
 * or an allowed discount amount mentioned as a discount ("₹100 off"). Returns a list of violations.
 */
export function checkReplyMoney(reply: string, ctx: CommercialContext, maxQty = 50): string[] {
  const units = allowedUnitPrices(ctx);
  const discounts = allowedDiscountAmounts(ctx);
  const violations: string[] = [];
  for (const { amount, context } of extractMoneyAmounts(reply)) {
    const isMultiple = units.some((u) => amount % u === 0 && amount / u >= 1 && amount / u <= maxQty);
    const isSinglePrice = singlePriceAmounts(ctx.officialPrice).includes(amount) && /\b(single|singles|card|alone|separately|individual)\b/i.test(context);
    const isDiscountMention = discounts.includes(amount) && /\boff\b|discount|less|saving|save/i.test(context);
    // Stating the policy limit itself ("we can't go below ₹599") is fine because 599 is allowed; anything else is not.
    if (!isMultiple && !isDiscountMention && !isSinglePrice) violations.push(`Unapproved amount ₹${amount} in: "${context.trim()}"`);
  }
  return violations;
}

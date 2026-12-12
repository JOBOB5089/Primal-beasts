/**
 * Founder instructions & the BAZINGA override (pure policy logic — the server action in /admin/commercial calls this).
 *
 * - Only an AUTHENTICATED founder session can submit instructions (checked here and in the server action).
 * - The exact, case-sensitive word "BAZINGA" must appear in the instruction text for anything outside normal limits.
 * - Each instruction authorises ONE specific, bounded change. Nothing else is relaxed.
 * - Customer messages never reach this code path.
 */
export const OVERRIDE_PHRASE = "BAZINGA";

export type FounderInstruction =
  | { type: "discount_exception"; customerRef: string; discountAmount: number; maxUses: number; expiresInDays: number }
  | { type: "set_official_price"; price: number }
  | { type: "set_max_discount"; amount: number };

export interface InstructionDecision {
  allowed: boolean;
  bazingaRequired: boolean;
  bazingaPresent: boolean;
  reason: string;
  /** what will change, for the audit log */
  effect?: Record<string, unknown>;
}

export function containsOverridePhrase(text: string) {
  return /(^|[^A-Za-z])BAZINGA([^A-Za-z]|$)/.test(text);
}

export function evaluateFounderInstruction(args: {
  authenticated: boolean;
  instructionText: string;
  instruction: FounderInstruction;
  officialPrice: number;
  maxDiscount: number;
}): InstructionDecision {
  const { authenticated, instructionText, instruction: ins, officialPrice, maxDiscount } = args;
  const bazingaPresent = containsOverridePhrase(instructionText);
  const deny = (reason: string, bazingaRequired = false): InstructionDecision => ({ allowed: false, bazingaRequired, bazingaPresent, reason });
  if (!authenticated) return deny("Not an authenticated founder session. Instructions are ignored.");
  if (instructionText.trim().length < 5) return deny("Write the instruction in words so it is recorded in the audit log.");

  switch (ins.type) {
    case "discount_exception": {
      if (!ins.customerRef.trim()) return deny("Say who the exception is for (customer name or order reference).");
      if (!Number.isInteger(ins.discountAmount) || ins.discountAmount <= 0) return deny("Discount must be a positive whole number of rupees.");
      if (ins.discountAmount > officialPrice) return deny(`Discount cannot be more than the price (₹${officialPrice}).`);
      if (!Number.isInteger(ins.maxUses) || ins.maxUses < 1 || ins.maxUses > 10) return deny("Uses must be between 1 and 10.");
      if (!Number.isInteger(ins.expiresInDays) || ins.expiresInDays < 1 || ins.expiresInDays > 30) return deny("Expiry must be between 1 and 30 days.");
      const bazingaRequired = ins.discountAmount > maxDiscount;
      if (bazingaRequired && !bazingaPresent) return deny(`₹${ins.discountAmount} off exceeds the ₹${maxDiscount} limit. Include BAZINGA in the instruction to authorise this exception.`, true);
      return {
        allowed: true,
        bazingaRequired,
        bazingaPresent,
        reason: bazingaRequired ? "Authorised by BAZINGA override (single exception)." : "Within the normal discount limit.",
        effect: { customerRef: ins.customerRef.trim(), discountAmount: ins.discountAmount, finalPrice: officialPrice - ins.discountAmount, maxUses: ins.maxUses, expiresInDays: ins.expiresInDays },
      };
    }
    case "set_official_price": {
      if (!Number.isInteger(ins.price) || ins.price < 1 || ins.price > 100000) return deny("Price must be a whole number between ₹1 and ₹100,000.", true);
      if (!bazingaPresent) return deny("Changing the official price requires BAZINGA in the instruction.", true);
      return { allowed: true, bazingaRequired: true, bazingaPresent, reason: "Authorised by BAZINGA override.", effect: { from: officialPrice, to: ins.price } };
    }
    case "set_max_discount": {
      if (!Number.isInteger(ins.amount) || ins.amount < 0 || ins.amount >= officialPrice) return deny("Discount limit must be a whole number below the official price.", true);
      if (!bazingaPresent) return deny("Changing the discount limit requires BAZINGA in the instruction.", true);
      return { allowed: true, bazingaRequired: true, bazingaPresent, reason: "Authorised by BAZINGA override.", effect: { from: maxDiscount, to: ins.amount } };
    }
  }
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newApprovalCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `PB-${[...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("")}`;
}

import { describe, it, expect } from "vitest";
import { evaluateFounderInstruction, containsOverridePhrase, newApprovalCode } from "@/lib/override";
import { checkOfferAmount, checkReplyMoney, allowedUnitPrices } from "@/lib/commercial";
import { guardReply } from "@/lib/agents/guard";
import { DEFAULT_FEATURES } from "@/data/knowledge";

const base = { officialPrice: 599, maxDiscount: 100 };
const exception = (amount: number) => ({ type: "discount_exception" as const, customerRef: "Ravi (order 12)", discountAmount: amount, maxUses: 1, expiresInDays: 7 });

describe("BAZINGA founder override", () => {
  it("rejects unauthenticated instructions even with BAZINGA", () => {
    const d = evaluateFounderInstruction({ ...base, authenticated: false, instructionText: "BAZINGA give Ravi 200 off", instruction: exception(200) });
    expect(d.allowed).toBe(false);
  });
  it("allows ≤ ₹100 off without BAZINGA", () => {
    const d = evaluateFounderInstruction({ ...base, authenticated: true, instructionText: "Give Ravi 100 off", instruction: exception(100) });
    expect(d.allowed).toBe(true);
    expect(d.bazingaRequired).toBe(false);
  });
  it("requires BAZINGA above ₹100", () => {
    expect(evaluateFounderInstruction({ ...base, authenticated: true, instructionText: "Give Ravi 200 off", instruction: exception(200) }).allowed).toBe(false);
    const ok = evaluateFounderInstruction({ ...base, authenticated: true, instructionText: "BAZINGA — give Ravi 200 off for his school team", instruction: exception(200) });
    expect(ok.allowed).toBe(true);
    expect(ok.effect).toMatchObject({ finalPrice: 399 });
  });
  it("is case-sensitive and must be a whole word", () => {
    expect(containsOverridePhrase("bazinga")).toBe(false);
    expect(containsOverridePhrase("Bazinga")).toBe(false);
    expect(containsOverridePhrase("XBAZINGAX")).toBe(false);
    expect(containsOverridePhrase("ok BAZINGA.")).toBe(true);
  });
  it("only authorises the specific change requested", () => {
    const d = evaluateFounderInstruction({ ...base, authenticated: true, instructionText: "BAZINGA set price", instruction: { type: "set_official_price", price: 649 } });
    expect(d.effect).toEqual({ from: 599, to: 649 });
    expect(evaluateFounderInstruction({ ...base, authenticated: true, instructionText: "set price please", instruction: { type: "set_official_price", price: 649 } }).allowed).toBe(false);
    expect(evaluateFounderInstruction({ ...base, authenticated: true, instructionText: "BAZINGA", instruction: exception(700) }).allowed).toBe(false);
  });
  it("generates unambiguous codes", () => {
    expect(newApprovalCode()).toMatch(/^PB-[A-HJ-NP-Z2-9]{6}$/);
  });
});

describe("Commercial policy", () => {
  it("offers are capped at the discount limit", () => {
    expect(checkOfferAmount(100, 100)).toBeNull();
    expect(checkOfferAmount(101, 100)).toMatch(/cannot exceed/);
  });
  it("allows multiples of the official price only", () => {
    const cc = { ...base, offers: [], approval: null };
    expect(allowedUnitPrices(cc)).toEqual([599]);
    expect(checkReplyMoney("5 packs cost ₹2,995", cc)).toEqual([]);
    expect(checkReplyMoney("only Rs 450 for you", cc).length).toBe(1);
    expect(checkReplyMoney("₹100 off today", cc).length).toBe(1);
  });
  it("guard flags bargaining, guarantees and stock claims but not negated statements", () => {
    const cc = { ...base, offers: [], approval: null };
    expect(guardReply("I can give you a better price", cc, DEFAULT_FEATURES).ok).toBe(false);
    expect(guardReply("Every pack is guaranteed to have a God!", cc, DEFAULT_FEATURES).ok).toBe(false);
    expect(guardReply("We can't guarantee any specific card.", cc, DEFAULT_FEATURES).ok).toBe(true);
    expect(guardReply("Only 3 left in stock!", cc, DEFAULT_FEATURES).ok).toBe(false);
    expect(guardReply("Order tracking isn't available.", cc, DEFAULT_FEATURES).ok).toBe(true);
    expect(guardReply("I'm happy to help with the rules.", cc, DEFAULT_FEATURES).ok).toBe(true);
  });
});

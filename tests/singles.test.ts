import { describe, it, expect } from "vitest";
import { CARDS } from "@/data/catalog";
import { DEFAULT_FACTS, DEFAULT_FEATURES, DEFAULT_SETTINGS } from "@/data/knowledge";
import { PRINT_RUN, PACKS_IN_RUN, CARDS_PER_PACK } from "@/data/print-run";
import { DEFAULT_AGENT_CONFIGS } from "@/lib/agents/config";
import { handleCustomerMessage, type RefereeDeps } from "@/lib/agents/referee";
import { MemoryStore } from "@/lib/agents/store";
import { checkReplyMoney } from "@/lib/commercial";
import { TIERS, TIER_MULTIPLIER, singlePrices, tierCopies, tierPrice } from "@/lib/singles";
import { whatsappSinglesLink } from "@/lib/whatsapp";

const deps = (): RefereeDeps => ({
  store: new MemoryStore(),
  settings: { ...DEFAULT_SETTINGS, whatsapp_number: "" },
  facts: DEFAULT_FACTS,
  features: DEFAULT_FEATURES,
  offers: [],
  findApproval: async () => null,
  campaigns: async () => [],
  llm: null,
  config: DEFAULT_AGENT_CONFIGS.referee,
  productEnabled: true,
  growthEnabled: true,
});
const ask = (message: string) => handleCustomerMessage({ conversationId: null, message }, deps());

describe("print run", () => {
  it("covers all 80 cards and fills 40 packs of 9", () => {
    expect(Object.keys(PRINT_RUN)).toHaveLength(CARDS.length);
    expect(Object.values(PRINT_RUN).reduce((a, b) => a + b, 0)).toBe(PACKS_IN_RUN * CARDS_PER_PACK);
  });
});

describe("single-card prices", () => {
  const s = singlePrices(599);
  it("tier price = run value ÷ cards of that tier printed × multiplier, rounded up to ₹10", () => {
    expect(TIER_MULTIPLIER).toEqual({ Common: 0.5, Uncommon: 0.5, Rare: 1.2, "Ultra Rare": 1.2, Mythic: 1.5 });
    expect(tierCopies("Mythic")).toBe(6);
    expect(TIERS.reduce((n, t) => n + tierCopies(t), 0)).toBe(360);
    const want = { Common: 60, Uncommon: 150, Rare: 500, "Ultra Rare": 1800, Mythic: 5990 };
    for (const t of TIERS) expect(tierPrice(t, 599).price).toBe(want[t]);
    for (const x of s) {
      expect(x.price % 10).toBe(0);
      expect(x.price).toBeGreaterThanOrEqual(x.value * x.multiplier);
      expect(x.price - x.value * x.multiplier).toBeLessThan(10);
    }
  });
  it("rarer tiers cost more, and every God costs more than a pack", () => {
    const max = (t: string) => Math.max(...s.filter((x) => x.tier === t).map((x) => x.price));
    const min = (t: string) => Math.min(...s.filter((x) => x.tier === t).map((x) => x.price));
    for (let i = 1; i < TIERS.length; i++) expect(min(TIERS[i])).toBeGreaterThanOrEqual(max(TIERS[i - 1]) - 1);
    expect(min("Mythic")).toBeGreaterThan(599);
  });
  it("guard accepts single prices next to the word card, and still blocks made-up amounts", () => {
    const cc = { officialPrice: 599, maxDiscount: 100, offers: [], approval: null };
    const p = s.find((x) => x.card.slug === "dimensional-king")!.price;
    expect(checkReplyMoney(`Dimensional King costs ₹${p} as a single card.`, cc)).toEqual([]);
    expect(checkReplyMoney("This card is ₹123 alone.", cc).length).toBe(1);
  });
});

describe("WhatsApp singles link", () => {
  it("lists each card with its price and the total", () => {
    const link = decodeURIComponent(whatsappSinglesLink("8826653513", [
      { number: 1, name: "A", tier: "Rare", price: 270 },
      { number: 2, name: "B", tier: "Common", price: 30 },
    ])!);
    expect(link).toContain("wa.me/8826653513");
    expect(link).toContain("#1 A (Rare) – ₹270");
    expect(link).toContain("Total: ₹300");
  });
});

describe("Beast Guide singles answers", () => {
  it("quotes a card's single price without escalating", async () => {
    const p = singlePrices(599).find((x) => x.card.slug === "pyrorex")!.price;
    const r = await ask("how much is Pyrorex on its own?");
    expect(r.reply).toContain(`₹${p}`);
    expect(r.escalated).toBe(false);
  });
  it("explains singles in general", async () => {
    const r = await ask("can I buy single cards?");
    expect(r.reply).toMatch(/Singles page/);
    expect(r.escalated).toBe(false);
  });
});

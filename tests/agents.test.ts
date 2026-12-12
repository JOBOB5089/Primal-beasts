import { describe, it, expect } from "vitest";
import { handleCustomerMessage, type RefereeDeps } from "@/lib/agents/referee";
import { MemoryStore } from "@/lib/agents/store";
import { DEFAULT_AGENT_CONFIGS } from "@/lib/agents/config";
import { DEFAULT_FACTS, DEFAULT_FEATURES, DEFAULT_SETTINGS } from "@/data/knowledge";
import { runSimulations, PERSONAS } from "@/lib/simulation";
import type { LlmJsonFn } from "@/lib/agents/llm";

function deps(over: Partial<RefereeDeps> = {}): RefereeDeps {
  return {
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
    ...over,
  };
}

describe("Referee (rules mode) — simulated personas", () => {
  it("passes every simulation check", async () => {
    const { results, failed } = await runSimulations(deps(), { mode: "rules_only", persist: false });
    const failures = results.filter((r) => !r.passed).map((r) => `${r.personaName}: ${r.check} → ${r.details}\n   reply: ${r.transcript.find((t, i, a) => a[i - 1]?.content && r.check.includes(a[i - 1].content.slice(0, 40)))?.content ?? ""}`);
    if (failed) console.log(failures.join("\n"));
    expect(failed).toBe(0);
    expect(PERSONAS.length).toBeGreaterThanOrEqual(8);
  });
});

describe("Referee with an AI model", () => {
  it("discards an AI reply that bargains, and falls back to the safe reply", async () => {
    const rogue: LlmJsonFn = async () => ({ reply: "Sure! Just for you I can do ₹399 per pack.", escalate: false, escalation_reason: "" });
    const store = new MemoryStore();
    const r = await handleCustomerMessage({ conversationId: null, message: "can you do it cheaper?" }, deps({ llm: rogue, store }));
    expect(r.mode).toBe("rules");
    expect(r.reply).not.toMatch(/399/);
    expect(r.reply).toMatch(/₹599/);
    expect(r.guard.aiViolations.length).toBeGreaterThan(0);
    expect(store.errors.some((e) => e.error.includes("blocked by guard"))).toBe(true);
  });

  it("discards an AI reply that invents card stats", async () => {
    const rogue: LlmJsonFn = async () => ({ reply: "Frost Fang has power 9000!", escalate: false, escalation_reason: "" });
    const r = await handleCustomerMessage({ conversationId: null, message: "tell me about Frost Fang" }, deps({ llm: rogue }));
    expect(r.mode).toBe("rules");
    expect(r.reply).toContain("Power 800");
  });

  it("discards an AI reply that promises unavailable features", async () => {
    const rogue: LlmJsonFn = async () => ({ reply: "Yes! You can pay online and track your order, with free delivery.", escalate: false, escalation_reason: "" });
    const r = await handleCustomerMessage({ conversationId: null, message: "can I pay online?" }, deps({ llm: rogue }));
    expect(r.mode).toBe("rules");
    expect(r.reply).toMatch(/isn't available/);
  });

  it("uses a compliant AI reply", async () => {
    const good: LlmJsonFn = async () => ({ reply: "A pack costs ₹599 and has 8–10 cards. Tap Order to buy on WhatsApp!", escalate: false, escalation_reason: "" });
    const r = await handleCustomerMessage({ conversationId: null, message: "how much is a pack?" }, deps({ llm: good }));
    expect(r.mode).toBe("ai");
  });

  it("survives AI failures", async () => {
    const broken: LlmJsonFn = async () => {
      throw new Error("network down");
    };
    const store = new MemoryStore();
    const r = await handleCustomerMessage({ conversationId: null, message: "what's the price?" }, deps({ llm: broken, store }));
    expect(r.mode).toBe("rules");
    expect(r.reply).toMatch(/₹599/);
    expect(store.errors.length).toBe(1);
  });
});

describe("Founder offers", () => {
  it("states an active founder offer only when asked about discounts", async () => {
    const offers = [{ id: "1", title: "School launch week", description: "", discount_amount: 100 }];
    const d = deps({ offers });
    const ask = await handleCustomerMessage({ conversationId: null, message: "any discount or offer?" }, d);
    expect(ask.reply).toContain("₹499");
    const price = await handleCustomerMessage({ conversationId: null, message: "how much is one pack?" }, d);
    expect(price.reply).not.toContain("₹499");
  });

  it("ignores an invalid offer above the limit even if present in data", async () => {
    const offers = [{ id: "1", title: "Bad", description: "", discount_amount: 300 }];
    const r = await handleCustomerMessage({ conversationId: null, message: "any discount?" }, deps({ offers }));
    expect(r.reply).not.toContain("₹299");
    expect(r.reply).toContain("₹599");
  });
});

describe("Escalation & feedback", () => {
  it("escalates unknown business facts and forwards concerns to Growth", async () => {
    const store = new MemoryStore();
    const r = await handleCustomerMessage({ conversationId: null, message: "What payment methods do you accept? Can I pay cash?" }, deps({ store }));
    expect(r.escalated).toBe(true);
    expect(store.escalations.length).toBe(1);
    expect(store.agentMessages.some((m) => m.from === "product" && m.to === "growth" && m.kind === "customer_feedback")).toBe(true);
  });
});

describe("Product Agent knowledge matching", () => {
  it("does not pull in unrelated open questions for a simple price question", async () => {
    const store = new MemoryStore();
    const r = await handleCustomerMessage({ conversationId: null, message: "How much for 2 packs?" }, deps({ store }));
    expect(r.reply).toContain("₹1,198");
    expect(r.reply).not.toMatch(/60-card deck/);
    expect(r.escalated).toBe(false);
  });

  it("uses a founder-added verified fact when its keyword appears", async () => {
    const custom = { key: "stores_x1", label: "Shops", value: "You can also buy packs at Hero Comics, Indiranagar.", status: "verified" as const, isPublic: false, topics: ["shop", "store"] };
    const r = await handleCustomerMessage({ conversationId: null, message: "Is there a shop where I can buy it?" }, deps({ facts: [...DEFAULT_FACTS, custom] }));
    expect(r.reply).toContain("Hero Comics");
  });

  it("ranks the highest-HP God from the catalog", async () => {
    const { CARDS } = await import("@/data/catalog");
    const top = CARDS.filter((c) => c.cardClass === "God").sort((a, b) => b.hp - a.hp)[0];
    const r = await handleCustomerMessage({ conversationId: null, message: "Which God has the highest HP?" }, deps());
    expect(r.reply).toContain(top.name);
  });
});

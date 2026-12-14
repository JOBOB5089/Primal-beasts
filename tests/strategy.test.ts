import { describe, it, expect } from "vitest";
import { CARDS } from "@/data/catalog";
import { DEFAULT_FACTS, DEFAULT_FEATURES, DEFAULT_SETTINGS } from "@/data/knowledge";
import { DEFAULT_AGENT_CONFIGS } from "@/lib/agents/config";
import { guardReply } from "@/lib/agents/guard";
import { handleCustomerMessage, type RefereeDeps } from "@/lib/agents/referee";
import { MemoryStore } from "@/lib/agents/store";
import {
  analyzeGameQuestion,
  attacksOf,
  bestTeam,
  countersText,
  matchup,
  matchupText,
  teamCheck,
  turnsToKo,
  POWER_CAP,
} from "@/lib/game/strategy";
import { MAX_PACKS_PER_ORDER, whatsappOrderLink } from "@/lib/whatsapp";

const card = (slug: string) => {
  const c = CARDS.find((x) => x.slug === slug);
  if (!c) throw new Error(`no card ${slug}`);
  return c;
};
const cc = { officialPrice: 599, maxDiscount: 100, offers: [], approval: null };

function deps(): RefereeDeps {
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
  };
}
const ask = async (message: string) => handleCustomerMessage({ conversationId: null, message }, deps());

describe("game engine", () => {
  it("parses attacks for every card", () => {
    for (const c of CARDS) for (const a of attacksOf(c)) expect(a.cost).toBeGreaterThanOrEqual(0);
    expect(CARDS.some((c) => attacksOf(c).length > 0)).toBe(true);
  });

  it("finds a KO plan that respects 1 energy per turn", () => {
    const p = turnsToKo(card("pyrorex"), card("hydrakeel"));
    expect(p.turns).not.toBeNull();
    for (const s of p.steps) expect(s.turn).toBeGreaterThan(0);
    // Damage of the plan must reach the defender's HP (or end with an instant KO).
    const dmg = p.steps.reduce((t, s) => (s.damage === "KO" ? Infinity : t + s.damage), 0);
    expect(dmg).toBeGreaterThanOrEqual(card("hydrakeel").hp);
  });

  it("gives a consistent matchup verdict", () => {
    const m = matchup(card("nebulisk"), card("titanis-rex"));
    const a = turnsToKo(card("nebulisk"), card("titanis-rex")).turns!;
    const b = turnsToKo(card("titanis-rex"), card("nebulisk")).turns!;
    expect(matchupText(m)).toContain(a < b ? "Nebulisk wins" : b < a ? "Titanis Rex wins" : "race");
  });

  it("checks rule 8 and rule 4 for teams", () => {
    expect(teamCheck([card("dimensional-king")]).legal).toBe(true);
    expect(teamCheck([card("dimensional-king"), card("pebble-scout")]).legal).toBe(false);
    const t = bestTeam(CARDS.filter((c) => c.cardClass === "Dragon"))!;
    const sum = t.cards.reduce((s, c) => s + c.power, 0);
    expect(sum).toBe(t.total);
    expect(t.cards.length).toBeLessThanOrEqual(3);
    expect(sum).toBeLessThan(POWER_CAP + 1);
  });

  it("routes questions to the right kind of analysis", () => {
    const k = (m: string) => analyzeGameQuestion(m, CARDS.filter((c) => m.toLowerCase().includes(c.name.toLowerCase())))?.kind ?? null;
    expect(k("Who wins, Pyrorex vs Hydrakeel?")).toBe("matchup");
    expect(k("How do I beat Dimensional King?")).toBe("counter");
    expect(k("Can I play Voidrake and Infernyx together?")).toBe("team_check");
    expect(k("best dragon team")).toBe("best_team");
    expect(k("Which attack should I use with Frost Fang?")).toBe("attack_advice");
    expect(k("Tell me about Pyrorex")).toBeNull();
  });
});

describe("computed answers never trip the reply guard", () => {
  it("matchups across many pairs", () => {
    const bad: string[] = [];
    for (let i = 0; i < CARDS.length; i += 3)
      for (let j = 1; j < CARDS.length; j += 7) {
        if (i === j) continue;
        const text = matchupText(matchup(CARDS[i], CARDS[j]));
        const g = guardReply(text, cc, DEFAULT_FEATURES);
        if (!g.ok) bad.push(`${CARDS[i].name} vs ${CARDS[j].name}: ${g.violations.join("; ")}`);
      }
    expect(bad).toEqual([]);
  });

  it("counters for every card", () => {
    const bad = CARDS.map((c) => [c.name, guardReply(countersText(c), cc, DEFAULT_FEATURES)] as const).filter(([, g]) => !g.ok);
    expect(bad.map(([n, g]) => `${n}: ${g.violations}`)).toEqual([]);
  });
});

describe("Beast Guide end to end (rules mode)", () => {
  it("answers a matchup with a worked plan, without escalating", async () => {
    const r = await ask("Who wins, Pyrorex vs Hydrakeel?");
    expect(r.reply).toMatch(/knocks out Hydrakeel in \d+ turns/);
    expect(r.reply).toMatch(/Verdict/);
    expect(r.escalated).toBe(false);
  });

  it("does not treat 'better than' between two cards as a comparison with other games", async () => {
    const r = await ask("Is Nebulisk better than Titanis Rex?");
    expect(r.reply).not.toMatch(/other games/);
    expect(r.reply).toMatch(/Verdict/);
  });

  it("gives rule-based tips for general strategy questions", async () => {
    const r = await ask("any tips to beat my brother?");
    expect(r.reply).toMatch(/rule 8/);
    expect(r.escalated).toBe(false);
  });

  it("politely declines non-game topics without escalating", async () => {
    const r = await ask("can you solve my maths homework: what is 12 x 13?");
    expect(r.reply).toMatch(/only help with the game/);
    expect(r.escalated).toBe(false);
  });
});

describe("ordering up to 6 packs", () => {
  it("clamps WhatsApp links to the per-order limit", () => {
    expect(MAX_PACKS_PER_ORDER).toBe(6);
    const link = decodeURIComponent(whatsappOrderLink("8826653513", { quantity: 9, price: 599 })!);
    expect(link).toContain("6 packs × ₹599 = ₹3,594");
  });

  it("quotes totals up to 6 packs and escalates bigger orders", async () => {
    const six = await ask("I want 6 packs, how much?");
    expect(six.reply).toContain("₹3,594");
    expect(six.escalated).toBe(false);
    const ten = await ask("can I order 10 packs?");
    expect(ten.reply).toMatch(/up to 6 packs per order/);
    expect(ten.escalated).toBe(true);
  });
});

describe("rule 15 (bench swap)", () => {
  it("the guide explains it and labels it as new", async () => {
    const r = await ask("can my benched player swap with an active player?");
    expect(r.reply).toMatch(/Rule 15: A benched player may swap places with an active player, but the player who swaps in must wait 1 turn before it can attack/);
    expect(r.reply).toMatch(/new rule from the founder/);
    expect(r.escalated).toBe(false);
  });
});

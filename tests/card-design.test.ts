import { describe, expect, it } from "vitest";
import { CARDS } from "@/data/catalog";
import { cardDesign } from "@/lib/card-design";

describe("generated card designs", () => {
  it("is deterministic per card", () => {
    const a = cardDesign(CARDS[0]);
    expect(cardDesign({ ...CARDS[0] })).toEqual(a);
  });

  it("gives every one of the 80 cards a distinct design", () => {
    const sigs = new Set(CARDS.map((c) => {
      const d = cardDesign(c);
      return JSON.stringify([d.archetype, d.palette.base, d.parts, d.motifItems.length, d.orb]);
    }));
    expect(sigs.size).toBe(CARDS.length);
  });

  it("uses class-appropriate sigils and element motifs", () => {
    for (const c of CARDS) {
      const d = cardDesign(c);
      if (c.cardClass === "Dragon") expect(d.archetype).toBe("dragon");
      if (c.cardClass === "Dinosaur") expect(d.archetype).not.toBe("dragon");
      expect(d.god).toBe(c.cardClass === "God");
      expect(d.foil).toBeGreaterThanOrEqual(0.35);
      expect(d.foil).toBeLessThanOrEqual(1);
    }
    expect(cardDesign(CARDS.find((c) => c.slug === "pyrorex")!).archetype).toBe("rex");
    expect(cardDesign(CARDS.find((c) => c.slug === "frost-fang")!).motif).toBe("shards");
  });
});

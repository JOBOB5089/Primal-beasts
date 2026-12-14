import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { CARDS, ITEMS, familyOf, movesOf } from "@/data/catalog";
import { RULES, QUICK_START } from "@/data/rules";

describe("Card data matches the master workbook", () => {
  it("has 80 numbered cards 1–80 with unique slugs", () => {
    expect(CARDS.map((c) => c.number)).toEqual(Array.from({ length: 80 }, (_, i) => i + 1));
    expect(new Set(CARDS.map((c) => c.slug)).size).toBe(80);
  });
  it("has 37 dragons, 37 dinosaurs, 6 gods", () => {
    const count = (k: string) => CARDS.filter((c) => c.cardClass === k).length;
    expect([count("Dragon"), count("Dinosaur"), count("God")]).toEqual([37, 37, 6]);
  });
  it("every card has power, HP, signature attack and a known element family", () => {
    for (const c of CARDS) {
      expect(c.power).toBeGreaterThan(0);
      expect(c.hp).toBeGreaterThan(0);
      expect(c.signatureAttack).not.toBeNull();
      expect(familyOf(c.element).name).not.toBe("Other");
      expect(movesOf(c).length).toBeGreaterThanOrEqual(1);
    }
  });
  it("re-reading the workbook gives identical raw attack text (nothing rewritten)", () => {
    const out = execFileSync("python3", [
      "-I",
      "-c",
      `import openpyxl,json
ws=openpyxl.load_workbook('data/Primal_beasts.xlsx').active
rows=[r for r in ws.iter_rows(values_only=True)][1:]
print(json.dumps([[r[0],r[6],r[8],r[9],r[5],r[10]] for r in rows if isinstance(r[0],(int,float))]))`,
    ]).toString();
    const raw = JSON.parse(out) as [number, string, string | null, string | null, number, number][];
    for (const [n, sig, a1, a2, power, hp] of raw) {
      const c = CARDS[n - 1];
      expect(c.signatureAttack?.raw).toBe(sig.trim());
      expect(c.attack1?.raw ?? null).toBe(a1?.trim() ?? null);
      expect(c.attack2?.raw ?? null).toBe(a2?.trim() ?? null);
      expect([c.power, c.hp]).toEqual([power, hp]);
    }
  });
  it("applies only the founder-approved corrections", () => {
    expect(CARDS.find((c) => c.number === 68)!.name).toBe("Aqua Wyrm");
    expect(CARDS.find((c) => c.number === 66)!.subspecies).toBe("Giganotosaurus");
    expect(CARDS.find((c) => c.number === 75)!.name).toBe("Nigeradon");
    expect(CARDS.filter((c) => c.corrections.length).map((c) => c.number).sort()).toEqual([66, 68]);
  });
  it("omits only the two time-related items", () => {
    expect(ITEMS.length).toBe(35);
    expect(ITEMS.find((i) => /chrono/i.test(i.name))).toBeUndefined();
  });
  it("keeps all 14 printed rules and 5 quick start steps", () => {
    expect(RULES.map((r) => r.number)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(QUICK_START.length).toBe(5);
  });
});

describe("Marketing copy claims are backed by the card data", () => {
  const types = (cls: string) => {
    const t = { dragon: 0, dino: 0, other: 0 };
    for (const c of CARDS.filter((x) => x.cardClass === cls))
      for (const { move } of movesOf(c)) for (const k of move.cost) (t as Record<string, number>)[/dragon/i.test(k.type) ? "dragon" : /dino/i.test(k.type) ? "dino" : "other"] += k.count;
    return t;
  };
  it("most Dragon attack energy is dragon energy, most Dinosaur attack energy is dino energy", () => {
    const d = types("Dragon");
    const n = types("Dinosaur");
    expect(d.dragon).toBeGreaterThan(d.dino + d.other);
    expect(n.dino).toBeGreaterThan(n.dragon + n.other);
  });
  it("Dragon power range is Pebble Scout (100) to Voidrake (1320)", () => {
    const dr = CARDS.filter((c) => c.cardClass === "Dragon").sort((a, b) => a.power - b.power);
    expect([dr[0].name, dr[0].power]).toEqual(["Pebble Scout", 100]);
    expect([dr.at(-1)!.name, dr.at(-1)!.power]).toEqual(["Voidrake", 1320]);
  });
  it("Gods range from 1200 to 2000 power", () => {
    const g = CARDS.filter((c) => c.cardClass === "God").map((c) => c.power);
    expect(Math.min(...g)).toBe(1200);
    expect(Math.max(...g)).toBe(2000);
  });
  it("Pyrorex is a Tyrannosaurus Rex; Spinosaurus and Therizinosaurus appear as subspecies", () => {
    expect(CARDS.find((c) => c.name === "Pyrorex")?.subspecies).toMatch(/Tyrannosaurus Rex/i);
    const subs = CARDS.map((c) => c.subspecies ?? "").join("|");
    expect(subs).toMatch(/Spinosaurus/);
    expect(subs).toMatch(/Therizinosaurus/);
  });
  it("all 6 Gods have a signature attack and 5 of them are once per game", () => {
    const gods = CARDS.filter((c) => c.cardClass === "God");
    expect(gods.every((c) => c.signatureAttack)).toBe(true);
    expect(gods.filter((c) => /can'?t (play|use) this attack again|cannot (play|use) this attack again/i.test(c.signatureAttack!.raw)).length).toBe(5);
  });
});

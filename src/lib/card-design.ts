import { familyOf, type Card } from "@/data/catalog";

/**
 * Deterministic, per-card generated design. Every card gets its own palette, element backdrop, creature sigil
 * and particle field, seeded from its slug + number, so the same card always looks the same (server and client).
 *
 * This is decorative only. It never changes game data, and foil strength is derived from Power purely for looks —
 * it is NOT a rarity or pull-rate signal.
 */

export type Motif = "flames" | "shards" | "waves" | "leaves" | "smoke" | "stars" | "gears" | "rocks" | "bolts" | "burst" | "rays";
export type Archetype =
  | "dragon"
  | "rex"
  | "horned"
  | "armored"
  | "longneck"
  | "flyer"
  | "marine"
  | "crested"
  | "raptor"
  | "sail"
  | "clawed"
  | "titan";

export interface Palette {
  base: string;
  light: string;
  dark: string;
  deep: string;
  accent: string;
  eye: string;
  bone: string;
  bg: string;
}

export interface MotifItem {
  x: number;
  y: number;
  s: number;
  r: number;
  o: number;
}

export interface CardDesign {
  seed: number;
  motif: Motif;
  archetype: Archetype;
  god: boolean;
  palette: Palette;
  /** Seeded part choices, each a small integer variant or a scale factor. */
  parts: {
    horn: number;
    wing: number;
    crest: number;
    spikes: number;
    eye: number;
    marking: number;
    jaw: number;
    headW: number;
    headH: number;
    tilt: number;
    crown: number;
    rays: number;
  };
  motifItems: MotifItem[];
  particles: { x: number; y: number; r: number; o: number; d: number }[];
  orb: { x: number; y: number; r: number };
  /** 0.35–1, visual only. */
  foil: number;
}

// ---------- seeded RNG ----------
function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- colour helpers ----------
function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s * 100, l * 100];
}
export function hsl(h: number, s: number, l: number) {
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  return `hsl(${Math.round(((h % 360) + 360) % 360)} ${Math.round(clamp(s, 0, 100))}% ${Math.round(clamp(l, 0, 100))}%)`;
}

// ---------- mappings ----------
const MOTIF_BY_FAMILY: Record<string, Motif> = {
  Fire: "flames",
  Ice: "shards",
  Nature: "leaves",
  Water: "waves",
  Dark: "smoke",
  "Cosmic/Celestial": "stars",
  Metal: "gears",
  Earth: "rocks",
  "Wind/Lightning": "bolts",
  Fighting: "burst",
  "God elements": "rays",
};

const ARCHETYPE_BY_SUBSPECIES: Record<string, Archetype> = {
  "Tyrannosaurus Rex": "rex",
  Carcharodontosaurus: "rex",
  Tarbosaurus: "rex",
  Allosaurus: "rex",
  Giganotosaurus: "rex",
  Ceratosaurus: "rex",
  Carnotaurus: "rex",
  Triceratops: "horned",
  Styracosaurus: "horned",
  Pachyrhinosaurus: "horned",
  Ankylosaurus: "armored",
  Euoplocephalus: "armored",
  Brachiosaurus: "longneck",
  Apatosaurus: "longneck",
  Quetzalcoatlus: "flyer",
  Pteranodon: "flyer",
  Microraptor: "flyer",
  Mosasaurus: "marine",
  Elasmosaurus: "marine",
  Dilophosaurus: "crested",
  Parasaurolophus: "crested",
  Lambeosaurus: "crested",
  Iguanodon: "crested",
  Utahraptor: "raptor",
  Velociraptor: "raptor",
  Deinonychus: "raptor",
  Troodon: "raptor",
  Dakotaraptor: "raptor",
  Spinosaurus: "sail",
  Acrocanthosaurus: "sail",
  Therizinosaurus: "clawed",
};

const FALLBACK_DINO: Archetype[] = ["rex", "raptor", "horned", "armored", "crested"];

export function archetypeOf(card: Pick<Card, "cardClass" | "subspecies">, rnd: () => number): Archetype {
  if (card.subspecies && ARCHETYPE_BY_SUBSPECIES[card.subspecies]) return ARCHETYPE_BY_SUBSPECIES[card.subspecies];
  if (card.cardClass === "Dragon") return "dragon";
  if (card.cardClass === "God") return "titan";
  return FALLBACK_DINO[Math.floor(rnd() * FALLBACK_DINO.length)];
}

const cache = new Map<string, CardDesign>();

export function cardDesign(card: Pick<Card, "slug" | "number" | "cardClass" | "subspecies" | "element" | "power">): CardDesign {
  const hit = cache.get(card.slug);
  if (hit) return hit;
  const seed = hash(`${card.slug}#${card.number}`);
  const rnd = mulberry32(seed);
  const int = (n: number) => Math.floor(rnd() * n);
  const range = (a: number, b: number) => a + rnd() * (b - a);

  const fam = familyOf(card.element);
  const motif = MOTIF_BY_FAMILY[fam.name] ?? "stars";
  const archetype = archetypeOf(card, rnd);
  const god = card.cardClass === "God";

  // Palette: family hue, nudged per card so neighbours in the same element still differ.
  const [h0, s0, l0] = hexToHsl(fam.color);
  const metal = fam.name === "Metal";
  const h = h0 + range(-16, 16);
  const s = metal ? range(8, 22) : Math.max(45, s0 + range(-12, 6));
  const l = Math.min(62, Math.max(44, l0 + range(-8, 4)));
  const accentShift = god ? 0 : [150, 180, 210, 30, -30][int(5)];
  const palette: Palette = {
    base: hsl(h, s, l),
    light: hsl(h + 8, s, Math.min(82, l + 22)),
    dark: hsl(h - 6, s, l - 22),
    deep: hsl(h - 10, Math.min(s, 70), 7),
    accent: god ? hsl(45, 92, 60) : hsl(h + accentShift, Math.max(60, s), 60),
    eye: [hsl(h + 180, 100, 62), hsl(50, 100, 60), hsl(h, 100, 70), hsl(0, 0, 98)][int(4)],
    bone: hsl(h + 30, 14, int(2) ? 88 : 72),
    bg: hsl(h, Math.min(s, 60), 18),
  };

  const parts = {
    horn: int(4),
    wing: int(3),
    crest: int(3),
    spikes: 2 + int(4),
    eye: int(3),
    marking: int(4),
    jaw: int(3),
    headW: range(0.9, 1.12),
    headH: range(0.92, 1.08),
    tilt: range(-5, 5),
    crown: int(3),
    rays: 8 + int(8),
  };

  const motifItems: MotifItem[] = Array.from({ length: 7 + int(6) }, () => ({
    x: range(4, 96),
    y: range(4, 96),
    s: range(0.6, 1.5),
    r: range(-40, 40),
    o: range(0.18, 0.5),
  }));

  const particles = Array.from({ length: 8 + int(8) }, () => ({
    x: range(6, 94),
    y: range(8, 92),
    r: range(0.4, 1.4),
    o: range(0.35, 0.9),
    d: range(0, 4),
  }));

  const design: CardDesign = {
    seed,
    motif,
    archetype,
    god,
    palette,
    parts,
    motifItems,
    particles,
    orb: { x: range(36, 64), y: range(30, 46), r: range(24, 34) },
    foil: Math.round((0.35 + 0.65 * Math.min(1, card.power / 2000)) * 100) / 100,
  };
  cache.set(card.slug, design);
  return design;
}

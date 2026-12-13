/**
 * Card + item catalog. Data comes from src/data/generated/*.json, produced from the master workbook by
 * `npm run import:workbook`. Never hand-edit card statistics here — change the workbook and re-import.
 */
import cardsJson from "./generated/cards.json";
import itemsJson from "./generated/items.json";
import elementsJson from "./generated/elements.json";
import artworkJson from "./generated/artwork.json";

export type EnergyType = "dragon" | "dino";
export type CardClass = "Dragon" | "Dinosaur" | "God";

export interface Move {
  raw: string;
  kind: "attack" | "ability";
  cost: { count: number; type: EnergyType }[];
  name: string;
  effect: string;
  damage: { base: number; modifier: "+" | "x" | null } | null;
}

export interface Card {
  number: number;
  name: string;
  slug: string;
  subspecies: string | null;
  cardClass: CardClass;
  element: string;
  power: number;
  hp: number;
  signatureAttack: Move | null;
  attack1: Move | null;
  attack2: Move | null;
  corrections: { field: string; workbook: string; approved: string }[];
  clarification: string | null;
}

export interface Item {
  number: number;
  name: string;
  slug: string;
  rarity: string;
  ability: string;
}

export const CARDS: Card[] = (cardsJson as unknown as Card[]).slice().sort((a, b) => a.number - b.number);
export const ITEMS: Item[] = itemsJson as Item[];

/** Rarity order exactly as used in the workbook (lowest → highest). */
export const RARITY_ORDER = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Divine", "Divine Artifact"];

export const CLASSES: CardClass[] = ["Dragon", "Dinosaur", "God"];

// ---------- Elements ----------
const WORKBOOK_FAMILIES = (elementsJson as { families: Record<string, string[]> }).families;

/** Family display names. "Ice " in the workbook header has a trailing space; trimmed on import. */
export const ELEMENT_FAMILIES: { name: string; members: string[]; color: string }[] = [
  { name: "Fire", members: ["Fire", ...WORKBOOK_FAMILIES["Fire"]], color: "#ff5a1f" },
  { name: "Ice", members: ["Ice", ...WORKBOOK_FAMILIES["Ice"]], color: "#7fd6ff" },
  { name: "Nature", members: ["Nature", ...WORKBOOK_FAMILIES["Nature"]], color: "#43c22f" },
  { name: "Water", members: ["Water", ...WORKBOOK_FAMILIES["Water"]], color: "#2f8fff" },
  { name: "Dark", members: ["Dark", ...WORKBOOK_FAMILIES["Dark"]], color: "#9a6bff" },
  { name: "Cosmic/Celestial", members: ["Cosmic", "Celestial", ...WORKBOOK_FAMILIES["Cosmic/Celestial"]], color: "#d07cff" },
  { name: "Metal", members: ["Metal", ...WORKBOOK_FAMILIES["Metal"]], color: "#b4bcc4" },
  { name: "Earth", members: ["Earth", ...WORKBOOK_FAMILIES["Earth"]], color: "#c98f4c" },
  { name: "Wind/Lightning", members: ["Wind", "Lightning", ...WORKBOOK_FAMILIES["Wind/Lightning"]], color: "#ffd23f" },
  { name: "Fighting", members: ["Fighting", ...WORKBOOK_FAMILIES["Fighting"]], color: "#ff3b3b" },
  // Founder-approved separate group for the God-only elements that are not in the workbook element table.
  { name: "God elements", members: ["Dimensional Void", "Celestial Light", "Reality / Dimension", "Cosmic Ruin"], color: "#f5c542" },
];

export function familyOf(element: string) {
  return ELEMENT_FAMILIES.find((f) => f.members.includes(element)) ?? { name: "Other", members: [], color: "#9ca3af" };
}

export const ALL_ELEMENTS = Array.from(new Set(CARDS.map((c) => c.element))).sort();

// ---------- Artwork ----------
const ARTWORK = artworkJson as { cards: Record<string, string>; items: Record<string, string>; concept?: Record<string, string> };
/** Returns the official artwork path if an approved image file exists, else null (placeholder is shown). */
export function cardArtwork(card: Pick<Card, "slug">): string | null {
  return ARTWORK.cards[card.slug] ?? null;
}
/** Pre-rendered concept art (scripts/render-concept-art.tsx) for cards that have no official artwork yet. */
export function cardConceptArt(card: Pick<Card, "slug">): string | null {
  return ARTWORK.concept?.[card.slug] ?? null;
}
export function itemArtwork(item: Pick<Item, "slug">): string | null {
  return ARTWORK.items[item.slug] ?? null;
}

// ---------- Lookups ----------
export function getCard(slug: string) {
  return CARDS.find((c) => c.slug === slug) ?? null;
}
export function getItem(slug: string) {
  return ITEMS.find((i) => i.slug === slug) ?? null;
}
export function movesOf(card: Card): { label: string; move: Move }[] {
  const out: { label: string; move: Move }[] = [];
  if (card.signatureAttack) out.push({ label: "Signature attack", move: card.signatureAttack });
  if (card.attack1) out.push({ label: card.attack1.kind === "ability" ? "Ability" : "Attack 1", move: card.attack1 });
  if (card.attack2) out.push({ label: card.attack2.kind === "ability" ? "Ability" : "Attack 2", move: card.attack2 });
  return out;
}
export function formatCost(cost: Move["cost"]) {
  return cost.map((c) => `${c.count} ${c.type}`).join(" + ");
}
export function cardSummaryText(c: Card) {
  const lines = [
    `#${c.number} ${c.name}${c.subspecies ? ` (${c.subspecies})` : ""} — ${c.cardClass}, element ${c.element} (${familyOf(c.element).name} family), Power ${c.power}, HP ${c.hp}.`,
    ...movesOf(c).map(({ label, move }) => `${label}: ${move.raw}`),
  ];
  if (c.clarification) lines.push(`Clarification: ${c.clarification}`);
  return lines.join("\n");
}

import "server-only";
import { CARDS, ITEMS, CLASSES, ELEMENT_FAMILIES, cardSummaryText, familyOf, type Card, type Item } from "@/data/catalog";
import { QUICK_START, RULES, CLARIFICATIONS, WIN_CONDITION, type Rule } from "@/data/rules";
import { DEFAULT_FACTS, type Feature, type ProductFact } from "@/data/knowledge";

const BUILT_IN_FACTS = new Set(DEFAULT_FACTS.map((f) => f.key));
import type { Detected, Intent } from "./intents";

/**
 * PRODUCT AGENT — Chief Product Intelligence Officer.
 * Deterministic retrieval over the verified knowledge base (facts, cards, items, rules, feature statuses).
 * It never generates facts: it returns what is verified and lists what is unknown ("gaps") for escalation.
 */
export interface ProductBrief {
  facts: ProductFact[];
  gaps: ProductFact[];
  cards: Card[];
  rankedCards: { label: string; cards: Card[] } | null;
  listedCards: { label: string; cards: Card[] } | null;
  items: Item[];
  itemRulingRequested: boolean;
  rules: Rule[];
  quickStart: boolean;
  clarifications: { id: string; text: string }[];
  unavailableFeatures: Feature[];
}

const INTENT_FACTS: Partial<Record<Intent, string[]>> = {
  parent: ["audience", "players", "duration"],
  class_compare: ["classes"],
  deck: ["deck_from_packs", "energy_in_packs"],
  delivery: ["delivery"],
  payment: ["payment_methods"],
  refund: ["returns"],
  odds: ["pull_rates"],
  comparison: ["what_is"],
  how_to_play: ["players", "duration"],
};

const TOPIC_WORDS: Record<string, RegExp> = {
  age: /\b(age|ages|old|years)\b/i,
  players: /\b(players?|people|how many can play)\b/i,
  duration: /\b(how long|minutes|duration)\b/i,
  launch: /\b(launch|release|released|when (is|was) it out)\b/i,
  cards: /\b(how many cards|card set|all cards|total cards)\b/i,
  packaging: /\b(packaging|pouch|resealable|box)\b/i,
  contents: /\b(inside|contents?|what('?s| is| comes) in (a|the|each|one) pack|cards (in|per) (a|each|one) pack)\b/i,
  about: /\b(what is (primal beasts|this game|this|it)|what'?s (primal beasts|this game)|about the game|tell me about (primal beasts|the game))\b/i,
};

function esc(s: string) {
  return s.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
}

function pickFacts(all: ProductFact[], keys: Set<string>) {
  return all.filter((f) => keys.has(f.key));
}

export function productBrief(message: string, d: Detected, facts: ProductFact[], features: Feature[]): ProductBrief {
  const keys = new Set<string>();
  for (const i of d.intents) for (const k of INTENT_FACTS[i] ?? []) keys.add(k);
  for (const f of facts)
    for (const t of f.topics) {
      // Built-in topics use curated patterns; founder-added facts match their keywords literally.
      const re = BUILT_IN_FACTS.has(f.key) ? TOPIC_WORDS[t] : t.length >= 3 ? new RegExp(`\\b${esc(t)}`, "i") : null;
      if (re?.test(message)) keys.add(f.key);
    }
  const relevant = pickFacts(facts, keys);

  // Ranked / listed cards
  let classFilter: Card["cardClass"] | null = null;
  if (/\bgods?\b/i.test(message)) classFilter = "God";
  else if (/\bdragons?\b/i.test(message)) classFilter = "Dragon";
  else if (/\b(dinos?|dinosaurs?)\b/i.test(message)) classFilter = "Dinosaur";
  const pool = classFilter ? CARDS.filter((c) => c.cardClass === classFilter) : CARDS;
  let rankedCards: ProductBrief["rankedCards"] = null;
  if (d.intents.includes("strongest")) {
    const label = classFilter ? `${classFilter}s` : "all cards";
    if (/\bweakest\b/i.test(message)) rankedCards = { label: `Lowest power (${label})`, cards: [...pool].sort((a, b) => a.power - b.power).slice(0, 3) };
    else if (/\bmost hp\b|\bhighest hp\b/i.test(message)) rankedCards = { label: `Highest HP (${label})`, cards: [...pool].sort((a, b) => b.hp - a.hp).slice(0, 3) };
    else rankedCards = { label: `Highest power (${label})`, cards: [...pool].sort((a, b) => b.power - a.power).slice(0, 3) };
  }
  let listedCards: ProductBrief["listedCards"] = null;
  const typed = (name: string) =>
    new RegExp(`\\b${esc(name)}[- ]+(type|element|family|cards?|dragons?|dinos?|dinosaurs?|creatures?)\\b|\\b(type|element)\\s+${esc(name)}\\b`, "i").test(message);
  const element = [...new Set(CARDS.map((c) => c.element))].sort((a, b) => b.length - a.length).find(typed);
  const fam = ELEMENT_FAMILIES.find((f) => f.name !== "God elements" && f.name.split("/").some(typed));
  if (!rankedCards && !d.cards.length) {
    if (fam && (!element || fam.name.split("/").includes(element))) listedCards = { label: `${fam.name} family`, cards: CARDS.filter((c) => familyOf(c.element).name === fam.name) };
    else if (element) listedCards = { label: `${element} element`, cards: CARDS.filter((c) => c.element === element) };
    else if (classFilter && /\b(list|all|which|show|name)\b/i.test(message)) listedCards = { label: `${classFilter}s`, cards: pool };
  }
  if (d.intents.includes("class_compare")) keys.add("classes");

  // Rules
  const rules: Rule[] = [];
  const topicRe: Record<string, RegExp> = {
    swap: /\bswap\w*/i,
    energy: /\benerg(y|ies)\b/i,
    bench: /\bbench\w*/i,
    item: /\bitems?\b/i,
    hand: /\bhand\b/i,
    power: /\bpower\b|\b2001\b|\b2000\b/i,
    ko: /\bko\b|knock\w*|\bwin\w*\b/i,
    discard: /\bdiscard\w*/i,
    attack: /\battack\w*/i,
    draw: /\b(draw|pick)\w*/i,
    start: /\b(start|first turn|coin)\b/i,
    percentage: /\bpercent\w*|%/i,
    active: /\bactive\b|\bin play\b/i,
  };
  if (d.intents.includes("rules")) {
    const topics = Object.entries(topicRe).filter(([, re]) => re.test(message)).map(([t]) => t);
    for (const r of RULES) if (r.topics.some((t) => topics.includes(t))) rules.push(r);
  }
  const clarifications = CLARIFICATIONS.filter((c) => {
    if (c.id === "gods-count-ko") return /\b(ko|knock\w*|win\w*)\b/i.test(message) && (d.intents.includes("rules") || /\bgods?\b/i.test(message));
    if (c.id === "dimensional-king-rule-8") return (d.cards.some((x) => x.slug === "dimensional-king") && /\b(active|rule|power|play with)\b/i.test(message)) || /\b2001\b|sum of power/i.test(message);
    if (c.id === "ice-wall") return d.cards.some((x) => x.slug === "blizaratop");
    if (c.id === "mixed-energy") return d.cards.some((x) => ["speraptor", "sorlosaur", "a-raptor"].includes(x.slug));
    return false;
  });
  const quickStart = d.intents.includes("how_to_play") || (d.intents.includes("rules") && rules.length === 0 && !d.cards.length);

  const itemRulingRequested = d.items.length > 0 && /\b(how (does|do|would|will) .*(work|apply)|in (the |a )?(game|battle|match)|stack|what does .* do)\b/i.test(message);

  const lower = message.toLowerCase();
  const unavailableFeatures = features.filter(
    (f) => f.customerFacing && (f.status === "not_available" || f.status === "planned" || f.status === "in_development") && f.keywords.some((k) => new RegExp(`\\b${esc(k)}\\b`, "i").test(lower)),
  );

  const finalFacts = pickFacts(facts, keys);
  return {
    facts: finalFacts.filter((f) => f.status === "verified"),
    gaps: [...finalFacts, ...relevant].filter((f, i, a) => f.status === "needs_founder_input" && a.findIndex((x) => x.key === f.key) === i).concat(
      itemRulingRequested ? facts.filter((f) => f.key === "item_effects_in_game") : [],
    ),
    cards: d.cards.slice(0, 4),
    rankedCards,
    listedCards,
    items: d.items.slice(0, 4),
    itemRulingRequested,
    rules,
    quickStart,
    clarifications,
    unavailableFeatures,
  };
}

/** Compact serialisation of a brief for agent-to-agent logging and for the LLM context. */
export function briefToContext(b: ProductBrief) {
  return {
    verified_facts: b.facts.map((f) => `${f.label}: ${f.value}`),
    unknown_needs_founder: b.gaps.map((g) => g.label),
    cards: b.cards.map(cardSummaryText),
    ranked_cards: b.rankedCards ? { label: b.rankedCards.label, cards: b.rankedCards.cards.map((c) => `${c.name} (${c.cardClass}, power ${c.power}, HP ${c.hp})`) } : null,
    listed_cards: b.listedCards ? { label: b.listedCards.label, cards: b.listedCards.cards.map((c) => `${c.name} (${c.cardClass}, ${c.element}, power ${c.power})`) } : null,
    items: b.items.map((i) => `${i.name} [${i.rarity}]: ${i.ability}`),
    rules: b.rules.map((r) => `Rule ${r.number}: ${r.text}`),
    quick_start: b.quickStart ? QUICK_START.map((s) => `Step ${s.step}: ${s.text}`).concat(`Win: ${WIN_CONDITION}`) : [],
    founder_clarifications: b.clarifications.map((c) => c.text),
    unavailable_features: b.unavailableFeatures.map((f) => `${f.name}: ${f.status.replace("_", " ")}${f.note ? ` (${f.note})` : ""}`),
  };
}

/** Index of the whole catalog for the AI (stable text → prompt-cacheable). */
export function catalogIndex() {
  const cards = CARDS.map((c) => `#${c.number} ${c.name} | ${c.cardClass}${c.subspecies ? ` (${c.subspecies})` : ""} | ${c.element} | power ${c.power} | HP ${c.hp}`).join("\n");
  const items = ITEMS.map((i) => `${i.name} | ${i.rarity} | ${i.ability}`).join("\n");
  return `CARD INDEX (80 cards, classes: ${CLASSES.join(", ")}):\n${cards}\n\nITEMS (${ITEMS.length}):\n${items}\n\nRULES (1–14 printed on the pack; later ones added by the founder):\n${RULES.map((r) => `${r.number}. ${r.text}${r.source === "founder" ? " [new founder rule, not printed on current packs]" : ""}`).join("\n")}\n\nQUICK START:\n${QUICK_START.map((s) => `Step ${s.step}: ${s.text}`).join("\n")}\nWin condition: ${WIN_CONDITION}\nFounder clarifications:\n${CLARIFICATIONS.map((c) => `- ${c.text}`).join("\n")}`;
}

/** Customer concerns the Product Agent forwards to the Growth Agent (aggregated in the admin dashboard). */
export function concernsFrom(d: Detected, b: ProductBrief): string[] {
  const c = new Set<string>();
  if (d.intents.includes("discount")) c.add("price_objection");
  if (d.intents.includes("deck")) c.add("deck_size_vs_pack_size");
  if (d.intents.includes("delivery")) c.add("delivery_question");
  if (d.intents.includes("payment")) c.add("payment_question");
  if (d.intents.includes("comparison")) c.add("comparing_with_other_games");
  if (d.intents.includes("parent")) c.add("parent_buyer");
  if (d.intents.includes("odds") || d.intents.includes("strongest")) c.add("interest_in_powerful_cards");
  if (d.intents.includes("multi_pack")) c.add("multi_pack_interest");
  if (d.intents.includes("marketing")) c.add("school_or_referral_interest");
  for (const f of b.unavailableFeatures) c.add(`wants_${f.key}`);
  return [...c];
}

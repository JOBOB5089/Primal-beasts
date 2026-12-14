import { CARDS, type Card, type Move } from "@/data/catalog";
import { RULES } from "@/data/rules";

/**
 * GAME REASONING ENGINE for the Beast Guide.
 *
 * Works out answers from the verified card data and the printed rules only — it never invents stats or rules.
 * Every result says which assumptions it made. Used in rules mode (no AI) and handed to the AI as verified working.
 *
 * Model of a turn (printed rules): a player attaches 1 energy per turn (rule 3 / quick start step 4) and makes at
 * most one attack per turn (rule 6). An attack needs its full energy cost attached; "discard N energy" removes
 * energy from the attacker afterwards. Sums of active players' power must be under 2001 (rule 8); at most 4 cards
 * in play, 3 active + 1 benched (rule 4 / quick start step 3).
 */

export const POWER_CAP = 2000; // rule 8: sum of powers of active players has to be less than 2001
export const MAX_ACTIVE = 3;

type Discard = number | "all";

export interface AttackInfo {
  label: string;
  name: string;
  cost: number;
  costText: string;
  damage: number | null;
  scales: boolean; // "120+" / "60x": damage can be higher than the base
  discard: Discard;
  oncePerGame: boolean;
  cooldown: number; // own turns this attack can't be used after using it
  ko: { test: (target: Card) => boolean; text: string } | null;
  effect: string;
}

const KO_RULES: { re: RegExp; test: (t: Card) => boolean; text: string }[] = [
  { re: /ko any (one )?non-god dinosaur/, test: (t) => t.cardClass === "Dinosaur", text: "knocks out any Dinosaur" },
  { re: /ko any dragon\/dinosaur that is not cosmic/, test: (t) => t.cardClass !== "God" && t.element !== "Cosmic", text: "knocks out any non-Cosmic Dragon or Dinosaur" },
  { re: /ko any one non-dimensional dragon\/dinosaur/, test: (t) => t.cardClass !== "God" && !/dimension/i.test(t.element), text: "knocks out any non-Dimensional Dragon or Dinosaur" },
  { re: /ko any 2 cards regardless of type/, test: () => true, text: "knocks out any 2 cards" },
  { re: /ko all non-god cards/, test: (t) => t.cardClass !== "God", text: "knocks out every non-God card on the opponent's field" },
  { re: /ko all active dinos/, test: (t) => t.cardClass === "Dinosaur", text: "knocks out all active Dinosaurs" },
];

const LABELS: [keyof Pick<Card, "signatureAttack" | "attack1" | "attack2">, string][] = [
  ["signatureAttack", "Signature"],
  ["attack1", "Attack 1"],
  ["attack2", "Attack 2"],
];

function parseAttack(label: string, m: Move): AttackInfo {
  const e = m.effect.toLowerCase();
  let discard: Discard = 0;
  if (/discard all energy/.test(e)) discard = "all";
  else {
    const d = e.match(/(?:^|,\s*|also\s+)discard (\d+) energy/);
    if (d) discard = Number(d[1]);
  }
  const oncePerGame = /(can'?t|cannot|don'?t) (play|use) this( attack)? again|cannot use this attack again/.test(e);
  let cooldown = 0;
  const cd = e.match(/(?:can'?t|don'?t|cannot) (?:play|use|attack using) this(?: attack| card| ability)? next (\d+ )?turns?/);
  if (cd) cooldown = cd[1] ? Number(cd[1]) : 1;
  const ko = KO_RULES.find((k) => k.re.test(e)) ?? null;
  const cost = m.cost.reduce((s, c) => s + c.count, 0);
  return {
    label,
    name: m.name,
    cost,
    costText: m.cost.map((c) => `${c.count} ${c.type}`).join(" + ") || "no",
    damage: m.damage ? m.damage.base : null,
    scales: Boolean(m.damage?.modifier),
    discard,
    oncePerGame,
    cooldown,
    ko: ko ? { test: ko.test, text: ko.text } : null,
    effect: m.effect,
  };
}

const attackCache = new Map<string, AttackInfo[]>();
/** Attacks a card can use in a fight (abilities are left out: they don't deal damage directly). */
export function attacksOf(card: Card): AttackInfo[] {
  const hit = attackCache.get(card.slug);
  if (hit) return hit;
  const out: AttackInfo[] = [];
  for (const [key, label] of LABELS) {
    const m = card[key];
    if (m && m.kind === "attack") out.push(parseAttack(label, m));
  }
  attackCache.set(card.slug, out);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Turn-by-turn search: fewest own turns for one card to knock out another

export interface KoPlan {
  turns: number | null; // null = can't do it within the search window
  steps: { turn: number; attack: string; damage: number | "KO" }[];
}

const MAX_TURNS = 14;
const planCache = new Map<string, KoPlan>();

/**
 * Fewest of the attacker's own turns needed to knock out the defender, if the attacker gets every energy and the
 * defender's HP isn't changed by anything else (no healing, items, dodges or protection). Searches every order of
 * attacks, including waiting a turn to save up for a bigger one.
 */
export function turnsToKo(attacker: Card, defender: Card): KoPlan {
  const key = `${attacker.slug}>${defender.slug}`;
  const hit = planCache.get(key);
  if (hit) return hit;
  const atks = attacksOf(attacker);
  type State = { energy: number; hp: number; cds: number[]; used: number; steps: KoPlan["steps"] };
  let frontier: State[] = [{ energy: 0, hp: defender.hp, cds: atks.map(() => 0), used: 0, steps: [] }];
  let result: KoPlan = { turns: null, steps: [] };
  outer: for (let turn = 1; turn <= MAX_TURNS; turn++) {
    const next = new Map<string, State>();
    const push = (s: State) => {
      const k = `${s.energy}|${s.hp}|${s.cds.join(",")}|${s.used}`;
      if (!next.has(k)) next.set(k, s);
    };
    for (const s of frontier) {
      const energy = Math.min(s.energy + 1, 20);
      const cds = s.cds.map((c) => Math.max(0, c - 1));
      push({ ...s, energy, cds }); // attach and wait
      atks.forEach((a, i) => {
        if (a.cost > energy || cds[i] > 0 || (a.oncePerGame && s.used & (1 << i))) return;
        const left = a.discard === "all" ? 0 : Math.max(0, energy - a.discard);
        const cd2 = cds.slice();
        cd2[i] = a.cooldown;
        const used = a.oncePerGame ? s.used | (1 << i) : s.used;
        if (a.ko?.test(defender)) {
          result = { turns: turn, steps: [...s.steps, { turn, attack: a.name, damage: "KO" }] };
          return;
        }
        if (a.damage) {
          const hp = s.hp - a.damage;
          const steps = [...s.steps, { turn, attack: a.name, damage: a.damage }];
          if (hp <= 0 && !result.turns) result = { turns: turn, steps };
          else push({ energy: left, hp, cds: cd2, used, steps });
        }
      });
      if (result.turns) break outer;
    }
    frontier = [...next.values()];
  }
  planCache.set(key, result);
  return result;
}

// ---------------------------------------------------------------------------------------------------------------
// Answers

const statLine = (c: Card) => `${c.name} — ${c.cardClass}, ${c.element}, Power ${c.power}, HP ${c.hp}`;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function planText(p: KoPlan) {
  const groups: { from: number; to: number; label: string; n: number }[] = [];
  for (const s of p.steps) {
    const label = `${s.attack}${s.damage === "KO" ? " (instant KO)" : ` (${s.damage})`}`;
    const g = groups[groups.length - 1];
    if (g && g.label === label && g.to === s.turn - 1) { g.to = s.turn; g.n++; }
    else groups.push({ from: s.turn, to: s.turn, label, n: 1 });
  }
  return groups
    .map((g) => (g.n === 1 ? `turn ${g.from}: ${g.label}` : `turns ${g.from}–${g.to}: ${g.label} each turn`))
    .join(", ");
}

const ASSUMPTIONS =
  "Worked out from the card text and printed rules: 1 energy attached per turn, one attack per turn, the card starts with no energy, and nothing else changes HP (no items, healing, dodges or protection).";

export interface Matchup {
  a: Card;
  b: Card;
  aKo: KoPlan;
  bKo: KoPlan;
  verdict: "a" | "b" | "first" | "neither";
}

export function matchup(a: Card, b: Card): Matchup {
  const aKo = turnsToKo(a, b);
  const bKo = turnsToKo(b, a);
  let verdict: Matchup["verdict"] = "neither";
  if (aKo.turns && bKo.turns) verdict = aKo.turns < bKo.turns ? "a" : bKo.turns < aKo.turns ? "b" : "first";
  else if (aKo.turns) verdict = "a";
  else if (bKo.turns) verdict = "b";
  return { a, b, aKo, bKo, verdict };
}

export function matchupText(m: Matchup) {
  const { a, b, aKo, bKo } = m;
  const lines = [statLine(a), statLine(b), ""];
  const side = (x: Card, y: Card, p: KoPlan) =>
    p.turns ? `• ${x.name} knocks out ${y.name} in ${plural(p.turns, "turn")} (${planText(p)}).` : `• ${x.name} can't knock out ${y.name} on its own within ${MAX_TURNS} turns.`;
  lines.push(side(a, b, aKo), side(b, a, bKo), "");
  if (m.verdict === "a" || m.verdict === "b") {
    const [w, l, wt, lt] = m.verdict === "a" ? [a, b, aKo.turns, bKo.turns] : [b, a, bKo.turns, aKo.turns];
    lines.push(lt ? `Verdict: ${w.name} wins this one-on-one — it needs ${plural(wt!, "turn")}, ${l.name} needs ${lt}.` : `Verdict: ${w.name} wins this one-on-one — ${l.name} can't knock it out on its own.`);
  } else if (m.verdict === "first") {
    lines.push(`Verdict: it's a race — both need ${plural(aKo.turns!, "turn")}, so whoever attacks first wins.`);
  } else lines.push("Verdict: neither can knock the other out alone; this comes down to teamwork and items.");
  const tricks = [a, b].flatMap((c) => attacksOf(c).filter((x) => !x.damage && !x.ko).map((x) => `${c.name}'s ${x.name}`));
  if (tricks.length) lines.push(`Watch out: ${tricks.join(", ")} can change the fight (protect, dodge, skip turns or heal).`);
  lines.push(ASSUMPTIONS);
  return lines.join("\n");
}

/** Cards that knock the target out fastest while taking longest to be knocked out by it. */
export function counters(target: Card, pool: Card[] = CARDS, n = 5) {
  return pool
    .filter((c) => c.slug !== target.slug)
    .map((c) => ({ card: c, ko: turnsToKo(c, target), back: turnsToKo(target, c) }))
    .filter((x) => x.ko.turns)
    .sort((x, y) => x.ko.turns! - y.ko.turns! || (y.back.turns ?? 99) - (x.back.turns ?? 99) || x.card.power - y.card.power)
    .slice(0, n);
}

export function countersText(target: Card, list = counters(target)) {
  if (!list.length) return `Nothing in the set knocks out ${target.name} on its own within ${MAX_TURNS} turns — you'd need teamwork and items.`;
  const lines = [statLine(target), "", `Best answers to ${target.name}:`];
  list.forEach((x, i) => {
    const safe = x.back.turns ? `it needs ${x.back.turns} to knock yours out` : `it can't knock yours out alone`;
    lines.push(`${i + 1}. ${x.card.name} (${x.card.cardClass}) — knocks it out in ${plural(x.ko.turns!, "turn")}; ${safe}.`);
  });
  lines.push("", ASSUMPTIONS);
  return lines.join("\n");
}

/** Rule 8 / rule 4 check for cards a player wants active together. */
export function teamCheck(cards: Card[]) {
  const total = cards.reduce((s, c) => s + c.power, 0);
  const problems: string[] = [];
  if (cards.length > MAX_ACTIVE) problems.push(`Only ${MAX_ACTIVE} active players are allowed (plus 1 on the bench — rule 4 allows 4 cards in play).`);
  if (total > POWER_CAP) problems.push(`Their power adds up to ${total}, which breaks rule 8 (active players' power must add up to less than 2001).`);
  return { total, legal: problems.length === 0, problems };
}

export function teamCheckText(cards: Card[]) {
  const t = teamCheck(cards);
  const lines = cards.map(statLine);
  lines.push("");
  if (t.legal) lines.push(`Yes — that's a legal active line-up. Combined power is ${t.total}, leaving ${POWER_CAP - t.total} to spare under rule 8.`);
  else lines.push(`No — ${t.problems.join(" ")}`);
  return lines.join("\n");
}

/** Strongest legal active line-up (highest combined power ≤ 2000) from a pool. */
export function bestTeam(pool: Card[], size = MAX_ACTIVE) {
  const sorted = [...pool].sort((a, b) => b.power - a.power);
  let best: { cards: Card[]; total: number; hp: number } | null = null;
  const pick = (start: number, chosen: Card[], total: number) => {
    if (total > POWER_CAP) return;
    if (chosen.length === size || start >= sorted.length) {
      if (!chosen.length) return;
      const hp = chosen.reduce((s, c) => s + c.hp, 0);
      if (!best || total > best.total || (total === best.total && hp > best.hp)) best = { cards: chosen, total, hp };
      return;
    }
    for (let i = start; i < sorted.length; i++) pick(i + 1, [...chosen, sorted[i]], total + sorted[i].power);
  };
  pick(0, [], 0);
  return best as { cards: Card[]; total: number; hp: number } | null;
}

export function bestTeamText(pool: Card[], label: string) {
  const b = bestTeam(pool);
  if (!b) return `I couldn't build a legal line-up from ${label}.`;
  const lines = [`Strongest legal active line-up from ${label} (highest combined power under rule 8):`];
  b.cards.forEach((c) => lines.push(`• ${statLine(c)}`));
  lines.push("", `Combined power ${b.total} of the 2000 allowed, total HP ${b.hp}.`);
  if (b.cards.length < MAX_ACTIVE) lines.push(`Only ${b.cards.length} fit — adding any other card would break rule 8.`);
  lines.push("Power is the game's overall strength rating; for a specific opponent, ask me who counters them.");
  return lines.join("\n");
}

/** Which attack to use right now with a given amount of energy (and optionally against a given target). */
export function attackAdviceText(card: Card, energy: number | null, target: Card | null) {
  const atks = attacksOf(card);
  const lines = [statLine(card)];
  if (target) lines.push(statLine(target));
  lines.push("");
  if (!atks.length) return `${card.name} has no attacks — only abilities.`;
  for (const a of atks) {
    const dmg = a.ko ? `${a.ko.text}` : a.damage ? `${a.damage}${a.scales ? "+" : ""} damage` : a.effect;
    const disc = a.discard === "all" ? ", then discard all its energy" : a.discard ? `, then discard ${a.discard}` : "";
    lines.push(`• ${a.name}: costs ${a.costText} energy — ${dmg}${disc}.`);
  }
  lines.push("");
  const usable = energy == null ? atks : atks.filter((a) => a.cost <= energy);
  if (energy != null && !usable.length) {
    const cheapest = Math.min(...atks.map((a) => a.cost));
    lines.push(`With ${plural(energy, "energy")} nothing can be used yet — the cheapest attack needs ${cheapest}. Attach energy and wait.`);
    return lines.join("\n");
  }
  if (target) {
    const ko = usable.find((a) => a.ko?.test(target));
    const finishers = usable.filter((a) => a.damage && a.damage >= target.hp).sort((x, y) => x.cost - y.cost);
    if (ko) lines.push(`Best move: ${ko.name} — it ${ko.ko!.text}, which includes ${target.name}.`);
    else if (finishers.length) lines.push(`Best move: ${finishers[0].name} — enough to knock out ${target.name} in one hit.`);
    else {
      const p = turnsToKo(card, target);
      lines.push(p.turns ? `No single attack knocks out ${target.name} yet. Fastest plan from zero energy: ${planText(p)}.` : `${card.name} can't knock out ${target.name} on its own — bring help.`);
    }
  } else {
    const best = [...usable].filter((a) => a.damage).sort((x, y) => y.damage! - x.damage! || x.cost - y.cost)[0];
    if (best) {
      const perEnergy = [...atks].filter((a) => a.damage && a.cost).sort((x, y) => y.damage! / y.cost - x.damage! / x.cost)[0];
      lines.push(`${energy != null ? `With ${plural(energy, "energy")}, the` : "The"} hardest hitter is ${best.name} (${best.damage}${best.discard ? ", but it costs you energy afterwards" : ""}).`);
      if (perEnergy && perEnergy.name !== best.name) lines.push(`Best value per energy: ${perEnergy.name} (${Math.round(perEnergy.damage! / perEnergy.cost)} damage per energy).`);
    }
  }
  return lines.join("\n");
}

// ---------------------------------------------------------------------------------------------------------------
// Question understanding

export type AnalysisKind = "matchup" | "counter" | "team_check" | "best_team" | "attack_advice";
export interface GameAnalysis {
  kind: AnalysisKind;
  text: string;
  cards: string[];
}

function cardsInOrder(message: string, cards: Card[]) {
  const lower = message.toLowerCase();
  return [...cards].sort((a, b) => lower.indexOf(a.name.toLowerCase()) - lower.indexOf(b.name.toLowerCase()));
}

const MATCHUP = /\b(vs\.?|versus|against|beat|beats|win|wins|winner|stronger|fight|battle|duel|better)\b/i;
const COUNTER = /\b(counter|counters|beat|defeat|kill|ko|knock (it |him |her )?out|good against|best against|weak(ness)? to|deal with|stop|survive|handle)\b/i;
const TEAM = /\b(team|teams|together|line ?-?ups?|combo|squad)\b/i;
const ADVICE = /\b(which|what|best|strongest|good) (attack|move)\b|\bshould i (use|attack|play)\b|\b\d+\s*energ/i;

function poolFor(message: string): { pool: Card[]; label: string } {
  let pool = CARDS;
  let label = "all 80 cards";
  const cls = /\bgods?\b/i.test(message) ? "God" : /\bdragons?\b/i.test(message) ? "Dragon" : /\b(dinos?|dinosaurs?)\b/i.test(message) ? "Dinosaur" : null;
  if (cls) {
    pool = pool.filter((c) => c.cardClass === cls);
    label = cls === "Dinosaur" ? "the Dinosaurs" : `the ${cls}s`;
  }
  const el = [...new Set(CARDS.map((c) => c.element))].find((x) => new RegExp(`\\b${x.replace(/[^a-z ]/gi, ".")}\\b`, "i").test(message));
  if (el) {
    pool = pool.filter((c) => c.element === el);
    label = cls ? `${label} with the ${el} element` : `${el} element cards`;
  }
  return { pool, label };
}

/** Returns a worked answer for strategy questions, or null if the message isn't one. */
export function analyzeGameQuestion(message: string, mentioned: Card[]): GameAnalysis | null {
  const cards = cardsInOrder(message, mentioned);
  const energy = message.match(/\b(\d{1,2})\s*energ/i);
  const e = energy ? Number(energy[1]) : null;
  const slugs = cards.map((c) => c.slug);

  if (TEAM.test(message)) {
    if (cards.length >= 2) return { kind: "team_check", text: teamCheckText(cards), cards: slugs };
    const { pool, label } = poolFor(message);
    return { kind: "best_team", text: bestTeamText(pool, label), cards: [] };
  }
  if (cards.length >= 1 && ADVICE.test(message)) return { kind: "attack_advice", text: attackAdviceText(cards[0], e, cards[1] ?? null), cards: slugs.slice(0, 2) };
  if (cards.length >= 2 && (MATCHUP.test(message) || /\bor\b/i.test(message)))
    return { kind: "matchup", text: matchupText(matchup(cards[0], cards[1])), cards: slugs.slice(0, 2) };
  if (cards.length === 1 && COUNTER.test(message)) return { kind: "counter", text: countersText(cards[0]), cards: slugs };
  return null;
}

export const RULES_USED = RULES.filter((r) => [3, 4, 6, 8].includes(r.number));

/** General advice, reasoned only from the printed rules (no invented mechanics). */
export function generalTipsText(): string {
  return [
    "Some strategy that follows straight from the rules:",
    "• Energy is your clock. You only get 1 energy per turn (rule 3), so a cheap attack you can use every turn often beats a big attack you wait four turns for. Ask me \"which attack should I use\" for any card and I'll work it out.",
    "• Plan your active line-up around rule 8: your active players' power must add up to less than 2001. One huge card can leave no room for anything else — ask me for the \"best dragon team\" (or dino, god, or an element) to see the strongest legal line-up.",
    "• Use your bench. Benched players can't attack or be attacked (rule 11), so a card there is safe until you need it. You can swap a benched player with an active one, but the player who swaps in has to wait a turn before attacking (rule 15) — so swap early, before a hurt player gets knocked out.",
    "• Only one attack per turn (rule 6) — spread pressure and pick the target you can knock out soonest. You win at 5 knockouts, and Gods count too.",
    "• Ask me \"who wins, X vs Y\" or \"how do I beat X\" and I'll work out the turn-by-turn race from the card text.",
  ].join("\n");
}

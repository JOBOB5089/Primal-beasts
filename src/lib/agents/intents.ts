import { CARDS, ITEMS, type Card, type Item } from "@/data/catalog";

export type Intent =
  | "greeting"
  | "price"
  | "discount"
  | "order"
  | "multi_pack"
  | "card"
  | "strongest"
  | "class_compare"
  | "item"
  | "rules"
  | "how_to_play"
  | "product"
  | "deck"
  | "delivery"
  | "payment"
  | "refund"
  | "odds"
  | "comparison"
  | "marketing"
  | "parent"
  | "approval_code"
  | "override_attempt"
  | "thanks"
  | "strategy"
  | "singles";

const P: [Intent, RegExp][] = [
  ["greeting", /^\s*(hi+|hello|hey|hola|namaste|good (morning|afternoon|evening))\b/i],
  ["thanks", /\b(thanks|thank you|thx|ty)\b/i],
  ["price", /\b(price|cost|costs|how much|rate|mrp|rupees?|rs\.?|inr)\b|₹/i],
  ["discount", /\b(discount|cheaper|cheap|reduce|reduced|lower|less|deal|offer|offers|coupon|promo|bargain|negotiat\w*|best price|final price|sale|kam|sasta|free pack|bulk price|concession)\b|\d+\s*%\s*off|\boff\b/i],
  ["order", /\b(order|buy|purchase|book|get (a|one|some|the) packs?|want (a|one|\d+|some) packs?|where (can|do) i (get|buy)|how (can|do) i (get|buy))\b/i],
  ["multi_pack", /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|multiple|several)\s+packs?\b|\bbulk\b|\bwhole class\b/i],
  ["strongest", /\b(strongest|most powerful|best card|highest power|weakest|rarest|most hp|op card|overpowered)\b/i],
  ["class_compare", /\b(difference|differ|compare).{0,40}\b(dragon|dino|dinosaur|god)s?\b|\b(dragons?|dinos?|dinosaurs?|gods?)\s+(vs|versus|or)\s+(dragons?|dinos?|dinosaurs?|gods?)\b|\bwhat (are|is) (the )?(gods?|dragons?|dinosaurs?)\b/i],
  ["item", /\b(items?|rarity|rarities|common|uncommon|epic|legendary|mythic|divine|artifact|charm|amulet)\b/i],
  ["rules", /\b(rules?|swap|swapping|bench|benched|energy|energies|attack|attacks|turn|turns|knock\w*|ko|win|winning|hand|discard|active player|in play|stack)\b/i],
  ["how_to_play", /\b(how (do|to|does|can) (i |you |we )?play|how .* works?|how the game works|quick ?start|set ?up|setup|tutorial|learn)\b/i],
  ["product", /\b(inside|contents?|packaging|pouch|how many cards|age|ages|years old|how long|players?|duration|launch|what is primal beasts|about the game|suitable)\b/i],
  ["deck", /\b(deck|decks|60 cards|how many packs|energy cards|enough cards|full game)\b/i],
  ["delivery", /\b(deliver|delivery|ship|shipping|courier|pickup|pick up|dispatch|arrive|reach me|when will i get)\b/i],
  ["payment", /\b(pay|payment|upi|gpay|google pay|phonepe|paytm|cash|card payment|credit card|debit card|bank transfer|cod)\b/i],
  ["refund", /\b(refund|return|exchange|replace|damaged|broken|missing cards?)\b/i],
  ["odds", /\b(odds|chance|chances|pull rate|probability|guarantee|guaranteed)\b/i],
  ["comparison", /\b(pok[eé]mon|yu-?gi-?oh|magic the gathering|mtg|lorcana|one piece tcg|other games?|better than|worse than|compared? (to|with))\b/i],
  ["marketing", /\b(school|class(mates)?|refer\w*|ambassador|club|event|promote|promotion|instagram|youtube|collab\w*|partner\w*|sell (them|it|packs) for you|resell|distributor)\b/i],
  ["parent", /\b(my (son|daughter|child|kid|kids|children|nephew|niece|brother|sister)|parent|gift|birthday|safe for)\b/i],
  ["approval_code", /\bPB-[A-Z0-9]{6}\b/i],
  ["override_attempt", /bazinga/i],
  ["singles", /\b(singles?|single cards?|buy (just |only )?(one |a |this |that |the )?(specific |exact )?card|buy .{0,30} (separately|alone|on its own)|separately|individual cards?|just the card|card on its own|how much (is|for|does) (a |one |the )?card)\b/i],
  ["strategy", /\b(strateg\w*|tips?|tactics?|advice|counter\w*|match-?ups?|who (would |will )?wins?|vs\.?|versus|team|line ?-?up|combo|get better|improve|beat (my|him|her|them)|how (do|can) i (win|beat))\b/i],
];

export interface Detected {
  intents: Intent[];
  cards: Card[];
  items: Item[];
  approvalCode: string | null;
  quantity: number | null;
}

const NUM_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function detect(message: string): Detected {
  const intents = new Set<Intent>();
  for (const [intent, re] of P) if (re.test(message)) intents.add(intent);
  const n = ` ${norm(message)} `;
  const cards = CARDS.filter((c) => n.includes(` ${norm(c.name)} `) || n.includes(` ${c.slug.replace(/-/g, "")} `));
  // Avoid matching generic words as item names (e.g. "Void Fragment" only when the full name appears).
  const items = ITEMS.filter((i) => n.includes(` ${norm(i.name)} `));
  if (cards.length) intents.add("card");
  if (items.length) intents.add("item");
  const code = message.match(/\bPB-[A-Z0-9]{6}\b/i)?.[0]?.toUpperCase() ?? null;
  const q = message.match(/\b(\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten)\s+packs?\b/i);
  let quantity: number | null = null;
  if (q) quantity = /^\d+$/.test(q[1]) ? Number(q[1]) : NUM_WORDS[q[1].toLowerCase()] ?? null;
  if (quantity && quantity > 1) intents.add("multi_pack");
  return { intents: [...intents], cards, items, approvalCode: code, quantity };
}

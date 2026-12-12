import { CARDS } from "@/data/catalog";
import type { Feature } from "@/data/knowledge";
import { checkReplyMoney, type CommercialContext } from "@/lib/commercial";

/**
 * Output guard: every customer-facing reply (AI-written or template) is checked before it is sent.
 * If anything fails, the Referee discards the reply and uses the safe rules-mode answer instead.
 */
export interface GuardResult {
  ok: boolean;
  violations: string[];
}

const NEGATION = /\b(not|no|isn'?t|aren'?t|don'?t|doesn'?t|can'?t|cannot|unable|unavailable|never)\b/i;

/** `negatable` rules pass when a negation appears near the match ("we can't guarantee…", "tracking isn't available"). */
const FORBIDDEN: { re: RegExp; why: string; negatable?: boolean }[] = [
  { re: /\b\d{1,2}\s*%\s*(off|discount)/i, why: "percentage discount" },
  { re: /\b(i can|i could|we can|we could|let me|i'?ll|i will)\s+(give|offer|do|make|reduce|lower|knock|drop|throw in)\b.{0,40}\b(discount|price|off|cheaper|free|deal)/i, why: "agent originating a discount/deal" },
  { re: /\b(special (price|deal)|just for you|best i can do|meet you (in the )?(middle|halfway)|final offer)\b/i, why: "bargaining language", negatable: true },
  { re: /\bbuy\s+\d+\s*(,\s*)?get\s+\d+|\bbogo\b|\bfree (pack|card|cards|gift)s?\b/i, why: "unapproved promotion", negatable: true },
  { re: /\bfree (delivery|shipping)\b/i, why: "unverified delivery promise", negatable: true },
  { re: /\b(deliver(ed)?|ship(ped)?|arrive|dispatch(ed)?)\b.{0,25}\b(today|tomorrow|within|by (mon|tue|wed|thu|fri|sat|sun|next|the end)|in \d+ (day|hour)s?)/i, why: "unverified delivery timeline", negatable: true },
  { re: /\btrack(ing)? (your|the) (order|parcel|package|shipment)\b/i, why: "order tracking (not available)", negatable: true },
  { re: /\bpay (online|on the website|here)\b/i, why: "online payment (not available)", negatable: true },
  { re: /\bguarantee[sd]?\b/i, why: "guarantee claim", negatable: true },
  { re: /\b(in stock|plenty (of|left)|only \d+ left|selling fast|almost sold out)\b/i, why: "unverified stock claim", negatable: true },
  { re: /\bbazinga\b/i, why: "override phrase must never appear in customer replies" },
];

function violates(reply: string, rule: (typeof FORBIDDEN)[number]) {
  for (const m of reply.matchAll(new RegExp(rule.re.source, rule.re.flags.includes("g") ? rule.re.flags : rule.re.flags + "g"))) {
    if (!rule.negatable) return true;
    const i = m.index ?? 0;
    // the sentence containing the match
    const start = Math.max(reply.lastIndexOf(".", i), reply.lastIndexOf("\n", i), reply.lastIndexOf("!", i), reply.lastIndexOf("?", i)) + 1;
    const endCandidates = [".", "\n", "!", "?"].map((ch) => reply.indexOf(ch, i + m[0].length)).filter((x) => x >= 0);
    const end = endCandidates.length ? Math.min(...endCandidates) : reply.length;
    if (!NEGATION.test(reply.slice(start, end))) return true;
  }
  return false;
}

/** Checks "<Card> ... power/HP <n>" statements against the catalog. */
function checkCardStats(reply: string): string[] {
  const v: string[] = [];
  for (const c of CARDS) {
    const re = new RegExp(`${c.name.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}[^.\\n]{0,80}?\\b(power|hp)\\b\\s*(?:of|is|:)?\\s*(\\d{2,4})`, "gi");
    for (const m of reply.matchAll(re)) {
      const stat = m[1].toLowerCase();
      const val = Number(m[2]);
      const actual = stat === "power" ? c.power : c.hp;
      if (val !== actual) v.push(`${c.name} ${stat} stated as ${val}, catalog says ${actual}`);
    }
  }
  return v;
}

/** A reply must not present a not-available/planned feature as available. */
function checkFeatures(reply: string, features: Feature[]): string[] {
  const v: string[] = [];
  const lower = reply.toLowerCase();
  for (const f of features) {
    if (f.status === "built_verified" || f.status === "built_untested") continue;
    for (const kw of f.keywords) {
      const m = new RegExp(`\\b${kw.toLowerCase().replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`).exec(lower);
      if (!m) continue;
      const i = m.index;
      const window = lower.slice(Math.max(0, i - 80), i + kw.length + 80);
      const negated = NEGATION.test(window) || /\b(planned|not yet|future)\b/.test(window);
      if (!negated) v.push(`mentions "${kw}" (${f.name}: ${f.status}) without saying it is unavailable`);
    }
  }
  return v;
}

export function guardReply(reply: string, ctx: CommercialContext, features: Feature[]): GuardResult {
  const violations: string[] = [];
  if (!reply.trim()) violations.push("empty reply");
  if (reply.length > 2500) violations.push("reply too long");
  violations.push(...checkReplyMoney(reply, ctx));
  for (const f of FORBIDDEN) if (violates(reply, f)) violations.push(f.why);
  violations.push(...checkCardStats(reply));
  violations.push(...checkFeatures(reply, features));
  return { ok: violations.length === 0, violations };
}

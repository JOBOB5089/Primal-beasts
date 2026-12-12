import "server-only";
import { z } from "zod";
import { dbConfigured, query, queryOne, tryDb } from "@/lib/db";
import { getFacts, getSettings } from "@/lib/repo";
import { llmConfigured, llmJson, type LlmJsonFn } from "./llm";
import { getAgentConfigs } from "./config";
import type { AgentStore } from "./store";

/**
 * GROWTH AGENT — Chief Growth and Marketing Strategist.
 * - Metrics come ONLY from recorded orders/customers/clicks. If there is no data, values are 0 or "unavailable".
 * - Everything it generates is saved as a *proposal* that the founder must approve.
 */
export interface PublicCampaign {
  name: string;
  description: string;
  channel: string;
}

/** Customer-facing: only campaigns the founder marked active AND public. */
export async function publicCampaigns(): Promise<PublicCampaign[]> {
  return tryDb(() => query<PublicCampaign>("select name, description, channel from campaigns where status = 'active' and is_public order by created_at"), []);
}

export interface GrowthMetrics {
  available: boolean;
  target: number;
  customersAcquired: number;
  remaining: number;
  ordersReceived: number;
  ordersCompleted: number;
  ordersCancelled: number;
  packsSold: number;
  revenue: number;
  orderButtonTaps: number;
  conversionRate: number | null; // orders received / order-button taps (approximate)
  enquiries: number;
  channels: { channel: string; customers: number; orders: number; revenue: number }[];
  campaigns: { status: string; count: number }[];
  daily: { day: string; orders: number }[];
  concerns: { concern: string; count: number }[];
}

const PAID = "('paid','delivered','completed')";

export async function growthMetrics(): Promise<GrowthMetrics> {
  const settings = await getSettings();
  const empty: GrowthMetrics = {
    available: false,
    target: settings.customer_target,
    customersAcquired: 0,
    remaining: settings.customer_target,
    ordersReceived: 0,
    ordersCompleted: 0,
    ordersCancelled: 0,
    packsSold: 0,
    revenue: 0,
    orderButtonTaps: 0,
    conversionRate: null,
    enquiries: 0,
    channels: [],
    campaigns: [],
    daily: [],
    concerns: [],
  };
  if (!dbConfigured()) return empty;
  return tryDb(async () => {
    const o = await queryOne<{ received: string; completed: string; cancelled: string; packs: string; revenue: string; customers: string }>(
      `select count(*) filter (where status <> 'cancelled') received,
              count(*) filter (where status = 'completed') completed,
              count(*) filter (where status = 'cancelled') cancelled,
              coalesce(sum(quantity) filter (where status in ${PAID}), 0) packs,
              coalesce(sum(total) filter (where status in ${PAID}), 0) revenue,
              count(distinct customer_id) filter (where status in ${PAID}) customers
       from orders`,
    );
    const taps = await queryOne<{ n: string }>("select coalesce(sum(count),0) n from order_clicks");
    const enq = await queryOne<{ n: string }>("select count(*) n from conversations where source = 'customer'");
    const channels = await query<{ channel: string; customers: string; orders: string; revenue: string }>(
      `select coalesce(o.channel, 'unknown') channel, count(distinct o.customer_id) filter (where o.status in ${PAID}) customers,
              count(*) filter (where o.status <> 'cancelled') orders, coalesce(sum(o.total) filter (where o.status in ${PAID}),0) revenue
       from orders o group by 1 order by 3 desc`,
    );
    const campaigns = await query<{ status: string; count: string }>("select status, count(*) count from campaigns group by status");
    const daily = await query<{ day: string; orders: string }>(
      "select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day, count(*) as orders from orders where status <> 'cancelled' and created_at > now() - interval '30 days' group by 1 order by 1",
    );
    const concerns = await query<{ concern: string; count: string }>(
      `select c concern, count(*) count from agent_messages, jsonb_array_elements_text(payload->'concerns') c
       where kind = 'customer_feedback' and from_agent = 'product' and coalesce((payload->>'simulated')::boolean, false) = false
       group by 1 order by 2 desc limit 12`,
    );
    const acquired = Number(o?.customers ?? 0);
    const received = Number(o?.received ?? 0);
    const tapsN = Number(taps?.n ?? 0);
    return {
      available: true,
      target: settings.customer_target,
      customersAcquired: acquired,
      remaining: Math.max(0, settings.customer_target - acquired),
      ordersReceived: received,
      ordersCompleted: Number(o?.completed ?? 0),
      ordersCancelled: Number(o?.cancelled ?? 0),
      packsSold: Number(o?.packs ?? 0),
      revenue: Number(o?.revenue ?? 0),
      orderButtonTaps: tapsN,
      conversionRate: tapsN > 0 ? received / tapsN : null,
      enquiries: Number(enq?.n ?? 0),
      channels: channels.map((c) => ({ channel: c.channel, customers: Number(c.customers), orders: Number(c.orders), revenue: Number(c.revenue) })),
      campaigns: campaigns.map((c) => ({ status: c.status, count: Number(c.count) })),
      daily: daily.map((d) => ({ day: d.day, orders: Number(d.orders) })),
      concerns: concerns.map((c) => ({ concern: c.concern, count: Number(c.count) })),
    };
  }, empty);
}

// ---------- Plan generation (founder-triggered) ----------
const SuggestionSchema = z.object({
  summary: z.string(),
  suggestions: z
    .array(
      z.object({
        kind: z.enum(["campaign", "whatsapp_message", "school_strategy", "referral_strategy", "segment", "product_feedback"]),
        title: z.string().max(140),
        body: z.string().max(3000),
        channel: z.enum(["whatsapp", "school", "friends", "word_of_mouth", "website", "other"]),
      }),
    )
    .max(10),
});
type SuggestionOut = z.infer<typeof SuggestionSchema>;

const SUGGESTION_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "suggestions"],
  properties: {
    summary: { type: "string" },
    suggestions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "title", "body", "channel"],
        properties: {
          kind: { type: "string", enum: ["campaign", "whatsapp_message", "school_strategy", "referral_strategy", "segment", "product_feedback"] },
          title: { type: "string" },
          body: { type: "string" },
          channel: { type: "string", enum: ["whatsapp", "school", "friends", "word_of_mouth", "website", "other"] },
        },
      },
    },
  },
};

/** Template playbook used when no AI key is configured. Clearly labelled source = 'template'. */
function templatePlan(m: GrowthMetrics): SuggestionOut {
  const data = m.available
    ? `${m.customersAcquired} of ${m.target} customers acquired; ${m.ordersReceived} orders recorded.`
    : "No database connected, so no real sales data is available yet.";
  return {
    summary: `Template playbook (not AI-generated). ${data} All items below are proposals until you approve them.`,
    suggestions: [
      {
        kind: "whatsapp_message",
        title: "Launch message for friends & family groups",
        body: "Primal Beasts is here! A 2-player trading card game with 80 Dragons, Dinosaurs and Gods, made for ages 10–18. One pack = 8–10 cards for ₹599, with a chance of a powerful card. See every card and how to play: <website link>. Reply here or tap Order on the site to order on WhatsApp.",
        channel: "whatsapp",
      },
      {
        kind: "school_strategy",
        title: "Lunch-break demo games (with school permission)",
        body: "Ask a teacher or club coordinator for permission first. Bring 2 demo decks, run 10-minute demo matches, and hand out a small card with the website link. Track orders from each school using the 'school' channel when you record orders.",
        channel: "school",
      },
      {
        kind: "referral_strategy",
        title: "Friend-brings-friend (no discount needed)",
        body: "Encourage each buyer to play their first game with a friend who doesn't own a pack yet. Ask every new customer 'who told you about Primal Beasts?' and record it on the order so word-of-mouth can be measured. Any reward must stay within the ₹100 discount limit and be approved by you.",
        channel: "friends",
      },
      {
        kind: "segment",
        title: "Parents buying gifts",
        body: "Parents need to know age range (10–18), game length (30–45 min), players (2) and the price. Before targeting them, confirm how many packs make a playable 60-card deck — this is still unanswered in the knowledge base.",
        channel: "whatsapp",
      },
      {
        kind: "product_feedback",
        title: "Answer the deck-size question publicly",
        body: "The rules need a 60-card deck (with at least 10 energies) but a pack has 8–10 cards. Customers will ask how many packs they need. Add a verified answer in Product information.",
        channel: "other",
      },
    ],
  };
}

export async function generateGrowthPlan(store: AgentStore, llm: LlmJsonFn | null = llmConfigured() ? llmJson : null) {
  const [m, facts, configs, settings] = await Promise.all([growthMetrics(), getFacts(), getAgentConfigs(), getSettings()]);
  let plan: SuggestionOut;
  let source: "ai" | "template" = "template";
  if (llm && configs.growth.enabled) {
    try {
      const raw = await llm({
        model: configs.growth.model,
        effort: "medium",
        maxTokens: 8000,
        schema: SUGGESTION_JSON_SCHEMA,
        system: `You are the ${configs.growth.displayName} (${configs.growth.role}) for Primal Beasts, a physical trading card game.\n${configs.growth.instructions}\nHard rules: use only the verified facts and metrics given. Never invent numbers, testimonials, schools, partners or results. Never propose any discount above ₹${settings.max_discount} or below the official price minus that limit; prefer non-discount tactics. Never suggest promising features listed as unknown. School activity must be done with permission from the school. The audience includes minors: no collection of unnecessary personal data. Write WhatsApp messages ready to copy, in friendly simple English. Every suggestion is a PROPOSAL for the founder.`,
        user: JSON.stringify({
          metrics: m,
          verified_facts: facts.filter((f) => f.status === "verified").map((f) => `${f.label}: ${f.value}`),
          unknown_facts: facts.filter((f) => f.status === "needs_founder_input").map((f) => f.label),
          launch_date: settings.launch_date,
          today: new Date().toISOString().slice(0, 10),
          channels_available: ["whatsapp", "school", "friends", "word_of_mouth"],
          task: "Propose up to 8 concrete next actions to reach the first 100 customers, including at least one WhatsApp message, one school strategy, one referral strategy, and product feedback for the Product Agent based on customer concerns.",
        }),
      });
      plan = SuggestionSchema.parse(raw);
      source = "ai";
    } catch (e) {
      await store.error("growth", `plan generation failed, used template: ${(e as Error).message}`);
      plan = templatePlan(m);
    }
  } else {
    plan = templatePlan(m);
  }
  if (dbConfigured()) {
    for (const s of plan.suggestions) {
      await query("insert into agent_suggestions(agent, kind, title, body, source) values ('growth',$1,$2,$3,$4)", [s.kind, s.title, `${s.body}\n\n[channel: ${s.channel}]`, source]);
      if (s.kind === "product_feedback") await store.agentMessage(null, "growth", "product", "product_feedback", { title: s.title, body: s.body });
    }
  }
  return { plan, source, metrics: m };
}

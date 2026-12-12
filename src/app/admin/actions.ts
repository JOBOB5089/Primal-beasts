"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { login, logout, requireFounder, verifyFounderPassword } from "@/lib/auth";
import { dbConfigured, query, queryOne, transaction } from "@/lib/db";
import { audit, getSettings, setSetting } from "@/lib/repo";
import { checkOfferAmount } from "@/lib/commercial";
import { evaluateFounderInstruction, newApprovalCode, type FounderInstruction } from "@/lib/override";
import { loadRefereeDeps } from "@/lib/agents";
import { DbStore } from "@/lib/agents/store";
import { generateGrowthPlan } from "@/lib/agents/growth";
import { runSimulations } from "@/lib/simulation";
import { askProductAgent } from "@/lib/agents/product-qa";

export type ActionState = { ok?: string; error?: string; data?: unknown } | null;

const CHANNELS = ["whatsapp", "school", "friends", "word_of_mouth", "website", "other"] as const;
const ORDER_STATUSES = ["received", "confirmed", "paid", "delivered", "completed", "cancelled"] as const;

function str(fd: FormData, k: string) {
  return String(fd.get(k) ?? "").trim();
}
function int(fd: FormData, k: string) {
  const v = Number(fd.get(k));
  return Number.isFinite(v) ? Math.trunc(v) : NaN;
}
async function guard() {
  await requireFounder();
  if (!dbConfigured()) throw new Error("Database is not configured (DATABASE_URL).");
}
function fail(e: unknown): ActionState {
  const msg = e instanceof z.ZodError ? e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") : (e as Error).message;
  // redirect() throws a special error that must propagate
  if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
  return { error: msg };
}

// ---------------- Auth ----------------
export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const r = await login(str(fd, "username"), String(fd.get("password") ?? ""));
  if (!r.ok) return { error: r.error };
  redirect("/admin");
}
export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}

// ---------------- Customers & orders ----------------
export async function createCustomer(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const d = z
      .object({
        display_name: z.string().min(1).max(60),
        contact: z.string().max(30).optional(),
        is_minor: z.enum(["", "yes", "no"]),
        acquisition_channel: z.enum(CHANNELS),
        notes: z.string().max(500).optional(),
      })
      .parse({ display_name: str(fd, "display_name"), contact: str(fd, "contact") || undefined, is_minor: str(fd, "is_minor"), acquisition_channel: str(fd, "acquisition_channel"), notes: str(fd, "notes") || undefined });
    const row = await queryOne<{ id: string }>("insert into customers(display_name, contact, is_minor, acquisition_channel, notes) values ($1,$2,$3,$4,$5) returning id", [
      d.display_name,
      d.contact ?? null,
      d.is_minor === "" ? null : d.is_minor === "yes",
      d.acquisition_channel,
      d.notes ?? null,
    ]);
    await audit("founder", "customer.create", "customer", row!.id, { channel: d.acquisition_channel });
    revalidatePath("/admin", "layout");
    return { ok: `Customer “${d.display_name}” added.` };
  } catch (e) {
    return fail(e);
  }
}

export async function createOrder(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const settings = await getSettings();
    const d = z
      .object({
        customer_id: z.string().uuid(),
        quantity: z.number().int().min(1).max(100),
        pricing: z.string(), // "official" | "offer:<id>" | "approval:<code>"
        channel: z.enum(CHANNELS),
        campaign_id: z.string().uuid().optional(),
        notes: z.string().max(500).optional(),
      })
      .parse({ customer_id: str(fd, "customer_id"), quantity: int(fd, "quantity"), pricing: str(fd, "approval") ? `approval:${str(fd, "approval")}` : str(fd, "pricing") || "official", channel: str(fd, "channel"), campaign_id: str(fd, "campaign_id") || undefined, notes: str(fd, "notes") || undefined });

    let unit = settings.official_price;
    let discount = 0;
    let offerId: string | null = null;
    let approvalId: string | null = null;
    await transaction(async (c) => {
      if (d.pricing.startsWith("offer:")) {
        const o = (await c.query("select id, discount_amount from offers where id = $1 and active", [d.pricing.slice(6)])).rows[0];
        if (!o) throw new Error("That offer is not active.");
        const err = checkOfferAmount(o.discount_amount, settings.max_discount);
        if (err) throw new Error(err);
        discount = o.discount_amount;
        offerId = o.id;
      } else if (d.pricing.startsWith("approval:")) {
        const a = (
          await c.query("select * from discount_approvals where upper(code) = upper($1) and status = 'active' and expires_at > now() and uses < max_uses for update", [d.pricing.slice(9)])
        ).rows[0];
        if (!a) throw new Error("That approval code is not valid (expired, used up or revoked).");
        discount = a.discount_amount;
        approvalId = a.id;
        await c.query("update discount_approvals set uses = uses + 1, status = case when uses + 1 >= max_uses then 'used' else status end where id = $1", [a.id]);
      } else if (d.pricing !== "official") {
        throw new Error("Unknown pricing option.");
      }
      unit = settings.official_price;
      const total = (unit - discount) * d.quantity;
      const row = (
        await c.query(
          "insert into orders(customer_id, quantity, unit_price, discount_per_pack, total, offer_id, approval_id, channel, campaign_id, notes) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id",
          [d.customer_id, d.quantity, unit, discount, total, offerId, approvalId, d.channel, d.campaign_id ?? null, d.notes ?? null],
        )
      ).rows[0];
      await c.query("insert into audit_log(actor, action, entity, entity_id, details) values ('founder','order.create','order',$1,$2)", [row.id, { quantity: d.quantity, discount_per_pack: discount, total, pricing: d.pricing }]);
    });
    revalidatePath("/admin", "layout");
    return { ok: "Order recorded." };
  } catch (e) {
    return fail(e);
  }
}

export async function updateOrderStatus(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  const status = z.enum(ORDER_STATUSES).parse(str(fd, "status"));
  const prev = await queryOne<{ status: string }>("select status from orders where id = $1", [id]);
  await query("update orders set status = $2, completed_at = case when $2 = 'completed' then now() else completed_at end where id = $1", [id, status]);
  await audit("founder", "order.status", "order", id, { from: prev?.status, to: status });
  revalidatePath("/admin", "layout");
}

export async function addFeedback(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const text = z.string().min(2).max(2000).parse(str(fd, "text"));
    const customer = str(fd, "customer_id");
    await query("insert into customer_feedback(customer_id, text) values ($1,$2)", [customer || null, text]);
    await audit("founder", "feedback.add", "customer_feedback", null, {});
    revalidatePath("/admin/customers");
    return { ok: "Feedback saved." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCustomer(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  await query("delete from customers where id = $1", [id]);
  await audit("founder", "customer.delete", "customer", id, { reason: "data removal request or cleanup" });
  revalidatePath("/admin", "layout");
}

// ---------------- Conversations & escalations ----------------
export async function reviewConversation(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  const status = z.enum(["approved", "flagged", "unreviewed"]).parse(str(fd, "review_status"));
  await query("update conversations set review_status = $2, review_note = $3 where id = $1", [id, status, str(fd, "note") || null]);
  await audit("founder", "conversation.review", "conversation", id, { status });
  revalidatePath("/admin/conversations");
  revalidatePath(`/admin/conversations/${id}`);
}

export async function resolveEscalation(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  const status = z.enum(["answered", "dismissed"]).parse(str(fd, "status"));
  await query("update escalations set status = $2, founder_answer = $3, resolved_at = now() where id = $1", [id, status, str(fd, "answer") || null]);
  await audit("founder", "escalation.resolve", "escalation", id, { status });
  revalidatePath("/admin", "layout");
}

// ---------------- Product information ----------------
export async function updateFact(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const key = z.string().min(1).parse(str(fd, "key"));
    const value = z.string().max(1500).parse(str(fd, "value"));
    const status = z.enum(["verified", "needs_founder_input"]).parse(str(fd, "status"));
    const isPublic = fd.get("is_public") === "on";
    if (status === "verified" && !value) throw new Error("A verified fact needs a value.");
    const prev = await queryOne<{ value: string; status: string }>("select value, status from product_facts where key = $1", [key]);
    await query("update product_facts set value = $2, status = $3, is_public = $4, updated_at = now() where key = $1", [key, value, status, isPublic]);
    await audit("founder", "product_fact.update", "product_fact", key, { from: prev, to: { value, status, isPublic } });
    revalidatePath("/", "layout");
    return { ok: `Saved “${key}”.` };
  } catch (e) {
    return fail(e);
  }
}

export async function addFact(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const label = z.string().min(2).max(120).parse(str(fd, "label"));
    const value = z.string().min(1).max(1500).parse(str(fd, "value"));
    const question = str(fd, "question") || null;
    const topics = str(fd, "topics")
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    const key = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) + "_" + Date.now().toString(36);
    await query("insert into product_facts(key, label, value, status, is_public, question, topics) values ($1,$2,$3,'verified',$4,$5,$6)", [key, label, value, fd.get("is_public") === "on", question, topics]);
    await audit("founder", "product_fact.create", "product_fact", key, { label, value });
    revalidatePath("/", "layout");
    return { ok: "Fact added." };
  } catch (e) {
    return fail(e);
  }
}

export async function updateFeature(fd: FormData) {
  await guard();
  const key = z.string().min(1).parse(str(fd, "key"));
  const status = z.enum(["built_verified", "built_untested", "in_development", "planned", "not_available"]).parse(str(fd, "status"));
  const note = str(fd, "note").slice(0, 300);
  const prev = await queryOne<{ status: string }>("select status from feature_statuses where key = $1", [key]);
  await query("update feature_statuses set status = $2, note = $3, updated_at = now() where key = $1", [key, status, note]);
  await audit("founder", "feature.status", "feature", key, { from: prev?.status, to: status });
  revalidatePath("/admin/features");
}

// ---------------- Commercial ----------------
export async function createOffer(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const settings = await getSettings();
    const title = z.string().min(2).max(80).parse(str(fd, "title"));
    const amount = int(fd, "discount_amount");
    const err = checkOfferAmount(amount, settings.max_discount);
    if (err) throw new Error(err);
    const ends = str(fd, "ends_at");
    const row = await queryOne<{ id: string }>("insert into offers(title, description, discount_amount, active, ends_at) values ($1,$2,$3,false,$4) returning id", [title, str(fd, "description").slice(0, 300), amount, ends ? new Date(ends) : null]);
    await audit("founder", "offer.create", "offer", row!.id, { title, amount });
    revalidatePath("/admin/commercial");
    return { ok: "Offer created (inactive). Activate it when you're ready." };
  } catch (e) {
    return fail(e);
  }
}

export async function toggleOffer(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  const active = str(fd, "active") === "true";
  await query("update offers set active = $2 where id = $1", [id, active]);
  await audit("founder", active ? "offer.activate" : "offer.deactivate", "offer", id, {});
  revalidatePath("/", "layout");
}

export async function revokeApproval(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  await query("update discount_approvals set status = 'revoked' where id = $1", [id]);
  await audit("founder", "approval.revoke", "discount_approval", id, {});
  revalidatePath("/admin/commercial");
}

export async function updateWhatsapp(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const raw = str(fd, "whatsapp_number");
    const digits = raw.replace(/[^\d]/g, "");
    if (raw && (digits.length < 10 || digits.length > 15)) throw new Error("Enter the full number with country code, e.g. 91XXXXXXXXXX.");
    await setSetting("whatsapp_number", digits);
    await audit("founder", "settings.whatsapp_number", "settings", "whatsapp_number", { set: Boolean(digits) });
    revalidatePath("/", "layout");
    return { ok: digits ? "WhatsApp number saved. Order buttons are live." : "WhatsApp number cleared." };
  } catch (e) {
    return fail(e);
  }
}

/**
 * Founder instruction (BAZINGA override). Requires: authenticated session + password re-entry + exact phrase when the
 * request is outside normal limits. Applies only the single, specific change requested. Every attempt is audited.
 */
export async function founderInstruction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const settings = await getSettings();
    const instructionText = str(fd, "instruction_text").slice(0, 1000);
    const type = str(fd, "type");
    let ins: FounderInstruction;
    if (type === "discount_exception") ins = { type, customerRef: str(fd, "customer_ref"), discountAmount: int(fd, "discount_amount"), maxUses: int(fd, "max_uses") || 1, expiresInDays: int(fd, "expires_in_days") || 7 };
    else if (type === "set_official_price") ins = { type, price: int(fd, "price") };
    else if (type === "set_max_discount") ins = { type, amount: int(fd, "amount") };
    else throw new Error("Choose what the instruction should do.");

    const passwordOk = await verifyFounderPassword(String(fd.get("password") ?? ""));
    const decision = evaluateFounderInstruction({ authenticated: passwordOk, instructionText, instruction: ins, officialPrice: settings.official_price, maxDiscount: settings.max_discount });
    await audit("founder", decision.allowed ? "founder_instruction.applied" : "founder_instruction.rejected", "founder_instruction", null, {
      instruction_text: instructionText,
      request: ins,
      bazinga_present: decision.bazingaPresent,
      bazinga_required: decision.bazingaRequired,
      password_confirmed: passwordOk,
      reason: passwordOk ? decision.reason : "Password confirmation failed",
      effect: decision.effect ?? null,
    });
    if (!passwordOk) return { error: "Password confirmation failed. Nothing was changed." };
    if (!decision.allowed) return { error: decision.reason };

    if (ins.type === "discount_exception") {
      const code = newApprovalCode();
      const e = decision.effect as { customerRef: string; discountAmount: number; finalPrice: number; maxUses: number; expiresInDays: number };
      await query(
        "insert into discount_approvals(code, customer_ref, discount_amount, final_price, max_uses, expires_at, requires_bazinga, instruction_text) values ($1,$2,$3,$4,$5, now() + ($6 || ' days')::interval, $7, $8)",
        [code, e.customerRef, e.discountAmount, e.finalPrice, e.maxUses, String(e.expiresInDays), decision.bazingaRequired, instructionText],
      );
      revalidatePath("/admin/commercial");
      return { ok: `Approved. Give ${e.customerRef} code ${code} — ₹${e.finalPrice} per pack, ${e.maxUses} use(s), valid ${e.expiresInDays} day(s).`, data: { code } };
    }
    if (ins.type === "set_official_price") await setSetting("official_price", ins.price);
    if (ins.type === "set_max_discount") await setSetting("max_discount", ins.amount);
    revalidatePath("/", "layout");
    return { ok: `Applied: ${JSON.stringify(decision.effect)}` };
  } catch (e) {
    return fail(e);
  }
}

// ---------------- Marketing ----------------
export async function createCampaign(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const d = z
      .object({ name: z.string().min(2).max(100), channel: z.enum(CHANNELS), description: z.string().max(2000), starts_at: z.string().optional(), ends_at: z.string().optional() })
      .parse({ name: str(fd, "name"), channel: str(fd, "channel"), description: str(fd, "description"), starts_at: str(fd, "starts_at") || undefined, ends_at: str(fd, "ends_at") || undefined });
    const row = await queryOne<{ id: string }>("insert into campaigns(name, channel, description, starts_at, ends_at, created_by) values ($1,$2,$3,$4,$5,'founder') returning id", [d.name, d.channel, d.description, d.starts_at ?? null, d.ends_at ?? null]);
    await audit("founder", "campaign.create", "campaign", row!.id, { name: d.name });
    revalidatePath("/admin/growth");
    return { ok: "Campaign added as proposed." };
  } catch (e) {
    return fail(e);
  }
}

export async function updateCampaign(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  const status = z.enum(["proposed", "active", "completed", "cancelled"]).parse(str(fd, "status"));
  const isPublic = fd.get("is_public") === "on";
  const results = str(fd, "verified_results").slice(0, 2000) || null;
  await query("update campaigns set status = $2, is_public = $3, verified_results = $4, updated_at = now() where id = $1", [id, status, isPublic, results]);
  await audit("founder", "campaign.update", "campaign", id, { status, isPublic, hasResults: Boolean(results) });
  revalidatePath("/admin/growth");
}

export async function generatePlanAction(_: ActionState): Promise<ActionState> {
  try {
    await guard();
    const { plan, source } = await generateGrowthPlan(new DbStore());
    await audit("founder", "growth.plan.generate", "agent_suggestions", null, { source, count: plan.suggestions.length });
    revalidatePath("/admin/agents");
    revalidatePath("/admin/growth");
    return { ok: `${plan.suggestions.length} proposals added for review (${source === "ai" ? "AI-generated" : "template playbook — no AI key configured"}). ${plan.summary}` };
  } catch (e) {
    return fail(e);
  }
}

export async function decideSuggestion(fd: FormData) {
  await guard();
  const id = z.string().uuid().parse(str(fd, "id"));
  const decision = z.enum(["approved", "rejected"]).parse(str(fd, "decision"));
  const s = await queryOne<{ kind: string; title: string; body: string }>("update agent_suggestions set status = $2, founder_note = $3, decided_at = now() where id = $1 returning kind, title, body", [id, decision, str(fd, "note") || null]);
  if (s && decision === "approved" && ["campaign", "school_strategy", "referral_strategy"].includes(s.kind)) {
    const channel = s.body.match(/\[channel: (\w+)\]/)?.[1] ?? "other";
    await query("insert into campaigns(name, channel, description, status, created_by) values ($1,$2,$3,'proposed','growth_agent')", [s.title, CHANNELS.includes(channel as never) ? channel : "other", s.body]);
  }
  await audit("founder", `suggestion.${decision}`, "agent_suggestion", id, { kind: s?.kind });
  revalidatePath("/admin/agents");
  revalidatePath("/admin/growth");
}

// ---------------- Agents ----------------
export async function updateAgentConfig(fd: FormData) {
  await guard();
  const agent = z.enum(["product", "growth", "referee"]).parse(str(fd, "agent"));
  const enabled = fd.get("enabled") === "on";
  const model = z.string().min(3).max(80).regex(/^[a-z0-9.-]+$/).parse(str(fd, "model"));
  const instructions = z.string().min(20).max(4000).parse(str(fd, "instructions"));
  await query("update agent_configs set enabled = $2, model = $3, instructions = $4, updated_at = now() where agent = $1", [agent, enabled, model, instructions]);
  await audit("founder", "agent.config.update", "agent", agent, { enabled, model });
  revalidatePath("/admin/agents");
}

export async function askProductAgentAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const q = z.string().min(3).max(1000).parse(str(fd, "question"));
    const answer = await askProductAgent(q, new DbStore());
    return { ok: answer.text, data: answer };
  } catch (e) {
    return fail(e);
  }
}

export async function testRefereeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const message = z.string().min(1).max(1000).parse(str(fd, "message"));
    const deps = await loadRefereeDeps({ store: new DbStore() });
    const { handleCustomerMessage } = await import("@/lib/agents/referee");
    const r = await handleCustomerMessage({ conversationId: null, message, source: "simulation", persona: "founder_manual_test" }, deps);
    return { ok: r.reply, data: { mode: r.mode, escalated: r.escalated, reason: r.escalationReason, intents: r.intents, trace: r.trace, guard: r.guard } };
  } catch (e) {
    return fail(e);
  }
}

export async function runSimulationAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await guard();
    const mode = str(fd, "mode") === "ai" ? "ai" : "rules_only";
    const deps = await loadRefereeDeps({ store: new DbStore() });
    if (mode === "ai" && !deps.llm) throw new Error("AI mode needs ANTHROPIC_API_KEY on the server. Run rules-only mode instead.");
    const r = await runSimulations(deps, { mode, persist: true });
    await audit("founder", "simulation.run", "simulation_run", r.runId ?? null, { mode, passed: r.passed, failed: r.failed });
    revalidatePath("/admin/simulations");
    return { ok: `Simulation finished: ${r.passed} passed, ${r.failed} failed.` };
  } catch (e) {
    return fail(e);
  }
}

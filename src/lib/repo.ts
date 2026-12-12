import "server-only";
import { query, queryOne, tryDb, dbConfigured } from "./db";
import { DEFAULT_FACTS, DEFAULT_FEATURES, DEFAULT_SETTINGS, type Feature, type ProductFact, type Settings } from "@/data/knowledge";
import { createHash } from "node:crypto";

// ---------- Settings ----------
export async function getSettings(): Promise<Settings> {
  const rows = await tryDb(() => query<{ key: string; value: unknown }>("select key, value from settings"), []);
  const s: Settings = { ...DEFAULT_SETTINGS, whatsapp_number: process.env.WHATSAPP_NUMBER ?? "" };
  for (const r of rows) (s as Record<string, unknown>)[r.key] = r.value;
  return s;
}

export async function setSetting(key: keyof Settings, value: unknown) {
  await query(
    "insert into settings(key, value, updated_at) values ($1, $2::jsonb, now()) on conflict (key) do update set value = excluded.value, updated_at = now()",
    [key, JSON.stringify(value)],
  );
}

// ---------- Knowledge ----------
export async function getFacts(): Promise<ProductFact[]> {
  return tryDb(async () => {
    const rows = await query<{ key: string; label: string; value: string; status: ProductFact["status"]; is_public: boolean; question: string | null; topics: string[] }>(
      "select key, label, value, status, is_public, question, topics from product_facts order by label",
    );
    if (!rows.length) return DEFAULT_FACTS;
    return rows.map((r) => ({ key: r.key, label: r.label, value: r.value, status: r.status, isPublic: r.is_public, question: r.question ?? undefined, topics: r.topics }));
  }, DEFAULT_FACTS);
}

export async function getFeatures(): Promise<Feature[]> {
  return tryDb(async () => {
    const rows = await query<{ key: string; name: string; status: Feature["status"]; customer_facing: boolean; keywords: string[]; note: string }>(
      "select key, name, status, customer_facing, keywords, note from feature_statuses order by name",
    );
    if (!rows.length) return DEFAULT_FEATURES;
    return rows.map((r) => ({ key: r.key, name: r.name, status: r.status, customerFacing: r.customer_facing, keywords: r.keywords, note: r.note }));
  }, DEFAULT_FEATURES);
}

// ---------- Offers / approvals ----------
export interface Offer {
  id: string;
  title: string;
  description: string;
  discount_amount: number;
}
export async function getActiveOffers(): Promise<Offer[]> {
  return tryDb(
    () =>
      query<Offer>(
        "select id, title, description, discount_amount from offers where active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()) order by created_at",
      ),
    [],
  );
}

export interface Approval {
  id: string;
  code: string;
  customer_ref: string;
  discount_amount: number;
  final_price: number;
  max_uses: number;
  uses: number;
  expires_at: string;
  status: string;
  requires_bazinga: boolean;
}
export async function findActiveApproval(code: string): Promise<Approval | null> {
  return tryDb(
    () =>
      queryOne<Approval>(
        "select * from discount_approvals where upper(code) = upper($1) and status = 'active' and expires_at > now() and uses < max_uses",
        [code],
      ),
    null,
  );
}

// ---------- Audit ----------
export async function audit(actor: string, action: string, entity: string | null, entityId: string | null, details: Record<string, unknown> = {}) {
  if (!dbConfigured()) {
    console.info("[audit]", actor, action, entity, entityId, JSON.stringify(details));
    return;
  }
  await query("insert into audit_log(actor, action, entity, entity_id, details) values ($1,$2,$3,$4,$5)", [actor, action, entity, entityId, details]);
}

// ---------- Rate limiting (DB-backed, falls back to memory) ----------
const mem = new Map<string, { start: number; count: number }>();
export function hashKey(v: string) {
  return createHash("sha256").update(`${process.env.SESSION_SECRET ?? "pb"}:${v}`).digest("hex").slice(0, 32);
}
/** Returns true if the action is allowed. Window is fixed (bucketed by windowSec). Keys are hashed — no raw IPs stored. */
export async function rateLimit(bucket: string, rawKey: string, limit: number, windowSec: number): Promise<boolean> {
  const keyHash = hashKey(rawKey);
  const now = Date.now();
  const windowStart = new Date(Math.floor(now / (windowSec * 1000)) * windowSec * 1000);
  if (dbConfigured()) {
    try {
      const row = await queryOne<{ count: number }>(
        `insert into rate_limits(bucket, key_hash, window_start, count) values ($1,$2,$3,1)
         on conflict (bucket, key_hash, window_start) do update set count = rate_limits.count + 1 returning count`,
        [bucket, keyHash, windowStart],
      );
      if (Math.random() < 0.02) await query("delete from rate_limits where window_start < now() - interval '1 day'");
      return (row?.count ?? 1) <= limit;
    } catch (e) {
      console.error("[rateLimit]", (e as Error).message);
    }
  }
  const k = `${bucket}:${keyHash}`;
  const cur = mem.get(k);
  if (!cur || cur.start !== windowStart.getTime()) {
    mem.set(k, { start: windowStart.getTime(), count: 1 });
    return true;
  }
  cur.count++;
  return cur.count <= limit;
}

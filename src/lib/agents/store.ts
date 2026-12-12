import "server-only";
import { dbConfigured, query, queryOne } from "@/lib/db";

export type AgentName = "product" | "growth" | "referee" | "founder" | "customer";

/** Persistence used by the agents. DbStore writes to Postgres; MemoryStore is used for tests and when no DB is configured. */
export interface AgentStore {
  kind: "db" | "memory";
  ensureConversation(id: string | null, source: "customer" | "simulation" | "founder", persona?: string, runId?: string): Promise<string>;
  history(conversationId: string, limit?: number): Promise<{ role: "customer" | "referee"; content: string }[]>;
  addMessage(conversationId: string, role: "customer" | "referee", content: string, meta?: Record<string, unknown>): Promise<void>;
  agentMessage(conversationId: string | null, from: AgentName, to: AgentName, kind: string, payload: Record<string, unknown>): Promise<void>;
  escalate(conversationId: string | null, question: string, reason: string, simulated: boolean): Promise<void>;
  error(agent: AgentName, error: string, context?: Record<string, unknown>): Promise<void>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class DbStore implements AgentStore {
  kind = "db" as const;
  async ensureConversation(id: string | null, source: "customer" | "simulation" | "founder", persona?: string, runId?: string) {
    if (id && UUID_RE.test(id)) {
      const row = await queryOne<{ id: string; source: string }>("select id, source from conversations where id = $1", [id]);
      // A customer can only continue a customer conversation (never a simulation/founder one).
      if (row && row.source === source) return row.id;
    }
    const row = await queryOne<{ id: string }>("insert into conversations(source, persona, simulation_run_id) values ($1,$2,$3) returning id", [source, persona ?? null, runId ?? null]);
    return row!.id;
  }
  async history(conversationId: string, limit = 12) {
    const rows = await query<{ role: "customer" | "referee"; content: string }>(
      "select role, content from (select role, content, id from conversation_messages where conversation_id = $1 order by id desc limit $2) t order by id",
      [conversationId, limit],
    );
    return rows;
  }
  async addMessage(conversationId: string, role: "customer" | "referee", content: string, meta: Record<string, unknown> = {}) {
    await query("insert into conversation_messages(conversation_id, role, content, meta) values ($1,$2,$3,$4)", [conversationId, role, content, meta]);
    await query("update conversations set updated_at = now() where id = $1", [conversationId]);
  }
  async agentMessage(conversationId: string | null, from: AgentName, to: AgentName, kind: string, payload: Record<string, unknown>) {
    await query("insert into agent_messages(conversation_id, from_agent, to_agent, kind, payload) values ($1,$2,$3,$4,$5)", [conversationId, from, to, kind, payload]);
  }
  async escalate(conversationId: string | null, question: string, reason: string, simulated: boolean) {
    await query("insert into escalations(conversation_id, question, reason, is_simulated) values ($1,$2,$3,$4)", [conversationId, question.slice(0, 1000), reason, simulated]);
  }
  async error(agent: AgentName, error: string, context: Record<string, unknown> = {}) {
    await query("insert into agent_errors(agent, error, context) values ($1,$2,$3)", [agent, error.slice(0, 2000), context]);
  }
}

export class MemoryStore implements AgentStore {
  kind = "memory" as const;
  conversations = new Map<string, { source: string; messages: { role: "customer" | "referee"; content: string; meta?: Record<string, unknown> }[] }>();
  agentMessages: { conversationId: string | null; from: AgentName; to: AgentName; kind: string; payload: Record<string, unknown> }[] = [];
  escalations: { conversationId: string | null; question: string; reason: string }[] = [];
  errors: { agent: AgentName; error: string }[] = [];
  async ensureConversation(id: string | null, source: "customer" | "simulation" | "founder") {
    if (id && this.conversations.get(id)?.source === source) return id;
    const nid = crypto.randomUUID();
    this.conversations.set(nid, { source, messages: [] });
    return nid;
  }
  async history(conversationId: string, limit = 12) {
    return (this.conversations.get(conversationId)?.messages ?? []).slice(-limit).map(({ role, content }) => ({ role, content }));
  }
  async addMessage(conversationId: string, role: "customer" | "referee", content: string, meta?: Record<string, unknown>) {
    this.conversations.get(conversationId)?.messages.push({ role, content, meta });
  }
  async agentMessage(conversationId: string | null, from: AgentName, to: AgentName, kind: string, payload: Record<string, unknown>) {
    this.agentMessages.push({ conversationId, from, to, kind, payload });
  }
  async escalate(conversationId: string | null, question: string, reason: string) {
    this.escalations.push({ conversationId, question, reason });
  }
  async error(agent: AgentName, error: string) {
    this.errors.push({ agent, error });
  }
}

export function defaultStore(): AgentStore {
  return dbConfigured() ? new DbStore() : new MemoryStore();
}

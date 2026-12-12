import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * Server-side Claude access. The API key is read from ANTHROPIC_API_KEY on the server only and never sent to the browser.
 * If no key is configured, agents run in "rules mode" (deterministic, template-based answers) — still fully guarded.
 */
import { DEFAULT_MODEL } from "./defaults";
export { DEFAULT_MODEL };

export function llmConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

let client: Anthropic | null = null;
function getClient() {
  if (!client) client = new Anthropic({ timeout: 60_000, maxRetries: 2 });
  return client;
}

export type JsonSchema = Record<string, unknown>;

export interface LlmJsonRequest {
  system: string;
  user: string;
  schema: JsonSchema;
  model?: string;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
}

export class LlmError extends Error {
  constructor(message: string, readonly kind: "refusal" | "parse" | "api" | "truncated") {
    super(message);
  }
}

/** One structured-output call. Returns parsed JSON (validate it with zod at the call site). */
export async function llmJson(req: LlmJsonRequest): Promise<unknown> {
  try {
    const res = await getClient().beta.messages.create({
      model: req.model || DEFAULT_MODEL,
      max_tokens: req.maxTokens ?? 4000,
      // Server-side refusal fallback (opt-in): if the primary model declines, the API re-runs on a fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: req.effort ?? "low", format: { type: "json_schema", schema: req.schema } },
      // Stable system prompt (instructions + catalog) is cached across customer messages.
      system: [{ type: "text", text: req.system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: req.user }],
    });
    if (res.stop_reason === "refusal") throw new LlmError("model refused the request", "refusal");
    if (res.stop_reason === "max_tokens") throw new LlmError("response truncated", "truncated");
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    try {
      return JSON.parse(text);
    } catch {
      throw new LlmError("could not parse model JSON", "parse");
    }
  } catch (e) {
    if (e instanceof LlmError) throw e;
    if (e instanceof Anthropic.RateLimitError) throw new LlmError("rate limited by the AI provider", "api");
    if (e instanceof Anthropic.AuthenticationError) throw new LlmError("AI provider authentication failed (check ANTHROPIC_API_KEY)", "api");
    if (e instanceof Anthropic.APIError) throw new LlmError(`AI provider error ${e.status}: ${e.message}`, "api");
    throw new LlmError(`AI call failed: ${(e as Error).message}`, "api");
  }
}

export type LlmJsonFn = (req: LlmJsonRequest) => Promise<unknown>;

import "server-only";
import { z } from "zod";
import { getFacts, getFeatures } from "@/lib/repo";
import { detect } from "./intents";
import { productBrief, briefToContext, catalogIndex } from "./product";
import { llmConfigured, llmJson, type LlmJsonFn } from "./llm";
import { getAgentConfigs } from "./config";
import type { AgentStore } from "./store";

/**
 * Founder → Product Agent questions (admin only). The answer is grounded in the same verified retrieval the Referee
 * uses; with an AI key it is phrased by the model, constrained to the verified context. Unknowns are listed, never guessed.
 */
export interface ProductAnswer {
  text: string;
  source: "ai" | "retrieval";
  unknowns: string[];
  context: ReturnType<typeof briefToContext>;
}

const Schema = z.object({ answer: z.string().min(1).max(4000), unknowns: z.array(z.string()) });

export async function askProductAgent(question: string, store: AgentStore, llm: LlmJsonFn | null = llmConfigured() ? llmJson : null): Promise<ProductAnswer> {
  const [facts, features, configs] = await Promise.all([getFacts(), getFeatures(), getAgentConfigs()]);
  const d = detect(question);
  const brief = productBrief(question, d, facts, features);
  const context = briefToContext(brief);
  const unknowns = brief.gaps.map((g) => g.label);
  await store.agentMessage(null, "founder", "product", "founder_question", { question });

  let answer: ProductAnswer | null = null;
  if (llm && configs.product.enabled) {
    try {
      const raw = await llm({
        system: `${configs.product.instructions}\n\nYou are answering the FOUNDER (internal). Use only the verified catalog and context. If something is not verified, list it under unknowns instead of guessing.\n\n${catalogIndex()}`,
        user: JSON.stringify({ question, verified_context: context, all_verified_facts: facts.filter((f) => f.status === "verified").map((f) => `${f.label}: ${f.value}`), unknown_facts: facts.filter((f) => f.status !== "verified").map((f) => f.label) }),
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["answer", "unknowns"],
          properties: { answer: { type: "string" }, unknowns: { type: "array", items: { type: "string" } } },
        },
        model: configs.product.model,
        effort: "medium",
      });
      const p = Schema.parse(raw);
      answer = { text: p.answer, source: "ai", unknowns: [...new Set([...unknowns, ...p.unknowns])], context };
    } catch (e) {
      await store.error("product", `founder Q&A AI failed: ${(e as Error).message}`);
    }
  }
  if (!answer) {
    const lines = [
      ...context.verified_facts,
      ...(context.ranked_cards ? [`${context.ranked_cards.label}: ${context.ranked_cards.cards.join("; ")}`] : []),
      ...(context.listed_cards ? [`${context.listed_cards.label}: ${context.listed_cards.cards.join("; ")}`] : []),
      ...context.cards,
      ...context.items,
      ...context.rules,
      ...context.quick_start,
      ...context.founder_clarifications,
      ...context.unavailable_features,
    ];
    answer = {
      text: lines.length ? lines.join("\n") : "No verified information matched that question. Try naming a card, item, rule or topic (price, pack, launch…).",
      source: "retrieval",
      unknowns,
      context,
    };
  }
  await store.agentMessage(null, "product", "founder", "founder_answer", { source: answer.source, unknowns: answer.unknowns });
  return answer;
}

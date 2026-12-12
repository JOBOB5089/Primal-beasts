import "server-only";
import { getActiveOffers, getFacts, getFeatures, getSettings, findActiveApproval } from "@/lib/repo";
import { getAgentConfigs } from "./config";
import { publicCampaigns } from "./growth";
import { llmConfigured, llmJson } from "./llm";
import { defaultStore, type AgentStore } from "./store";
import type { RefereeDeps } from "./referee";

/** Loads live business data (DB if configured, verified defaults otherwise) for the Referee. */
export async function loadRefereeDeps(opts: { store?: AgentStore; useAi?: boolean } = {}): Promise<RefereeDeps> {
  const [settings, facts, features, offers, configs] = await Promise.all([getSettings(), getFacts(), getFeatures(), getActiveOffers(), getAgentConfigs()]);
  const useAi = opts.useAi ?? true;
  return {
    store: opts.store ?? defaultStore(),
    settings,
    facts,
    features,
    offers,
    findApproval: findActiveApproval,
    campaigns: publicCampaigns,
    llm: useAi && llmConfigured() ? llmJson : null,
    config: configs.referee,
    productEnabled: configs.product.enabled,
    growthEnabled: configs.growth.enabled,
  };
}

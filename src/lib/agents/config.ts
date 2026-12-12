import "server-only";
import { tryDb, query } from "@/lib/db";
import { DEFAULT_AGENT_CONFIGS, type AgentConfig, type AgentKey } from "./defaults";
export { DEFAULT_AGENT_CONFIGS, type AgentConfig, type AgentKey };

export async function getAgentConfigs(): Promise<Record<AgentKey, AgentConfig>> {
  const rows = await tryDb(
    () => query<{ agent: AgentKey; display_name: string; role: string; instructions: string; model: string; enabled: boolean }>("select * from agent_configs"),
    [],
  );
  const out = structuredClone(DEFAULT_AGENT_CONFIGS);
  for (const r of rows) out[r.agent] = { agent: r.agent, displayName: r.display_name, role: r.role, instructions: r.instructions, model: r.model, enabled: r.enabled };
  return out;
}

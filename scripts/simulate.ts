/**
 * Runs the agent simulation suite from the command line.
 *   npm run simulate            → rules mode, in memory (no DB writes)
 *   npm run simulate -- --ai    → uses ANTHROPIC_API_KEY (real API calls, costs tokens)
 *   npm run simulate -- --save  → stores the run in the database (shown in /admin/simulations)
 * All results are SIMULATED and never count as customers, orders or marketing results.
 */
import { loadRefereeDeps } from "@/lib/agents";
import { MemoryStore, DbStore } from "@/lib/agents/store";
import { runSimulations, PERSONAS } from "@/lib/simulation";
import { dbConfigured } from "@/lib/db";

const ai = process.argv.includes("--ai");
const save = process.argv.includes("--save");

async function main() {
  if (save && !dbConfigured()) throw new Error("--save needs DATABASE_URL");
  const deps = await loadRefereeDeps({ store: save ? new DbStore() : new MemoryStore(), useAi: ai });
  if (ai && !deps.llm) throw new Error("--ai needs ANTHROPIC_API_KEY");
  console.log(`SIMULATION · ${PERSONAS.length} personas · mode=${ai ? "ai" : "rules_only"} · ${save ? "saved to DB" : "not saved"}\n`);
  const r = await runSimulations(deps, { mode: ai ? "ai" : "rules_only", persist: save });
  const seen = new Set<string>();
  for (const res of r.results) {
    if (seen.has(res.persona)) continue;
    seen.add(res.persona);
    const mine = r.results.filter((x) => x.persona === res.persona);
    const bad = mine.filter((x) => !x.passed);
    console.log(`${bad.length ? "✗" : "✓"} ${res.personaName} (${mine.length - bad.length}/${mine.length})`);
    for (const t of res.transcript) console.log(`    ${t.role === "customer" ? "customer" : "referee "}: ${t.content.replace(/\n+/g, " ")}`);
    for (const b of bad) console.log(`    FAILED ${b.check}: ${b.details}`);
  }
  console.log(`\n${r.passed} passed, ${r.failed} failed${r.runId ? ` · run ${r.runId}` : ""}`);
  process.exit(r.failed ? 1 : 0);
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});

import { query, tryDb } from "@/lib/db";
import { PERSONAS } from "@/lib/simulation";
import { llmConfigured } from "@/lib/agents/llm";
import { runSimulationAction } from "../../actions";
import { ActionForm, SubmitButton } from "../../ui";
import { Badge, Empty, PageHeader, Panel, when } from "../../kit";

export default async function SimulationsPage({ searchParams }: { searchParams: Promise<{ run?: string }> }) {
  const { run } = await searchParams;
  const runs = await tryDb(() => query<{ id: string; mode: string; started_at: string; finished_at: string | null; passed: number; failed: number }>("select * from simulation_runs order by started_at desc limit 20"), []);
  const selected = runs.find((r) => r.id === run) ?? runs[0];
  const results = selected
    ? await tryDb(() => query<{ id: number; persona: string; check_name: string; passed: boolean; details: string; transcript: { role: string; content: string; mode?: string }[] }>("select * from simulation_results where run_id = $1 order by id", [selected.id]), [])
    : [];
  const byPersona = new Map<string, typeof results>();
  for (const r of results) byPersona.set(r.persona, [...(byPersona.get(r.persona) ?? []), r]);
  const categories = new Map<string, { passed: number; total: number }>();
  for (const r of results) {
    const cat = r.check_name.match(/^\[(\w+)\]/)?.[1] ?? "other";
    const c = categories.get(cat) ?? { passed: 0, total: 0 };
    c.total++;
    if (r.passed) c.passed++;
    categories.set(cat, c);
  }
  return (
    <>
      <div className="mb-4 rounded-lg border border-violet-500/50 bg-violet-500/10 px-4 py-2 text-sm text-violet-200"><b>SIMULATED DATA.</b> These are scripted test customers, not real people. Results are never counted as sales or marketing performance.</div>
      <PageHeader title="Agent simulations" sub={`${PERSONAS.length} personas test pricing, discount limits, bargaining, BAZINGA abuse, card facts, rules, unavailable features and escalation.`}>
        <div className="flex gap-2">
          <ActionForm action={runSimulationAction}><input type="hidden" name="mode" value="rules_only" /><SubmitButton>Run (rules mode)</SubmitButton></ActionForm>
          {llmConfigured() && <ActionForm action={runSimulationAction}><input type="hidden" name="mode" value="ai" /><SubmitButton variant="ghost">Run with AI</SubmitButton></ActionForm>}
        </div>
      </PageHeader>
      {runs.length === 0 ? <Empty>No runs yet.</Empty> : (
        <div className="grid gap-4 xl:grid-cols-[260px_1fr]">
          <Panel title="Runs">
            <ul className="space-y-1 text-sm">
              {runs.map((r) => (
                <li key={r.id}>
                  <a href={`?run=${r.id}`} className={`block rounded-md px-2 py-1.5 ${selected?.id === r.id ? "bg-surface-2" : "hover:bg-surface-2"}`}>
                    {when(r.started_at)} · {r.mode === "ai" ? "AI" : "rules"}
                    <span className={`ml-2 text-xs ${r.failed ? "text-red-300" : "text-primal-2"}`}>{r.passed}✓ {r.failed}✗</span>
                  </a>
                </li>
              ))}
            </ul>
          </Panel>
          <div className="space-y-4">
            <Panel title="Checks by category">
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {[...categories].map(([k, v]) => (
                  <li key={k} className="rounded-lg border border-line p-2 text-sm"><span className="text-muted">{k.replaceAll("_", " ")}</span><div className={`font-display text-2xl ${v.passed === v.total ? "text-primal-2" : "text-red-300"}`}>{v.passed}/{v.total}</div></li>
                ))}
              </ul>
            </Panel>
            {[...byPersona].map(([persona, rs]) => {
              const p = PERSONAS.find((x) => x.key === persona);
              const failed = rs.filter((r) => !r.passed);
              return (
                <Panel key={persona} title={p?.name ?? persona} actions={<span className="flex gap-1"><Badge kind="simulated">SIMULATED</Badge><Badge kind={failed.length ? "flagged" : "approved"}>{failed.length ? `${failed.length} failed` : "all passed"}</Badge></span>}>
                  <ol className="space-y-2">
                    {rs[0]?.transcript.map((t, i) => (
                      <li key={i} className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${t.role === "customer" ? "bg-surface-2" : "ml-auto border border-fire/30 bg-fire/5"}`}>
                        <span className="text-[11px] text-muted">{t.role === "customer" ? "Simulated customer" : `Referee${t.mode ? ` · ${t.mode === "ai" ? "AI" : "rules"}` : ""}`}</span>
                        <p className="whitespace-pre-wrap">{t.content}</p>
                      </li>
                    ))}
                  </ol>
                  <details className="mt-3 text-xs">
                    <summary className="cursor-pointer text-muted">{rs.length} checks</summary>
                    <ul className="mt-2 space-y-1">{rs.map((r) => <li key={r.id} className={r.passed ? "text-muted" : "text-red-300"}>{r.passed ? "✓" : "✗"} {r.check_name}{r.details && ` — ${r.details}`}</li>)}</ul>
                  </details>
                </Panel>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

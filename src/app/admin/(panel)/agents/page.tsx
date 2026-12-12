import { query, tryDb } from "@/lib/db";
import { getAgentConfigs } from "@/lib/agents/config";
import { llmConfigured } from "@/lib/agents/llm";
import { askProductAgentAction, decideSuggestion, testRefereeAction, updateAgentConfig } from "../../actions";
import { ActionForm, SubmitButton } from "../../ui";
import { Badge, Empty, PageHeader, Panel, input, when } from "../../kit";

export default async function AgentsPage() {
  const configs = await getAgentConfigs();
  const [suggestions, messages, errors] = await Promise.all([
    tryDb(() => query<{ id: string; kind: string; title: string; body: string; source: string; status: string; created_at: string }>("select * from agent_suggestions order by (status = 'pending') desc, created_at desc limit 40"), []),
    tryDb(() => query<{ id: number; from_agent: string; to_agent: string; kind: string; payload: Record<string, unknown>; created_at: string; conversation_id: string | null; source: string | null }>("select m.*, c.source from agent_messages m left join conversations c on c.id = m.conversation_id order by m.id desc limit 40"), []),
    tryDb(() => query<{ id: number; agent: string; error: string; created_at: string }>("select * from agent_errors order by id desc limit 20"), []),
  ]);
  return (
    <>
      <PageHeader title="Agents" sub={`Product Agent (facts), Growth Agent (marketing) and the Referee (customer replies + policy). ${llmConfigured() ? "AI is configured." : "No ANTHROPIC_API_KEY — agents run in deterministic rules mode."}`} />

      <div className="grid gap-4 xl:grid-cols-3">
        {(Object.entries(configs) as [string, (typeof configs)[keyof typeof configs]][]).map(([key, c]) => (
          <Panel key={key} title={c.displayName}>
            <p className="mb-2 text-xs text-muted">{c.role}</p>
            <form action={updateAgentConfig} className="space-y-2">
              <input type="hidden" name="agent" value={key} />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={c.enabled} disabled={key === "referee"} /> enabled{key === "referee" && <span className="text-xs text-muted">(always on — it enforces policy)</span>}</label>
              {key === "referee" && <input type="hidden" name="enabled" value="on" />}
              <input name="model" defaultValue={c.model} className={input} aria-label="Model" />
              <textarea name="instructions" defaultValue={c.instructions} rows={6} className={`${input} text-xs`} aria-label="Instructions" />
              <p className="text-[11px] text-muted">Commercial rules (price, ₹ limit, no bargaining, no unverified promises) are enforced in code and by the reply guard — editing instructions can't remove them.</p>
              <SubmitButton variant="ghost">Save</SubmitButton>
            </form>
          </Panel>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Ask the Product Agent">
          <ActionForm action={askProductAgentAction} pre className="space-y-2">
            <textarea name="question" rows={2} required className={input} placeholder="Which Gods have the highest HP? What does rule 8 say?" />
            <SubmitButton>Ask</SubmitButton>
          </ActionForm>
        </Panel>
        <Panel title="Test the Referee (as a customer)">
          <ActionForm action={testRefereeAction} pre className="space-y-2">
            <textarea name="message" rows={2} required className={input} placeholder="Can I get 2 packs for ₹800?" />
            <SubmitButton>Send test message</SubmitButton>
          </ActionForm>
          <p className="mt-2 text-xs text-muted">Logged as a simulated conversation, not as a customer.</p>
        </Panel>
      </div>

      <Panel title="Growth Agent proposals" className="mt-4">
        {suggestions.length ? (
          <ul className="space-y-3">
            {suggestions.map((s) => (
              <li key={s.id} className="rounded-lg border border-line p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className="text-sm">{s.title}</b>
                  <span className="flex gap-1"><Badge>{s.kind.replaceAll("_", " ")}</Badge>{s.source === "template" && <Badge>template</Badge>}<Badge kind={s.status}>{s.status}</Badge></span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{s.body}</p>
                {s.status === "pending" && (
                  <form action={decideSuggestion} className="mt-2 flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={s.id} />
                    <input name="note" placeholder="Note (optional)" className="min-w-0 flex-1 rounded-md border border-line bg-bg px-2 py-1 text-sm" />
                    <button name="decision" value="approved" className="rounded-md bg-primal px-3 py-1 text-sm font-semibold text-black">Approve</button>
                    <button name="decision" value="rejected" className="rounded-md border border-line px-3 py-1 text-sm">Reject</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        ) : <Empty>No proposals yet. Use “Ask Growth Agent for a plan” on the Growth page.</Empty>}
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Agent communication log">
          {messages.length ? (
            <ol className="space-y-1.5 text-xs">
              {messages.map((m) => (
                <li key={m.id} className="flex justify-between gap-2 border-b border-line pb-1.5">
                  <span><b>{m.from_agent}</b> → <b>{m.to_agent}</b> · {m.kind} {m.source === "simulation" && <Badge kind="simulated">SIM</Badge>}</span>
                  <span className="shrink-0 text-muted">{when(m.created_at)}</span>
                </li>
              ))}
            </ol>
          ) : <Empty>No messages yet.</Empty>}
        </Panel>
        <Panel title="Errors">
          {errors.length ? <ul className="space-y-1.5 text-xs">{errors.map((e) => <li key={e.id} className="border-b border-line pb-1.5"><b>{e.agent}</b> · {when(e.created_at)}<p className="text-muted">{e.error}</p></li>)}</ul> : <Empty>No errors.</Empty>}
        </Panel>
      </div>
    </>
  );
}

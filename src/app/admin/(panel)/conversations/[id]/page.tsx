import Link from "next/link";
import { notFound } from "next/navigation";
import { query, queryOne, tryDb } from "@/lib/db";
import { reviewConversation } from "../../../actions";
import { SubmitButton } from "../../../ui";
import { Badge, PageHeader, Panel, input, when } from "../../../kit";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function ConversationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const conv = await tryDb(() => queryOne<{ id: string; source: string; persona: string | null; review_status: string; review_note: string | null; created_at: string }>("select * from conversations where id = $1", [id]), null);
  if (!conv) notFound();
  const [messages, agentMsgs, escalations] = await Promise.all([
    query<{ id: number; role: string; content: string; meta: Record<string, unknown>; created_at: string }>("select * from conversation_messages where conversation_id = $1 order by id", [id]),
    query<{ id: number; from_agent: string; to_agent: string; kind: string; payload: Record<string, unknown>; created_at: string }>("select * from agent_messages where conversation_id = $1 order by id", [id]),
    query<{ id: string; question: string; reason: string; status: string }>("select id, question, reason, status from escalations where conversation_id = $1", [id]),
  ]);
  return (
    <>
      <Link href="/admin/conversations" className="text-sm text-muted hover:text-text">← Conversations</Link>
      <PageHeader title="Conversation" sub={`Started ${when(conv.created_at)} · source: ${conv.source}${conv.persona ? ` · persona: ${conv.persona}` : ""}`}>
        <span className="flex gap-1">{conv.source === "simulation" && <Badge kind="simulated">SIMULATED</Badge>}<Badge kind={conv.review_status}>{conv.review_status}</Badge></span>
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
        <Panel title="Transcript">
          <ol className="space-y-3">
            {messages.map((m) => (
              <li key={m.id} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${m.role === "customer" ? "bg-surface-2" : "ml-auto border border-fire/30 bg-fire/5"}`}>
                <div className="mb-1 flex gap-2 text-[11px] text-muted">
                  <span>{m.role === "customer" ? "Customer" : "Referee"}</span>
                  {typeof m.meta?.mode === "string" && <span>· {m.meta.mode === "ai" ? "AI" : "rules mode"}</span>}
                  {Array.isArray(m.meta?.aiViolations) && (m.meta.aiViolations as string[]).length > 0 && <span className="text-gold">· AI draft blocked by guard</span>}
                  <span>· {when(m.created_at)}</span>
                </div>
                <p className="whitespace-pre-wrap">{m.content}</p>
              </li>
            ))}
          </ol>
          <form action={reviewConversation} className="mt-5 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row">
            <input type="hidden" name="id" value={conv.id} />
            <input name="note" defaultValue={conv.review_note ?? ""} placeholder="Review note (optional)" className={input} />
            <select name="review_status" defaultValue={conv.review_status} className="rounded-md border border-line bg-bg px-2 text-sm" aria-label="Review status">
              <option value="approved">approved</option><option value="flagged">flagged</option><option value="unreviewed">unreviewed</option>
            </select>
            <SubmitButton variant="ghost">Save review</SubmitButton>
          </form>
        </Panel>
        <div className="space-y-4">
          {escalations.length > 0 && (
            <Panel title="Escalations">
              <ul className="space-y-2 text-sm">{escalations.map((e) => <li key={e.id}><Badge kind={e.status}>{e.status}</Badge> {e.reason}</li>)}</ul>
            </Panel>
          )}
          <Panel title={`Agent-to-agent messages (${agentMsgs.length})`}>
            <ol className="space-y-2 text-xs">
              {agentMsgs.map((a) => (
                <li key={a.id} className="rounded-lg border border-line p-2">
                  <div className="flex justify-between text-muted"><span><b className="text-text">{a.from_agent}</b> → <b className="text-text">{a.to_agent}</b> · {a.kind}</span><span>{when(a.created_at)}</span></div>
                  <details className="mt-1"><summary className="cursor-pointer text-muted">payload</summary><pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words">{JSON.stringify(a.payload, null, 2)}</pre></details>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}

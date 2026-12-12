import Link from "next/link";
import { query, tryDb } from "@/lib/db";
import { resolveEscalation } from "../../actions";
import { SubmitButton } from "../../ui";
import { Badge, Empty, PageHeader, Panel, input, when } from "../../kit";

export default async function ConversationsPage({ searchParams }: { searchParams: Promise<{ tab?: string; source?: string; review?: string }> }) {
  const sp = await searchParams;
  const tab = sp.tab === "escalations" ? "escalations" : "conversations";
  const source = ["customer", "simulation", "founder"].includes(sp.source ?? "") ? sp.source! : "customer";
  const review = ["unreviewed", "approved", "flagged"].includes(sp.review ?? "") ? sp.review! : null;

  const convs = await tryDb(
    () =>
      query<{ id: string; source: string; persona: string | null; review_status: string; updated_at: string; messages: number; first: string | null }>(
        `select c.id, c.source, c.persona, c.review_status, c.updated_at,
           (select count(*)::int from conversation_messages m where m.conversation_id = c.id) as messages,
           (select content from conversation_messages m where m.conversation_id = c.id and m.role = 'customer' order by id limit 1) as first
         from conversations c where c.source = $1 and ($2::text is null or c.review_status = $2) order by c.updated_at desc limit 100`,
        [source, review],
      ),
    [],
  );
  const escalations = await tryDb(
    () => query<{ id: string; question: string; reason: string; status: string; is_simulated: boolean; created_at: string; conversation_id: string | null; founder_answer: string | null }>("select * from escalations order by (status = 'open') desc, created_at desc limit 100"),
    [],
  );

  const tabCls = (on: boolean) => `rounded-full border px-3 py-1 text-sm ${on ? "border-fire text-fire-2" : "border-line text-muted hover:text-text"}`;
  return (
    <>
      <PageHeader title="Conversations" sub="Every chat with the AI assistant, including what the Product and Growth agents told the Referee. Review replies and answer escalations." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="?tab=conversations" className={tabCls(tab === "conversations")}>Conversations</Link>
        <Link href="?tab=escalations" className={tabCls(tab === "escalations")}>Escalations ({escalations.filter((e) => e.status === "open" && !e.is_simulated).length} open)</Link>
      </div>

      {tab === "conversations" ? (
        <>
          <div className="mb-3 flex flex-wrap gap-2 text-xs">
            {["customer", "simulation", "founder"].map((s) => <Link key={s} href={`?source=${s}${review ? `&review=${review}` : ""}`} className={tabCls(source === s)}>{s === "simulation" ? "simulated" : s}</Link>)}
            <span className="mx-2 self-center text-line">|</span>
            {[null, "unreviewed", "approved", "flagged"].map((r) => <Link key={r ?? "any"} href={`?source=${source}${r ? `&review=${r}` : ""}`} className={tabCls(review === r)}>{r ?? "any review"}</Link>)}
          </div>
          <Panel>
            {convs.length ? (
              <ul className="divide-y divide-line">
                {convs.map((c) => (
                  <li key={c.id}>
                    <Link href={`/admin/conversations/${c.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-fire-2">
                      <span className="min-w-0">
                        <span className="line-clamp-1 text-sm">{c.first ?? <em className="text-muted">empty</em>}</span>
                        <span className="text-xs text-muted">{c.messages} messages · {when(c.updated_at)}{c.persona && ` · persona: ${c.persona}`}</span>
                      </span>
                      <span className="flex shrink-0 gap-1">{c.source === "simulation" && <Badge kind="simulated">SIMULATED</Badge>}<Badge kind={c.review_status}>{c.review_status}</Badge></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No conversations here yet.</Empty>
            )}
          </Panel>
        </>
      ) : (
        <div className="space-y-3">
          {escalations.length === 0 && <Empty>No escalations.</Empty>}
          {escalations.map((e) => (
            <Panel key={e.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm">{e.question}</p>
                  <p className="mt-1 text-xs text-muted">{e.reason} · {when(e.created_at)}{e.conversation_id && <> · <Link className="underline" href={`/admin/conversations/${e.conversation_id}`}>conversation</Link></>}</p>
                </div>
                <span className="flex gap-1">{e.is_simulated && <Badge kind="simulated">SIMULATED</Badge>}<Badge kind={e.status}>{e.status}</Badge></span>
              </div>
              {e.status === "open" ? (
                <form action={resolveEscalation} className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input type="hidden" name="id" value={e.id} />
                  <input name="answer" placeholder="Your answer / note (reply to the customer on WhatsApp; add new facts on Product info)" className={input} />
                  <select name="status" className="rounded-md border border-line bg-bg px-2 text-sm" aria-label="Resolution"><option value="answered">answered</option><option value="dismissed">dismissed</option></select>
                  <SubmitButton variant="ghost">Resolve</SubmitButton>
                </form>
              ) : (
                e.founder_answer && <p className="mt-2 text-sm text-primal-2">↳ {e.founder_answer}</p>
              )}
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}

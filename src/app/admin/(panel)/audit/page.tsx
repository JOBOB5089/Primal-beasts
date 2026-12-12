import { query, tryDb } from "@/lib/db";
import { Empty, PageHeader, Panel, when } from "../../kit";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const term = (q ?? "").trim().slice(0, 60);
  const rows = await tryDb(
    () => query<{ id: number; actor: string; action: string; entity: string | null; entity_id: string | null; details: Record<string, unknown>; created_at: string }>("select * from audit_log where ($1 = '' or action ilike '%' || $1 || '%' or entity ilike '%' || $1 || '%') order by id desc limit 300", [term]),
    [],
  );
  return (
    <>
      <PageHeader title="Audit log" sub="Every critical change — prices, offers, approvals, BAZINGA instructions (applied and rejected), facts, features, agent settings, orders and sign-ins." />
      <form className="mb-3"><input name="q" defaultValue={term} placeholder="Filter by action or entity (e.g. founder_instruction, offer, login)" className="w-full rounded-md border border-line bg-bg px-3 py-2 text-sm sm:w-96" /></form>
      <Panel>
        {rows.length ? (
          <ol className="divide-y divide-line text-sm">
            {rows.map((r) => (
              <li key={r.id} className="py-2">
                <div className="flex flex-wrap justify-between gap-2"><span><b>{r.action}</b> <span className="text-muted">by {r.actor}{r.entity && ` · ${r.entity}`}{r.entity_id && ` ${r.entity_id.slice(0, 12)}`}</span></span><span className="text-xs text-muted">{when(r.created_at)}</span></div>
                {Object.keys(r.details).length > 0 && <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words text-xs text-muted">{JSON.stringify(r.details)}</pre>}
              </li>
            ))}
          </ol>
        ) : <Empty>No entries.</Empty>}
      </Panel>
    </>
  );
}

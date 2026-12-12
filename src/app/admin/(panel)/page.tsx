import Link from "next/link";
import { query, tryDb } from "@/lib/db";
import { getFacts, getSettings } from "@/lib/repo";
import { growthMetrics } from "@/lib/agents/growth";
import { Badge, Empty, PageHeader, Panel, Stat, inr, when } from "../kit";

export default async function Overview() {
  const [settings, m, facts] = await Promise.all([getSettings(), growthMetrics(), getFacts()]);
  const [recentQueries, escalations] = await Promise.all([
    tryDb(
      () =>
        query<{ conversation_id: string; content: string; created_at: string }>(
          `select m.conversation_id, m.content, m.created_at from conversation_messages m join conversations c on c.id = m.conversation_id
           where c.source = 'customer' and m.role = 'customer' order by m.id desc limit 8`,
        ),
      [],
    ),
    tryDb(() => query<{ id: string; question: string; reason: string; created_at: string; conversation_id: string | null }>("select id, question, reason, created_at, conversation_id from escalations where status = 'open' and not is_simulated order by created_at desc limit 8"), []),
  ]);
  const gaps = facts.filter((f) => f.status !== "verified");
  const pct = Math.min(100, Math.round((m.customersAcquired / settings.customer_target) * 100));
  return (
    <>
      <PageHeader title="Overview" sub="Real numbers only — everything here comes from orders and conversations you record. Simulations are excluded." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Orders" value={m.ordersReceived} hint={`${m.ordersCompleted} completed · ${m.packsSold} packs`} />
        <Stat label="Customers acquired" value={m.customersAcquired} hint="with a paid/delivered/completed order" tone="primal" />
        <Stat label="Revenue (recorded)" value={inr(m.revenue)} hint="paid, delivered or completed" tone="fire" />
        <Stat label="Order taps" value={m.orderButtonTaps} hint={m.conversionRate == null ? "anonymous WhatsApp button taps" : `≈${Math.round(m.conversionRate * 100)}% became orders`} />
      </div>

      <Panel title={`Progress to first ${settings.customer_target} customers`} className="mt-4">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-display text-3xl">{m.customersAcquired} / {settings.customer_target}</span>
          <span className="text-muted">{pct}%</span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-gradient-to-r from-primal to-fire" style={{ width: `${pct}%` }} />
        </div>
        {!settings.whatsapp_number && (
          <p className="mt-3 text-sm text-fire-2">
            The WhatsApp order number is not set, so order buttons on the site are disabled. <Link href="/admin/commercial" className="underline">Set it in Pricing →</Link>
          </p>
        )}
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Open escalations (need your answer)" actions={<Link href="/admin/conversations?tab=escalations" className="text-xs text-muted hover:text-text">All →</Link>}>
          {escalations.length ? (
            <ul className="divide-y divide-line text-sm">
              {escalations.map((e) => (
                <li key={e.id} className="py-2">
                  <p className="line-clamp-2">{e.question}</p>
                  <p className="mt-0.5 text-xs text-muted">{e.reason} · {when(e.created_at)}{e.conversation_id && <> · <Link className="underline" href={`/admin/conversations/${e.conversation_id}`}>open</Link></>}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No open escalations.</Empty>
          )}
        </Panel>
        <Panel title="Latest customer questions" actions={<Link href="/admin/conversations" className="text-xs text-muted hover:text-text">All →</Link>}>
          {recentQueries.length ? (
            <ul className="divide-y divide-line text-sm">
              {recentQueries.map((q, i) => (
                <li key={i} className="flex justify-between gap-3 py-2">
                  <Link href={`/admin/conversations/${q.conversation_id}`} className="line-clamp-1 hover:text-fire-2">{q.content}</Link>
                  <span className="shrink-0 text-xs text-muted">{when(q.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No customer chats yet.</Empty>
          )}
        </Panel>
      </div>

      <Panel title="Information the agents are waiting on" className="mt-4" actions={<Link href="/admin/products" className="text-xs text-muted hover:text-text">Edit →</Link>}>
        {gaps.length ? (
          <ul className="flex flex-wrap gap-2">
            {gaps.map((g) => (
              <li key={g.key}><Badge kind="needs_founder_input">{g.label}</Badge></li>
            ))}
          </ul>
        ) : (
          <Empty>Everything customers commonly ask about is verified.</Empty>
        )}
        <p className="mt-3 text-xs text-muted">Until these are verified, agents tell customers the founder will confirm — they never guess.</p>
      </Panel>
    </>
  );
}

import { query, tryDb } from "@/lib/db";
import { growthMetrics } from "@/lib/agents/growth";
import { createCampaign, generatePlanAction, updateCampaign } from "../../actions";
import { ActionForm, SubmitButton } from "../../ui";
import { Badge, CHANNEL_LABEL, Empty, PageHeader, Panel, Stat, inr, input, label, when } from "../../kit";

export default async function GrowthPage() {
  const m = await growthMetrics();
  const campaigns = await tryDb(
    () =>
      query<{ id: string; name: string; channel: string; description: string; status: string; is_public: boolean; verified_results: string | null; created_by: string; created_at: string; orders: number; revenue: number }>(
        `select c.*, count(o.id)::int as orders, coalesce(sum(o.total) filter (where o.status in ('paid','delivered','completed')),0)::int as revenue
         from campaigns c left join orders o on o.campaign_id = c.id group by c.id order by c.created_at desc`,
      ),
    [],
  );
  const maxDaily = Math.max(1, ...m.daily.map((d) => d.orders));
  return (
    <>
      <PageHeader title="Growth & campaigns" sub="Metrics are computed only from orders, customers and feedback you record. Nothing is estimated or invented.">
        <ActionForm action={generatePlanAction}><SubmitButton>Ask Growth Agent for a plan</SubmitButton></ActionForm>
      </PageHeader>
      {!m.available && <p className="mb-4 text-sm text-fire-2">Connect the database to see metrics.</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Customers" value={`${m.customersAcquired}/${m.target}`} hint={`${m.remaining} to go`} tone="primal" />
        <Stat label="Packs sold" value={m.packsSold} hint={`${m.ordersCompleted} orders completed`} />
        <Stat label="Revenue" value={inr(m.revenue)} tone="fire" />
        <Stat label="Tap → order" value={m.conversionRate == null ? "—" : `${Math.round(m.conversionRate * 100)}%`} hint={`${m.orderButtonTaps} taps · ${m.enquiries} chats`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Customers by channel">
          {m.channels.length ? (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted"><tr><th className="py-1">Channel</th><th>Customers</th><th>Orders</th><th>Revenue</th></tr></thead>
              <tbody className="divide-y divide-line">{m.channels.map((c) => <tr key={c.channel}><td className="py-1.5">{CHANNEL_LABEL[c.channel] ?? c.channel}</td><td>{c.customers}</td><td>{c.orders}</td><td>{inr(c.revenue)}</td></tr>)}</tbody>
            </table>
          ) : <Empty>No orders recorded yet.</Empty>}
        </Panel>
        <Panel title="Orders · last 30 days">
          {m.daily.length ? (
            <div className="flex h-32 items-end gap-1" role="img" aria-label="Orders per day">
              {m.daily.map((d) => <div key={d.day} title={`${d.day}: ${d.orders}`} className="flex-1 rounded-t bg-fire/80" style={{ height: `${(d.orders / maxDaily) * 100}%` }} />)}
            </div>
          ) : <Empty>No orders in the last 30 days.</Empty>}
        </Panel>
        <Panel title="What customers are concerned about (real chats)">
          {m.concerns.length ? <ul className="space-y-1 text-sm">{m.concerns.map((c) => <li key={c.concern} className="flex justify-between"><span>{c.concern.replaceAll("_", " ")}</span><span className="text-muted">{c.count}</span></li>)}</ul> : <Empty>No concerns logged yet.</Empty>}
        </Panel>
        <Panel title="Add a campaign">
          <ActionForm action={createCampaign} className="grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="c_name">Name</label><input id="c_name" name="name" required className={input} /></div>
            <div><label className={label} htmlFor="c_ch">Channel</label><select id="c_ch" name="channel" className={input}>{Object.entries(CHANNEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div className="sm:col-span-2"><label className={label} htmlFor="c_desc">Plan</label><textarea id="c_desc" name="description" rows={2} className={input} /></div>
            <div><label className={label} htmlFor="c_s">Starts</label><input id="c_s" name="starts_at" type="date" className={input} /></div>
            <div><label className={label} htmlFor="c_e">Ends</label><input id="c_e" name="ends_at" type="date" className={input} /></div>
            <div><SubmitButton>Add campaign</SubmitButton></div>
          </ActionForm>
        </Panel>
      </div>

      <h2 className="mt-8 mb-3 font-display text-2xl">Campaigns</h2>
      {campaigns.length === 0 && <Empty>No campaigns yet. Approved Growth Agent proposals appear here.</Empty>}
      <div className="space-y-3">
        {campaigns.map((c) => (
          <Panel key={c.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-semibold">{c.name} <span className="text-xs font-normal text-muted">· {CHANNEL_LABEL[c.channel]} · by {c.created_by === "growth_agent" ? "Growth Agent" : "you"} · {when(c.created_at)}</span></h3>
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{c.description.replace(/\n\n\[channel: \w+\]$/, "")}</p>
              </div>
              <div className="text-right text-sm"><Badge kind={c.status}>{c.status}</Badge><p className="mt-1 text-xs text-muted">{c.orders} orders · {inr(c.revenue)}</p></div>
            </div>
            <form action={updateCampaign} className="mt-3 grid gap-2 border-t border-line pt-3 sm:grid-cols-[160px_1fr_auto_auto] sm:items-center">
              <input type="hidden" name="id" value={c.id} />
              <select name="status" defaultValue={c.status} className="rounded-md border border-line bg-bg px-2 py-1.5 text-sm" aria-label="Campaign status">{["proposed", "active", "completed", "cancelled"].map((s) => <option key={s}>{s}</option>)}</select>
              <input name="verified_results" defaultValue={c.verified_results ?? ""} placeholder="Verified results (only real numbers)" className="rounded-md border border-line bg-bg px-2 py-1.5 text-sm" aria-label="Verified results" />
              <label className="flex items-center gap-1 text-xs text-muted" title="Lets the assistant mention this campaign to customers"><input type="checkbox" name="is_public" defaultChecked={c.is_public} /> assistant may mention</label>
              <SubmitButton variant="ghost">Save</SubmitButton>
            </form>
          </Panel>
        ))}
      </div>
    </>
  );
}

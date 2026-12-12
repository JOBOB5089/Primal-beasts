import { query, tryDb } from "@/lib/db";
import { getActiveOffers, getSettings } from "@/lib/repo";
import { createOrder, updateOrderStatus } from "../../actions";
import { ActionForm, SubmitButton } from "../../ui";
import { CHANNEL_LABEL, Badge, Empty, PageHeader, Panel, inr, input, label, when } from "../../kit";

const STATUSES = ["received", "confirmed", "paid", "delivered", "completed", "cancelled"];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = STATUSES.includes(status ?? "") ? status! : null;
  const [settings, offers, customers, campaigns, orders] = await Promise.all([
    getSettings(),
    getActiveOffers(),
    tryDb(() => query<{ id: string; display_name: string }>("select id, display_name from customers order by created_at desc limit 500"), []),
    tryDb(() => query<{ id: string; name: string }>("select id, name from campaigns where status in ('proposed','active') order by created_at desc"), []),
    tryDb(
      () =>
        query<{ id: string; display_name: string | null; quantity: number; unit_price: number; discount_per_pack: number; total: number; channel: string | null; status: string; created_at: string; notes: string | null; approval_code: string | null; offer_title: string | null }>(
          `select o.*, c.display_name, a.code as approval_code, f.title as offer_title from orders o
           left join customers c on c.id = o.customer_id left join discount_approvals a on a.id = o.approval_id left join offers f on f.id = o.offer_id
           where ($1::text is null or o.status = $1) order by o.created_at desc limit 200`,
          [filter],
        ),
      [],
    ),
  ]);
  return (
    <>
      <PageHeader title="Orders" sub="Orders arrive on WhatsApp. Record them here so the dashboard and Growth Agent work from real data. Prices are enforced: official price, an active offer (≤ limit) or a founder approval code." />
      <Panel title="Record an order">
        {customers.length === 0 ? (
          <Empty>Add the customer first on the Customers page.</Empty>
        ) : (
          <ActionForm action={createOrder} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={label} htmlFor="customer_id">Customer</label>
              <select id="customer_id" name="customer_id" required className={input}>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.display_name}</option>)}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="quantity">Packs</label>
              <input id="quantity" name="quantity" type="number" min={1} max={100} defaultValue={1} required className={input} />
            </div>
            <div>
              <label className={label} htmlFor="pricing">Price</label>
              <select id="pricing" name="pricing" className={input} defaultValue="official">
                <option value="official">Official {inr(settings.official_price)}</option>
                {offers.map((o) => <option key={o.id} value={`offer:${o.id}`}>{o.title} (−{inr(o.discount_amount)})</option>)}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="approval">…or approval code</label>
              <input id="approval" name="approval" placeholder="PB-XXXXXX" className={input} pattern="PB-[A-Za-z0-9]{6}" />
              <p className="mt-1 text-[11px] text-muted">If filled, overrides the price choice.</p>
            </div>
            <div>
              <label className={label} htmlFor="channel">Channel</label>
              <select id="channel" name="channel" className={input}>
                {Object.entries(CHANNEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="campaign_id">Campaign (optional)</label>
              <select id="campaign_id" name="campaign_id" className={input} defaultValue="">
                <option value="">—</option>
                {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={label} htmlFor="notes">Notes</label>
              <input id="notes" name="notes" maxLength={500} className={input} />
            </div>
            <div className="flex items-end"><SubmitButton>Record order</SubmitButton></div>
          </ActionForm>
        )}
      </Panel>

      <div className="mt-6 flex flex-wrap gap-2 text-sm">
        {[null, ...STATUSES].map((s) => (
          <a key={s ?? "all"} href={s ? `?status=${s}` : "?"} className={`rounded-full border px-3 py-1 ${filter === s ? "border-fire text-fire-2" : "border-line text-muted hover:text-text"}`}>{s ?? "all"}</a>
        ))}
      </div>
      <div className="mt-3 overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-surface-2 text-left text-xs uppercase tracking-wider text-muted">
            <tr><th className="p-3">Date</th><th className="p-3">Customer</th><th className="p-3">Packs</th><th className="p-3">Price / pack</th><th className="p-3">Total</th><th className="p-3">Channel</th><th className="p-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.map((o) => (
              <tr key={o.id} className="align-top">
                <td className="p-3 text-muted">{when(o.created_at)}</td>
                <td className="p-3">{o.display_name ?? <span className="text-muted">deleted</span>}{o.notes && <p className="text-xs text-muted">{o.notes}</p>}</td>
                <td className="p-3">{o.quantity}</td>
                <td className="p-3">
                  {inr(o.unit_price - o.discount_per_pack)}
                  {o.discount_per_pack > 0 && <p className="text-xs text-muted">−{inr(o.discount_per_pack)} {o.approval_code ? `code ${o.approval_code}` : o.offer_title}</p>}
                </td>
                <td className="p-3 font-semibold">{inr(o.total)}</td>
                <td className="p-3">{o.channel ? CHANNEL_LABEL[o.channel] : "—"}</td>
                <td className="p-3">
                  <form action={updateOrderStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={o.id} />
                    <select name="status" defaultValue={o.status} className="rounded border border-line bg-bg px-2 py-1 text-xs" aria-label="Order status">
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <SubmitButton variant="ghost" className="!px-2 !py-1 text-xs">Save</SubmitButton>
                  </form>
                  <div className="mt-1"><Badge kind={o.status}>{o.status}</Badge></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <div className="p-4"><Empty>No orders recorded{filter ? ` with status “${filter}”` : ""}.</Empty></div>}
      </div>
    </>
  );
}

import { query, tryDb } from "@/lib/db";
import { addFeedback, createCustomer, deleteCustomer } from "../../actions";
import { ActionForm, ConfirmButton, SubmitButton } from "../../ui";
import { CHANNEL_LABEL, Empty, PageHeader, Panel, inr, input, label, when } from "../../kit";

export default async function CustomersPage() {
  const [customers, feedback] = await Promise.all([
    tryDb(
      () =>
        query<{ id: string; display_name: string; contact: string | null; is_minor: boolean | null; acquisition_channel: string | null; notes: string | null; created_at: string; orders: number; spent: number }>(
          `select c.*, count(o.id)::int as orders, coalesce(sum(o.total) filter (where o.status in ('paid','delivered','completed')),0)::int as spent
           from customers c left join orders o on o.customer_id = c.id group by c.id order by c.created_at desc limit 500`,
        ),
      [],
    ),
    tryDb(() => query<{ id: string; text: string; created_at: string; display_name: string | null }>("select f.id, f.text, f.created_at, c.display_name from customer_feedback f left join customers c on c.id = f.customer_id order by f.created_at desc limit 100"), []),
  ]);
  return (
    <>
      <PageHeader title="Customers & feedback" sub="Many customers are under 18: store only a first name or nickname and, if needed, a contact number (a parent's for minors). Never publish these details." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Add customer">
          <ActionForm action={createCustomer} className="grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="display_name">First name / nickname</label><input id="display_name" name="display_name" required maxLength={60} className={input} /></div>
            <div><label className={label} htmlFor="contact">Contact (optional)</label><input id="contact" name="contact" maxLength={30} inputMode="tel" className={input} placeholder="WhatsApp number" /></div>
            <div>
              <label className={label} htmlFor="is_minor">Under 18?</label>
              <select id="is_minor" name="is_minor" className={input} defaultValue=""><option value="">Unknown</option><option value="yes">Yes (use parent contact)</option><option value="no">No</option></select>
            </div>
            <div>
              <label className={label} htmlFor="acquisition_channel">How they found us</label>
              <select id="acquisition_channel" name="acquisition_channel" className={input}>{Object.entries(CHANNEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </div>
            <div className="sm:col-span-2"><label className={label} htmlFor="notes">Notes</label><input id="notes" name="notes" maxLength={500} className={input} /></div>
            <div><SubmitButton>Add customer</SubmitButton></div>
          </ActionForm>
        </Panel>
        <Panel title="Record feedback">
          <ActionForm action={addFeedback} className="space-y-3">
            <div>
              <label className={label} htmlFor="fb_customer">Customer (optional)</label>
              <select id="fb_customer" name="customer_id" className={input} defaultValue=""><option value="">Anonymous</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.display_name}</option>)}</select>
            </div>
            <div><label className={label} htmlFor="text">Feedback</label><textarea id="text" name="text" required rows={3} maxLength={2000} className={input} /></div>
            <SubmitButton>Save feedback</SubmitButton>
          </ActionForm>
          <p className="mt-2 text-xs text-muted">The Growth Agent reads feedback (not simulations) when proposing improvements.</p>
        </Panel>
      </div>

      <Panel title={`Customers (${customers.length})`} className="mt-4">
        {customers.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-muted"><tr><th className="py-2">Name</th><th>Contact</th><th>Channel</th><th>Orders</th><th>Paid</th><th>Added</th><th /></tr></thead>
              <tbody className="divide-y divide-line">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2">{c.display_name}{c.is_minor && <span className="ml-1 text-[10px] text-gold">minor</span>}{c.notes && <p className="text-xs text-muted">{c.notes}</p>}</td>
                    <td className="text-muted">{c.contact ?? "—"}</td>
                    <td>{c.acquisition_channel ? CHANNEL_LABEL[c.acquisition_channel] : "—"}</td>
                    <td>{c.orders}</td>
                    <td>{inr(c.spent)}</td>
                    <td className="text-muted">{when(c.created_at)}</td>
                    <td className="text-right">
                      <form action={deleteCustomer}><input type="hidden" name="id" value={c.id} /><ConfirmButton message={`Delete ${c.display_name}'s personal data? Their orders stay (anonymised).`}>Delete</ConfirmButton></form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No customers yet.</Empty>
        )}
      </Panel>

      <Panel title="Feedback" className="mt-4">
        {feedback.length ? (
          <ul className="divide-y divide-line text-sm">{feedback.map((f) => <li key={f.id} className="py-2"><p>{f.text}</p><p className="text-xs text-muted">{f.display_name ?? "Anonymous"} · {when(f.created_at)}</p></li>)}</ul>
        ) : (
          <Empty>No feedback recorded.</Empty>
        )}
      </Panel>
    </>
  );
}

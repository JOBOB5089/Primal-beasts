import { query, tryDb } from "@/lib/db";
import { getSettings } from "@/lib/repo";
import { createOffer, founderInstruction, revokeApproval, toggleOffer, updateWhatsapp } from "../../actions";
import { ActionForm, SubmitButton } from "../../ui";
import { Badge, Empty, PageHeader, Panel, inr, input, label, when } from "../../kit";
import { InstructionFields } from "./instruction-fields";

export default async function CommercialPage() {
  const settings = await getSettings();
  const [offers, approvals, instructions] = await Promise.all([
    tryDb(() => query<{ id: string; title: string; description: string; discount_amount: number; active: boolean; ends_at: string | null; created_at: string }>("select * from offers order by created_at desc"), []),
    tryDb(() => query<{ id: string; code: string; customer_ref: string; discount_amount: number; final_price: number; max_uses: number; uses: number; expires_at: string; requires_bazinga: boolean; status: string; created_at: string }>("select * from discount_approvals order by created_at desc limit 50"), []),
    tryDb(() => query<{ id: number; action: string; details: Record<string, unknown>; created_at: string }>("select id, action, details, created_at from audit_log where entity = 'founder_instruction' order by id desc limit 20"), []),
  ]);
  const floor = settings.official_price - settings.max_discount;
  return (
    <>
      <PageHeader title="Pricing & approvals" sub="Agents can never bargain or offer discounts themselves. They only mention offers you activate here, and approval codes you issue to a specific customer." />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-4"><div className="text-xs uppercase tracking-wider text-muted">Official price</div><div className="font-display text-4xl">{inr(settings.official_price)}</div></div>
        <div className="rounded-xl border border-line bg-surface p-4"><div className="text-xs uppercase tracking-wider text-muted">Maximum discount</div><div className="font-display text-4xl">{inr(settings.max_discount)}</div></div>
        <div className="rounded-xl border border-line bg-surface p-4"><div className="text-xs uppercase tracking-wider text-muted">Lowest normal price</div><div className="font-display text-4xl">{inr(floor)}</div><div className="text-xs text-muted">Below this only with BAZINGA</div></div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="WhatsApp order number">
          <ActionForm action={updateWhatsapp} resetOnSuccess={false} className="flex flex-col gap-2 sm:flex-row">
            <input name="whatsapp_number" defaultValue={settings.whatsapp_number} inputMode="tel" placeholder="91XXXXXXXXXX" className={input} aria-label="WhatsApp number with country code" />
            <SubmitButton>Save</SubmitButton>
          </ActionForm>
          <p className="mt-2 text-xs text-muted">{settings.whatsapp_number ? "Order buttons on the website open WhatsApp with a prefilled order message." : "Not set — order buttons show “opening soon” instead of a link."}</p>
        </Panel>

        <Panel title="Create an offer (≤ max discount)">
          <ActionForm action={createOffer} className="grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="o_title">Title</label><input id="o_title" name="title" required maxLength={80} className={input} placeholder="School launch week" /></div>
            <div><label className={label} htmlFor="o_amt">Discount per pack (₹)</label><input id="o_amt" name="discount_amount" type="number" min={1} max={settings.max_discount} required className={input} /></div>
            <div><label className={label} htmlFor="o_desc">Who it's for</label><input id="o_desc" name="description" maxLength={300} className={input} /></div>
            <div><label className={label} htmlFor="o_end">Ends (optional)</label><input id="o_end" name="ends_at" type="date" className={input} /></div>
            <div><SubmitButton>Create offer</SubmitButton></div>
          </ActionForm>
        </Panel>
      </div>

      <Panel title="Offers" className="mt-4">
        {offers.length ? (
          <ul className="divide-y divide-line text-sm">
            {offers.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <b>{o.title}</b> — {inr(o.discount_amount)} off → {inr(settings.official_price - o.discount_amount)} {o.active ? <Badge kind="active">active</Badge> : <Badge>inactive</Badge>}
                  <p className="text-xs text-muted">{o.description}{o.ends_at && ` · ends ${when(o.ends_at)}`}</p>
                </div>
                <form action={toggleOffer}>
                  <input type="hidden" name="id" value={o.id} /><input type="hidden" name="active" value={String(!o.active)} />
                  <SubmitButton variant="ghost">{o.active ? "Deactivate" : "Activate"}</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No offers. Customers asking for a discount are told the price is {inr(settings.official_price)}.</Empty>
        )}
        <p className="mt-2 text-xs text-muted">Active offers are mentioned by the assistant only when a customer asks about discounts.</p>
      </Panel>

      <Panel title="Founder instruction · approval codes & BAZINGA override" className="mt-4 border-fire/40">
        <div className="mb-4 space-y-1 text-sm text-muted">
          <p>Issue a single-customer discount code, or change the price/limit. Rules enforced on the server:</p>
          <ul className="list-disc pl-5">
            <li>Up to {inr(settings.max_discount)} off: allowed with your password.</li>
            <li>More than {inr(settings.max_discount)} off, or changing the official price or the limit: the instruction text must also contain the exact word <code className="text-fire-2">BAZINGA</code> (capitals).</li>
            <li>Only the one change you specify is applied. Customers typing “bazinga” in chat have no effect.</li>
            <li>Every attempt — approved or rejected — is written to the audit log.</li>
          </ul>
        </div>
        <ActionForm action={founderInstruction} className="space-y-3">
          <InstructionFields maxDiscount={settings.max_discount} price={settings.official_price} />
          <div><label className={label} htmlFor="instruction_text">Instruction (in your words)</label><textarea id="instruction_text" name="instruction_text" rows={2} maxLength={1000} required className={input} placeholder="e.g. Give Aarav's school group ₹150 off for 3 packs. BAZINGA" /></div>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div><label className={label} htmlFor="password">Confirm your password</label><input id="password" name="password" type="password" autoComplete="current-password" required className={input} /></div>
            <div className="flex items-end"><SubmitButton>Apply instruction</SubmitButton></div>
          </div>
        </ActionForm>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Approval codes">
          {approvals.length ? (
            <ul className="divide-y divide-line text-sm">
              {approvals.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div>
                    <code className="text-fire-2">{a.code}</code> · {a.customer_ref} · {inr(a.final_price)}/pack (−{inr(a.discount_amount)}) {a.requires_bazinga && <Badge kind="needs_founder_input">BAZINGA</Badge>} <Badge kind={a.status}>{a.status}</Badge>
                    <p className="text-xs text-muted">{a.uses}/{a.max_uses} used · expires {when(a.expires_at)}</p>
                  </div>
                  {a.status === "active" && (
                    <form action={revokeApproval}><input type="hidden" name="id" value={a.id} /><SubmitButton variant="danger">Revoke</SubmitButton></form>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No approval codes issued.</Empty>
          )}
        </Panel>
        <Panel title="Recent founder instructions">
          {instructions.length ? (
            <ul className="divide-y divide-line text-sm">
              {instructions.map((i) => (
                <li key={i.id} className="py-2">
                  <Badge kind={i.action.endsWith("applied") ? "approved" : "flagged"}>{i.action.endsWith("applied") ? "applied" : "rejected"}</Badge>{" "}
                  <span className="text-muted">{when(i.created_at)}</span>
                  <p className="mt-1 line-clamp-2">{String(i.details.instruction_text ?? "")}</p>
                  <p className="text-xs text-muted">{String(i.details.reason ?? "")}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>None yet.</Empty>
          )}
        </Panel>
      </div>
    </>
  );
}

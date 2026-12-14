import Link from "next/link";
import { CARDS, ITEMS, cardArtwork } from "@/data/catalog";
import { RULES, QUICK_START, CLARIFICATIONS } from "@/data/rules";
import { getFacts } from "@/lib/repo";
import { addFact, updateFact } from "../../actions";
import { ActionForm, SubmitButton } from "../../ui";
import { Badge, PageHeader, Panel, input, label } from "../../kit";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "facts" } = await searchParams;
  const facts = await getFacts();
  const withArt = CARDS.filter((c) => cardArtwork(c)).length;
  const tabs = [["facts", "Business facts"], ["cards", `Cards (${CARDS.length})`], ["items", `Items (${ITEMS.length})`], ["rules", "Rules"]] as const;
  return (
    <>
      <PageHeader title="Product information" sub="The single source of truth the agents answer from. Agents never answer a fact marked “needs your input” — they escalate it to you." />
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, v]) => <Link key={k} href={`?tab=${k}`} className={`rounded-full border px-3 py-1 text-sm ${tab === k ? "border-fire text-fire-2" : "border-line text-muted hover:text-text"}`}>{v}</Link>)}
      </div>

      {tab === "facts" && (
        <div className="space-y-3">
          {facts.map((f) => (
            <Panel key={f.key}>
              <ActionForm action={updateFact} resetOnSuccess={false}>
                <input type="hidden" name="key" value={f.key} />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{f.label}</h3>
                  <Badge kind={f.status}>{f.status === "verified" ? "verified" : "needs your input"}</Badge>
                </div>
                {f.question && <p className="mt-1 text-sm text-fire-2">Question for you: {f.question}</p>}
                <textarea name="value" defaultValue={f.value} rows={2} maxLength={1500} className={`${input} mt-2`} aria-label={`${f.label} value`} />
                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
                  <select name="status" defaultValue={f.status} className="rounded-md border border-line bg-bg px-2 py-1" aria-label="Status">
                    <option value="verified">verified</option><option value="needs_founder_input">needs your input</option>
                  </select>
                  <label className="flex items-center gap-2 text-muted"><input type="checkbox" name="is_public" defaultChecked={f.isPublic} /> show in public FAQ</label>
                  <SubmitButton variant="ghost">Save</SubmitButton>
                </div>
              </ActionForm>
            </Panel>
          ))}
          <Panel title="Add a verified fact">
            <ActionForm action={addFact} className="grid gap-3 sm:grid-cols-2">
              <div><label className={label} htmlFor="nf_label">Label</label><input id="nf_label" name="label" required className={input} placeholder="e.g. Delivery areas" /></div>
              <div><label className={label} htmlFor="nf_topics">Keywords (comma-separated)</label><input id="nf_topics" name="topics" className={input} placeholder="delivery, shipping" /></div>
              <div className="sm:col-span-2"><label className={label} htmlFor="nf_value">Verified answer</label><textarea id="nf_value" name="value" required rows={2} className={input} /></div>
              <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" name="is_public" /> show in public FAQ</label>
              <div className="sm:text-right"><SubmitButton>Add fact</SubmitButton></div>
            </ActionForm>
            <p className="mt-2 text-xs text-muted">Agents use this fact when a customer's question contains one of its keywords.</p>
          </Panel>
        </div>
      )}

      {tab === "cards" && (
        <Panel title={`Card set — artwork ${withArt}/${CARDS.length}`}>
          <p className="mb-3 text-sm text-muted">Card data comes from your workbook (<code>data/Primal_beasts.xlsx</code>) and is not edited here, so stats can never drift from the printed cards. To change a card: update the workbook, run <code>npm run import:workbook</code>, then <code>npm run db:seed</code>. Add artwork as <code>public/artwork/cards/&lt;slug&gt;.png</code>.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-muted"><tr><th className="py-2">#</th><th>Name</th><th>Class</th><th>Element</th><th>Power</th><th>HP</th><th>Artwork</th></tr></thead>
              <tbody className="divide-y divide-line">
                {CARDS.map((c) => (
                  <tr key={c.number}>
                    <td className="py-1.5 text-muted">{c.number}</td>
                    <td><Link href={`/cards/${c.slug}`} className="hover:text-fire-2" target="_blank">{c.name}</Link>{c.corrections.length > 0 && <span className="ml-1 text-[10px] text-gold">corrected</span>}</td>
                    <td>{c.cardClass}</td><td>{c.element}</td><td>{c.power}</td><td>{c.hp}</td>
                    <td>{cardArtwork(c) ? <Badge kind="verified">official</Badge> : <Badge>placeholder</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {tab === "items" && (
        <Panel title="Items">
          <p className="mb-3 text-sm text-muted">Chrono Gear and Chronorex Hourglass are omitted, as you instructed. How items are played isn't covered by the printed rules yet — agents escalate item-ruling questions.</p>
          <ul className="grid gap-2 sm:grid-cols-2">{ITEMS.map((i) => <li key={i.number} className="rounded-lg border border-line p-3 text-sm"><b>{i.name}</b> <Badge>{i.rarity}</Badge><p className="mt-1 text-muted">{i.ability}</p></li>)}</ul>
        </Panel>
      )}

      {tab === "rules" && (
        <div className="space-y-4">
          <Panel title="Quick start (printed on pack)"><ol className="list-decimal space-y-1 pl-5 text-sm">{QUICK_START.map((s) => <li key={s.step}>{s.printed}</li>)}</ol></Panel>
          <Panel title="Rules (1–14 printed on pack, 15+ added by founder)"><ol className="list-decimal space-y-1 pl-5 text-sm">{RULES.map((r) => <li key={r.number}>{r.printed}{r.source === "founder" ? ` (added by founder ${r.addedOn})` : ""}</li>)}</ol></Panel>
          <Panel title="Your clarifications"><ul className="list-disc space-y-1 pl-5 text-sm">{CLARIFICATIONS.map((c) => <li key={c.id}>{c.text}</li>)}</ul></Panel>
          <p className="text-xs text-muted">Rules are kept word-for-word from the pack and changed only in code review, so gameplay can't be altered silently.</p>
        </div>
      )}
    </>
  );
}

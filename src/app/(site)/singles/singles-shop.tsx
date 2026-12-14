"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { CARDS } from "@/data/catalog";
import { CardFace } from "@/components/card-face";
import { OrderButton } from "@/components/order-button";
import { whatsappSinglesLink } from "@/lib/whatsapp";

type Tier = "Common" | "Uncommon" | "Rare" | "Ultra Rare" | "Mythic";
const TIER_STYLE: Record<Tier, string> = {
  Common: "border-white/25 text-white/80",
  Uncommon: "border-sky-400/60 text-sky-300",
  Rare: "border-primal/70 text-primal-2",
  "Ultra Rare": "border-fire/70 text-fire-2",
  Mythic: "border-gold/80 text-gold",
};
const FILTERS: ("All" | Tier)[] = ["All", "Mythic", "Ultra Rare", "Rare", "Uncommon", "Common"];
const MAX_IN_BASKET = 20;

export function SinglesShop({ items, number }: { items: { slug: string; tier: Tier; price: number }[]; number: string }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [q, setQ] = useState("");
  const [basket, setBasket] = useState<string[]>([]);
  const bySlug = useMemo(() => new Map(items.map((i) => [i.slug, i])), [items]);
  const cards = useMemo(() => {
    const t = q.trim().toLowerCase();
    return CARDS.filter((c) => bySlug.has(c.slug))
      .filter((c) => filter === "All" || bySlug.get(c.slug)!.tier === filter)
      .filter((c) => !t || c.name.toLowerCase().includes(t) || String(c.number) === t || c.element.toLowerCase().includes(t))
      .sort((a, b) => bySlug.get(b.slug)!.price - bySlug.get(a.slug)!.price || a.number - b.number);
  }, [q, filter, bySlug]);
  const chosen = basket.map((s) => ({ card: CARDS.find((c) => c.slug === s)!, ...bySlug.get(s)! }));
  const total = chosen.reduce((s, c) => s + c.price, 0);
  const href = whatsappSinglesLink(
    number,
    chosen.map((c) => ({ number: c.card.number, name: c.card.name, tier: c.tier, price: c.price })),
  );
  const toggle = (slug: string) => setBasket((b) => (b.includes(slug) ? b.filter((x) => x !== slug) : b.length >= MAX_IN_BASKET ? b : [...b, slug]));

  return (
    <>
      <div className="mt-10 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f} className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${filter === f ? "border-white bg-white text-black" : "border-line bg-surface text-white/80 hover:border-white/40"}`}>
            {f}
          </button>
        ))}
        <label htmlFor="singles-search" className="sr-only">Search cards</label>
        <input id="singles-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, number or element" className="ml-auto w-full rounded-full border border-line bg-surface px-4 py-2.5 text-base text-white placeholder:text-muted focus:border-fire focus:outline-none sm:w-72" />
      </div>
      <p className="mt-3 text-sm text-muted">{cards.length} cards · tap a card&apos;s Add button to put it in your list (up to {MAX_IN_BASKET} cards per order).</p>

      <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => {
          const it = bySlug.get(c.slug)!;
          const inB = basket.includes(c.slug);
          return (
            <li key={c.slug} className={`flex flex-col rounded-2xl border bg-surface p-2.5 transition ${inB ? "border-fire" : "border-line"}`}>
              <Link href={`/cards/${c.slug}`} className="block" aria-label={`${c.name} card details`}>
                <CardFace card={c} compact />
              </Link>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${TIER_STYLE[it.tier]}`}>{it.tier}</span>
                <span className="font-display text-2xl whitespace-nowrap">₹{it.price}</span>
              </div>
              <button type="button" onClick={() => toggle(c.slug)} aria-pressed={inB} disabled={!inB && basket.length >= MAX_IN_BASKET} className={`mt-2 min-h-10 rounded-full text-sm font-semibold transition disabled:opacity-40 ${inB ? "bg-fire text-black" : "border border-white/20 text-white hover:border-fire"}`}>
                {inB ? "✓ Added" : "Add"}
              </button>
            </li>
          );
        })}
      </ul>

      <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0d0d10]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform ${chosen.length ? "translate-y-0" : "translate-y-full"}`} aria-hidden={!chosen.length}>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 pr-24 sm:pr-60">
          <div className="min-w-0 flex-1">
            <p className="font-display text-3xl leading-none whitespace-nowrap" aria-live="polite">₹{total.toLocaleString("en-IN")}</p>
            <p className="truncate text-xs text-muted">
              {chosen.length} card{chosen.length === 1 ? "" : "s"}: {chosen.map((c) => c.card.name).join(", ")}
            </p>
          </div>
          <button type="button" onClick={() => setBasket([])} className="text-sm text-white/70 underline-offset-4 hover:underline" tabIndex={chosen.length ? 0 : -1}>
            Clear
          </button>
          {href ? (
            <OrderButton href={href} label="Buy on WhatsApp" />
          ) : (
            <p className="text-sm text-gold">WhatsApp ordering opens once the order number is published.</p>
          )}
        </div>
      </div>
    </>
  );
}

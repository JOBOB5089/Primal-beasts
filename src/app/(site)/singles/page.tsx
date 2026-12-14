import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/repo";
import { POWER_FLOOR, SINGLES_MARKUP, TIERS, runRevenue, singlePrices } from "@/lib/singles";
import { PACKS_IN_RUN } from "@/data/print-run";
import { SinglesShop } from "./singles-shop";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Buy single cards",
  description: "Buy the exact Primal Beasts card you want. Prices by rarity, ordered on WhatsApp and confirmed by the founder.",
  alternates: { canonical: "/singles" },
};

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default async function SinglesPage() {
  const settings = await getSettings();
  const packPrice = settings.official_price;
  const prices = singlePrices(packPrice);
  const items = prices.map((p) => ({ slug: p.card.slug, tier: p.tier, price: p.price }));
  const range = TIERS.map((t) => {
    const ps = prices.filter((p) => p.tier === t).map((p) => p.price);
    return { tier: t, min: Math.min(...ps), max: Math.max(...ps), count: ps.length };
  });
  const ex = prices.find((p) => p.card.slug === "pyrorex") ?? prices[0];
  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-10 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div>
          <h1 className="font-display text-6xl sm:text-7xl">Single cards</h1>
          <p className="mt-3 max-w-2xl text-lg text-white/75">
            Want one exact beast instead of a surprise? Pick the cards you want, tap Buy, and WhatsApp opens with your list written out. The founder confirms each order
            personally.
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-3">
          {range.map((r) => (
            <li key={r.tier} className="rounded-xl border border-line bg-surface px-3 py-2">
              <span className="block text-xs text-muted">{r.tier}</span>
              <span className="font-display text-2xl whitespace-nowrap">
                {r.min === r.max ? rupees(r.min) : `${rupees(r.min)}–${r.max}`}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <SinglesShop items={items} number={settings.whatsapp_number} />

      <section className="mt-16 grid gap-6 lg:grid-cols-2" aria-labelledby="how-priced">
        <div className="rounded-3xl border border-line bg-surface p-6">
          <h2 id="how-priced" className="font-display text-4xl">How prices are worked out</h2>
          <ol className="mt-4 space-y-3 text-white/80">
            <li>
              <b className="text-white">1. A full print run</b> is {PACKS_IN_RUN} packs at {rupees(packPrice)}, so it is worth {rupees(runRevenue(packPrice))} when every pack sells.
            </li>
            <li>
              <b className="text-white">2. That amount is shared out across every card printed.</b> A card&apos;s share grows with its power and with how rare it is: cards
              printed in fewer copies get a bigger share. (Share = power + {POWER_FLOOR}, divided by the copies printed.)
            </li>
            <li>
              <b className="text-white">3. That share is the card&apos;s estimated value</b> inside a pack. All the shares add up to exactly {rupees(runRevenue(packPrice))}.
            </li>
            <li>
              <b className="text-white">4. A single costs {SINGLES_MARKUP}× its estimated value</b>, rounded up to the next ₹10, because you choose exactly what you get.
            </li>
          </ol>
          <p className="mt-4 rounded-xl border border-line bg-black/30 p-3 text-sm text-white/75">
            Example: {ex.card.name} is a {ex.tier} card worth about {rupees(Math.round(ex.value))} inside a pack, so on its own it costs {rupees(ex.price)}.
          </p>
        </div>
        <div className="rounded-3xl border border-line bg-surface p-6">
          <h2 className="font-display text-4xl">Good to know</h2>
          <ul className="mt-4 space-y-3 text-white/80">
            <li>• Every card is printed in limited numbers, so the founder will confirm on WhatsApp which of your cards are available.</li>
            <li>• There&apos;s no online payment or checkout here. Payment and delivery are agreed with the founder on WhatsApp.</li>
            <li>• Single-card prices are fixed. Prefer a surprise? A pack is {rupees(packPrice)} for 8–10 cards.</li>
            <li>• Under 18? Please ask a parent or guardian before ordering.</li>
          </ul>
          <Link href="/order" className="mt-5 inline-block rounded-full border border-white/20 px-5 py-2.5 font-semibold hover:border-fire">
            Order packs instead
          </Link>
        </div>
      </section>
    </div>
  );
}

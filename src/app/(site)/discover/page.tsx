import type { Metadata } from "next";
import Link from "next/link";
import { CARDS, ELEMENT_FAMILIES, familyOf } from "@/data/catalog";
import { CardFace } from "@/components/card-face";
import { Reveal } from "@/components/ui";

export const metadata: Metadata = {
  title: "Discover the creatures — classes & elements",
  description: "Meet the Dragons, Dinosaurs and Gods of Primal Beasts and explore the element families: Fire, Ice, Nature, Water, Dark, Cosmic, Metal, Earth, Wind/Lightning, Fighting and the God elements.",
  alternates: { canonical: "/discover" },
};

export default function DiscoverPage() {
  const byClass = (k: string) => CARDS.filter((c) => c.cardClass === k);
  const top = (k: string) => [...byClass(k)].sort((a, b) => b.power - a.power).slice(0, 4);
  return (
    <div className="pb-24">
      <section className="stone border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h1 className="font-display text-6xl sm:text-7xl">Discover the creatures</h1>
          <p className="mt-3 max-w-2xl text-lg text-white/75">80 numbered beasts across three classes and more than forty elements. Find your fighters.</p>
        </div>
      </section>

      {[
        { k: "Dragon", t: "Dragons", accent: "text-fire-2", d: "37 Dragons, from the 100-power Pebble Scout to Voidrake at 1320. Most Dragon attacks cost dragon energy." },
        { k: "Dinosaur", t: "Dinosaurs", accent: "text-primal-2", d: "37 Dinosaurs. Many name the real species they're based on — Tyrannosaurus Rex, Spinosaurus, Therizinosaurus and more. Most Dinosaur attacks cost dino energy." },
        { k: "God", t: "Gods", accent: "text-gold", d: "6 Gods with 1200–2000 power. Rule 8 caps the total power of your active players below 2001 — so a God changes how you build your field." },
      ].map((s) => (
        <section key={s.k} className="mx-auto max-w-7xl px-4 py-14 sm:px-6" aria-labelledby={`c-${s.k}`}>
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id={`c-${s.k}`} className={`font-display text-5xl ${s.accent}`}>
                {s.t}
              </h2>
              <p className="mt-2 max-w-2xl text-white/70">{s.d}</p>
            </div>
            <Link href={`/cards?class=${s.k}`} className="rounded-full border border-white/20 px-5 py-2.5 font-semibold hover:border-fire">
              All {byClass(s.k).length} {s.t.toLowerCase()} →
            </Link>
          </Reveal>
          <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {top(s.k).map((c) => (
              <li key={c.slug}>
                <Link href={`/cards/${c.slug}`} aria-label={c.name}>
                  <CardFace card={c} compact />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="border-t border-line bg-surface/40" aria-labelledby="elements">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 id="elements" className="font-display text-5xl">Element families</h2>
          <p className="mt-2 max-w-2xl text-white/70">Elements are grouped into families from the official card list. Tap a family to see its cards.</p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ELEMENT_FAMILIES.map((f) => {
              const cards = CARDS.filter((c) => familyOf(c.element).name === f.name);
              const els = [...new Set(cards.map((c) => c.element))];
              return (
                <li key={f.name}>
                  <Link href={`/cards?family=${encodeURIComponent(f.name)}`} className="block h-full rounded-2xl border border-line bg-surface p-5 transition hover:border-white/30">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-3xl" style={{ color: f.color }}>
                        {f.name}
                      </h3>
                      <span className="text-sm text-muted">{cards.length} cards</span>
                    </div>
                    <p className="mt-2 text-sm text-white/70">{els.join(" · ")}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}

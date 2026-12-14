import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { QUICK_START, RULES, CLARIFICATIONS, WIN_CONDITION } from "@/data/rules";
import { Reveal } from "@/components/ui";

export const metadata: Metadata = {
  title: "How to play — quick start, board layout & all 15 rules",
  description: "Learn Primal Beasts in minutes: the 5-step quick start, how to lay out your deck, energies, active and benched players, and all 14 official rules.",
  alternates: { canonical: "/how-to-play" },
};

function Slot({ label, tone, note }: { label: string; tone: "fire" | "primal" | "muted" | "gold"; note?: string }) {
  const ring = { fire: "border-fire/70 bg-fire/10", primal: "border-primal/70 bg-primal/10", gold: "border-gold/70 bg-gold/10", muted: "border-white/25 bg-white/[0.03]" }[tone];
  return (
    <div className={`flex aspect-[63/88] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed p-1 text-center ${ring}`}>
      <span className="font-display text-base leading-tight text-white sm:text-xl">{label}</span>
      {note && <span className="mt-1 text-[10px] leading-tight text-white/60 sm:text-xs">{note}</span>}
    </div>
  );
}

/** Board diagram — same arrangement as the diagram printed on the back of the pack. */
function Board() {
  return (
    <figure className="rounded-3xl border border-line bg-[#0f1410] p-4 sm:p-8" aria-labelledby="board-cap">
      <div className="grid grid-cols-5 gap-2 sm:gap-4">
        <div />
        <Slot label="Active player" tone="fire" note="mandatory" />
        <Slot label="Active player" tone="fire" note="optional" />
        <Slot label="Active player" tone="fire" note="optional" />
        <div />
        <Slot label="Deck" tone="muted" note="60 cards incl. energies" />
        <Slot label="Energies" tone="primal" note="energy pile" />
        <Slot label="Benched player" tone="gold" note="can't attack or be attacked" />
        <div />
        <Slot label="Discard pile" tone="muted" note="KO'd cards go here" />
      </div>
      <figcaption id="board-cap" className="mt-5 text-sm text-white/70">
        Your side of the table. Up to 3 active players and 1 benched player — a maximum of 4 cards in play (rule 4). Only 1 active player is mandatory. The sum of your active players' power must be less than 2001 (rule 8).
      </figcaption>
    </figure>
  );
}

const GROUPS: { title: string; numbers: number[] }[] = [
  { title: "Starting & drawing", numbers: [1, 2, 3, 9] },
  { title: "Your field", numbers: [4, 8, 11] },
  { title: "Attacking", numbers: [6, 12, 13] },
  { title: "Energy & swapping", numbers: [5, 14, 15] },
  { title: "Items", numbers: [7, 10] },
];

export default function HowToPlay() {
  return (
    <div className="pb-24">
      <section className="stone border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h1 className="font-display text-6xl sm:text-7xl">How to play</h1>
          <p className="mt-3 max-w-2xl text-lg text-white/75">2 players · 30–45 minutes · {WIN_CONDITION}</p>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            {["Quick start", "Board layout", "Energy", "The 15 rules"].map((t) => (
              <a key={t} href={`#${t.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="rounded-full border border-line px-4 py-1.5 hover:border-fire">
                {t}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section id="quick-start" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-5xl">Quick start</h2>
        <ol className="mt-8 space-y-4">
          {QUICK_START.map((s, i) => (
            <Reveal key={s.step} delay={i * 0.04}>
              <li className="grid gap-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-[80px_1fr]">
                <span className="font-display text-6xl leading-none text-fire">{s.step}</span>
                <div>
                  <p className="text-lg text-white">{s.text}</p>
                  <details className="mt-2 text-sm text-muted">
                    <summary className="cursor-pointer hover:text-white">Show the wording printed on the pack</summary>
                    <p className="mt-1 italic">“{s.printed}”</p>
                  </details>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      <section id="board-layout" className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h2 className="font-display text-5xl">Board layout</h2>
        <p className="mt-2 text-white/70">Lay your cards out like this after picking your first 7 cards.</p>
        <div className="mt-6">
          <Board />
        </div>
      </section>

      <section id="energy" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-5xl">Energy</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="flex items-center gap-2 font-semibold">
              <span className="h-3.5 w-3.5 rounded-full bg-fire" /> Dragon energy
            </p>
            <p className="mt-2 text-sm text-white/70">Shown as orange pips on attacks. Example: “2 dragon” means two dragon energies attached.</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="flex items-center gap-2 font-semibold">
              <span className="h-3.5 w-3.5 rounded-full bg-primal" /> Dino energy
            </p>
            <p className="mt-2 text-sm text-white/70">Shown as green pips. Some cards mix both, like “2 dino, 3 dragon”.</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="font-semibold">Each turn</p>
            <p className="mt-2 text-sm text-white/70">Pick 1 energy per turn (rule 3) and attach energy to your players. When a player has enough energy for an attack, it may attack — one attack per turn (rule 6).</p>
          </div>
        </div>
      </section>

      <section id="the-15-rules" className="border-t border-line bg-surface/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="font-display text-5xl">The 15 rules</h2>
          <p className="mt-2 text-white/70">Rules 1–14 are printed on the back of every pack. Rule 15 is a new rule from the founder.</p>
          <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_340px]">
            <div className="grid gap-4 md:grid-cols-2">
              {GROUPS.map((g) => (
                <div key={g.title} className="rounded-2xl border border-line bg-surface p-5">
                  <h3 className="font-display text-2xl text-primal-2">{g.title}</h3>
                  <ul className="mt-3 space-y-3">
                    {g.numbers.map((n) => {
                      const r = RULES.find((x) => x.number === n)!;
                      return (
                        <li key={n} className="flex gap-3">
                          <span className="font-display w-7 shrink-0 text-2xl leading-none text-fire">{n}</span>
                          <span className="text-white/85">
                            {r.text}
                            {r.source === "founder" && (
                              <span className="ml-2 inline-block rounded-full border border-primal/50 bg-primal/10 px-2 py-0.5 align-middle text-[11px] font-semibold uppercase tracking-wide text-primal-2">
                                New · not on pack yet
                              </span>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              <div className="rounded-2xl border border-primal/40 bg-primal/10 p-5 md:col-span-2">
                <h3 className="font-display text-2xl text-white">Founder clarifications</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-white/85">
                  {CLARIFICATIONS.map((c) => (
                    <li key={c.id}>{c.text}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="pack-stage relative aspect-[2/3] overflow-hidden rounded-2xl">
              <Image src="/images/pack/pack-back.jpg" alt="Back of the pack showing the printed Quick Start and rules" fill sizes="340px" className="object-contain p-2" />
            </div>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/cards" className="rounded-full bg-fire px-5 py-3 font-semibold text-black hover:bg-fire-2">
              Explore the cards
            </Link>
            <Link href="/order" className="rounded-full border border-white/20 px-5 py-3 font-semibold hover:border-white/50">
              Get a pack
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

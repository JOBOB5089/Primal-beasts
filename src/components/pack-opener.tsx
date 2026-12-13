"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CARDS, type Card } from "@/data/catalog";
import { CardFace } from "@/components/card-face";
import { CardBack } from "@/components/card-back";

type Phase = "idle" | "shaking" | "out" | "revealed";

const SLOTS = [
  { left: "2%", rot: -10, z: 1 },
  { left: "30%", rot: 0, z: 3 },
  { left: "58%", rot: 10, z: 2 },
];

function pickThree(): Card[] {
  const pool = [...CARDS];
  const out: Card[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

/**
 * A just-for-fun pack opening: tap the pouch, it shakes, three random cards from the 80-card set fly out face down
 * and flip over one by one. It is a demo of the cards, not a simulation of what a real pack contains.
 */
export function PackOpener() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [cards, setCards] = useState<Card[]>([]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const open = () => {
    if (phase === "shaking" || phase === "out") return;
    timers.current.forEach(clearTimeout);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCards(pickThree());
    if (reduce) return setPhase("revealed");
    setPhase("shaking");
    timers.current = [window.setTimeout(() => setPhase("out"), 600), window.setTimeout(() => setPhase("revealed"), 1500)];
  };

  const opened = phase === "out" || phase === "revealed";
  return (
    <div className="mx-auto w-full max-w-[340px]">
      <div className="relative aspect-[4/5] w-full [perspective:1100px]">
        {/* pouch */}
        <button
          type="button"
          onClick={open}
          aria-label={opened ? "Open another pack" : "Open a pack"}
          className={`pack-stage absolute inset-0 overflow-hidden rounded-2xl transition-all duration-500 ${phase === "shaking" ? "pb-shake" : ""} ${opened ? "origin-bottom scale-[0.82] opacity-35" : "hover:scale-[1.02]"}`}
        >
          <Image src="/images/pack/pack-front.jpg" alt="" fill sizes="340px" className="object-contain p-3" />
          {!opened && (
            <span className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/80 px-4 py-2 text-sm font-semibold text-white shadow-lg">
              Tap to open ✦
            </span>
          )}
        </button>
        {phase === "out" && <div className="pb-burst pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,220,120,0.9),rgba(255,90,31,0.4)_45%,transparent_70%)]" aria-hidden />}

        {/* cards */}
        {cards.map((c, i) => {
          const s = SLOTS[i];
          const flipped = phase === "revealed";
          return (
            <div
              key={`${c.slug}-${i}`}
              className="absolute top-[6%] w-[40%] [transform-style:preserve-3d]"
              style={{
                left: s.left,
                zIndex: s.z + 5,
                transform: opened ? `translateY(0) rotate(${s.rot}deg)` : "translateY(45%) scale(0.5)",
                opacity: opened ? 1 : 0,
                transition: `transform .7s cubic-bezier(.2,.9,.25,1.2) ${i * 0.08}s, opacity .3s ease ${i * 0.08}s`,
                pointerEvents: opened ? "auto" : "none",
              }}
            >
              <div
                className="relative aspect-[63/88] w-full [transform-style:preserve-3d]"
                style={{ transform: flipped ? "rotateY(0deg)" : "rotateY(180deg)", transition: `transform .8s cubic-bezier(.3,.8,.3,1) ${i * 0.25}s` }}
              >
                <Link href={`/cards/${c.slug}`} className="absolute inset-0 [backface-visibility:hidden]" tabIndex={flipped ? 0 : -1} aria-label={`${c.name}, ${c.cardClass}, power ${c.power}`}>
                  <div className="pb-show-foil h-full">
                    <CardFace card={c} compact uid={`pack-${i}-${c.slug}`} />
                  </div>
                </Link>
                <div className="absolute inset-0 [backface-visibility:hidden]" style={{ transform: "rotateY(180deg)" }}>
                  <CardBack />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex min-h-10 flex-wrap items-center justify-center gap-2 text-center" aria-live="polite">
        {phase === "revealed" ? (
          <>
            <p className="w-full text-sm text-white/80">
              You opened <span className="font-semibold text-white">{cards.map((c) => c.name).join(", ")}</span>.
            </p>
            <button type="button" onClick={open} className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:border-primal">
              Open another
            </button>
          </>
        ) : (
          <p className="text-xs text-muted">Just for fun: shows 3 random cards from the 80-card set.</p>
        )}
      </div>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { CARDS, getCard } from "@/data/catalog";
import { QUICK_START, WIN_CONDITION } from "@/data/rules";
import { getFacts, getSettings } from "@/lib/repo";
import { whatsappOrderLink } from "@/lib/whatsapp";
import { CardFace } from "@/components/card-face";
import { OrderButton } from "@/components/order-button";
import { Reveal, Tilt } from "@/components/ui";

export const revalidate = 60;

const HERO_CARDS = ["infernyx", "dimensional-king", "pyrorex"];
const FEATURED = ["nebulisk", "voidrake", "chronorex", "nocturnis", "obsidigon", "tempestalon"];

export default async function Home() {
  const [settings, facts] = await Promise.all([getSettings(), getFacts()]);
  const wa = whatsappOrderLink(settings.whatsapp_number, { price: settings.official_price });
  const gods = CARDS.filter((c) => c.cardClass === "God").sort((a, b) => b.power - a.power);
  const faqs = facts.filter((f) => f.status === "verified" && f.isPublic && f.question && f.value);
  const heroCards = HERO_CARDS.map(getCard).filter(Boolean) as NonNullable<ReturnType<typeof getCard>>[];
  const featured = FEATURED.map(getCard).filter(Boolean) as NonNullable<ReturnType<typeof getCard>>[];
  const counts = { Dragon: 0, Dinosaur: 0, God: 0 } as Record<string, number>;
  for (const c of CARDS) counts[c.cardClass]++;

  return (
    <>
      {/* HERO */}
      <section className="stone relative -mt-16 overflow-hidden pt-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-16">
          <div>
            <h1 className="sr-only">Primal Beasts</h1>
            <div className="relative aspect-[719/332] w-full max-w-[520px]">
              <Image src="/images/brand/logo.png" alt="Primal Beasts logo" fill priority sizes="(max-width: 768px) 90vw, 520px" className="object-contain" />
            </div>
            <p className="font-display mt-4 text-5xl text-white sm:text-6xl">Unleash your beast.</p>
            <p className="mt-4 max-w-xl text-lg text-white/75">A physical trading card game where strategy, powerful creatures and competition come together. 80 Dragons, Dinosaurs and Gods. 2 players. 30–45 minutes of battle.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/cards" className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-5 py-3 font-semibold text-white transition hover:border-primal hover:bg-primal/10">
                Explore the cards
              </Link>
              <Link href="/how-to-play" className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-5 py-3 font-semibold text-white transition hover:border-white/50">
                How to play
              </Link>
              <OrderButton href={wa} label={`Order your pack · ₹${settings.official_price}`} />
            </div>
          </div>
          <div className="relative mx-auto h-[440px] w-full max-w-[520px] sm:h-[520px]">
            <div className="absolute left-0 top-10 w-[42%] -rotate-12 sm:left-2">{heroCards[0] && <CardFace card={heroCards[0]} compact />}</div>
            <div className="absolute right-0 top-10 w-[42%] rotate-12 sm:right-2">{heroCards[2] && <CardFace card={heroCards[2]} compact />}</div>
            <div className="pack-stage absolute left-1/2 top-1/2 h-[92%] w-[62%] -translate-x-1/2 -translate-y-1/2 rounded-[28px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
              <div className="animate-float relative h-full w-full">
                <Image src="/images/pack/pack-front.jpg" alt="The Primal Beasts pack: a white resealable pouch with the logo on the front" fill priority sizes="(max-width: 768px) 60vw, 330px" className="object-contain p-3 mix-blend-multiply" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. WHAT IS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6" aria-labelledby="what">
        <Reveal>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primal-2">What is Primal Beasts?</p>
          <h2 id="what" className="font-display mt-2 max-w-3xl text-5xl leading-none sm:text-6xl">
            A real card game for <span className="split-text">friends and family</span> — built to be competitive.
          </h2>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["2", "players, head to head"],
            ["30–45", "minutes per game"],
            ["10–18", "years — designed for"],
            ["80", "numbered creatures"],
          ].map(([n, l], i) => (
            <Reveal key={l} delay={i * 0.06} className="rounded-2xl border border-line bg-surface p-5">
              <p className="font-display text-5xl text-white">{n}</p>
              <p className="mt-1 text-sm text-muted">{l}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 2. DISCOVER */}
      <section className="border-y border-line bg-surface/40" aria-labelledby="discover">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <Reveal>
            <h2 id="discover" className="font-display text-5xl sm:text-6xl">Discover the creatures</h2>
            <p className="mt-3 max-w-2xl text-white/70">Three classes. Dozens of elements, from Plasma and Blizzard to Void and Time.</p>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { k: "Dragon", t: "Dragons", c: "from-fire/25", d: "Most Dragon attacks run on dragon energy. Fire, storms, shadows and the cosmos." },
              { k: "Dinosaur", t: "Dinosaurs", c: "from-primal/25", d: "Many are based on real species — from Tyrannosaurus Rex to Therizinosaurus." },
              { k: "God", t: "Gods", c: "from-gold/25", d: "The six most powerful cards in the game, with 1200–2000 power." },
            ].map((x, i) => (
              <Reveal key={x.k} delay={i * 0.08}>
                <Link href={`/cards?class=${x.k}`} className={`group block h-full rounded-2xl border border-line bg-gradient-to-br ${x.c} to-transparent p-6 transition hover:border-white/30`}>
                  <p className="font-display text-6xl text-white">{counts[x.k]}</p>
                  <h3 className="font-display text-3xl text-white">{x.t}</h3>
                  <p className="mt-2 text-sm text-white/70">{x.d}</p>
                  <span className="mt-4 inline-block text-sm font-semibold text-fire-2 group-hover:underline">See all {x.t.toLowerCase()} →</span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6" aria-labelledby="how">
        <Reveal>
          <h2 id="how" className="font-display text-5xl sm:text-6xl">How the game works</h2>
          <p className="mt-3 max-w-2xl text-white/70">{WIN_CONDITION}</p>
        </Reveal>
        <ol className="mt-10 grid gap-3 md:grid-cols-5">
          {QUICK_START.map((s, i) => (
            <Reveal key={s.step} delay={i * 0.05} className="rounded-2xl border border-line bg-surface p-5">
              <li className="list-none">
                <span className="font-display text-4xl text-fire">0{s.step}</span>
                <p className="mt-2 text-sm text-white/80">{s.text}</p>
              </li>
            </Reveal>
          ))}
        </ol>
        <Link href="/how-to-play" className="mt-8 inline-block font-semibold text-primal-2 hover:underline">
          Full rules & board layout →
        </Link>
      </section>

      {/* 4. EXPLORE THE CARDS */}
      <section className="border-y border-line bg-surface/40" aria-labelledby="explore">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Reveal>
              <h2 id="explore" className="font-display text-5xl sm:text-6xl">Explore the cards</h2>
              <p className="mt-3 text-white/70">Every card's power, HP, attacks and energy costs.</p>
            </Reveal>
            <Link href="/cards" className="rounded-full border border-white/20 px-5 py-2.5 font-semibold text-white hover:border-fire">
              Open the catalog
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {featured.map((c, i) => (
              <Reveal key={c.slug} delay={i * 0.04}>
                <Link href={`/cards/${c.slug}`} aria-label={`${c.name}, ${c.cardClass}, power ${c.power}`}>
                  <Tilt>
                    <CardFace card={c} compact />
                  </Tilt>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. GODS */}
      <section className="relative overflow-hidden" aria-labelledby="gods">
        <div className="absolute inset-0 bg-[radial-gradient(800px_400px_at_50%_0%,rgba(245,197,66,0.12),transparent)]" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">The most powerful cards</p>
            <h2 id="gods" className="font-display mt-2 text-5xl sm:text-6xl">Meet the Gods</h2>
            <p className="mt-3 max-w-2xl text-white/70">Six Gods sit at the top of the game. Most have a signature attack you can only use once per game — choose the moment well.</p>
          </Reveal>
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {gods.map((c, i) => (
              <Reveal key={c.slug} delay={i * 0.05}>
                <Link href={`/cards/${c.slug}`} aria-label={`${c.name}, God, power ${c.power}`}>
                  <Tilt>
                    <CardFace card={c} compact />
                  </Tilt>
                  <p className="mt-2 text-center text-xs text-muted">{c.signatureAttack?.name}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. THE PACK */}
      <section className="border-y border-line bg-surface/40" aria-labelledby="pack">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div className="grid grid-cols-2 gap-4">
            {[
              ["/images/pack/pack-front.jpg", "Front of the Primal Beasts pack"],
              ["/images/pack/pack-back.jpg", "Back of the pack with the Quick Start guide and 14 printed rules"],
            ].map(([src, alt]) => (
              <div key={src} className="pack-stage relative aspect-[2/3] overflow-hidden rounded-2xl">
                <Image src={src} alt={alt} fill sizes="(max-width: 1024px) 45vw, 300px" className="object-contain p-2" />
              </div>
            ))}
          </div>
          <Reveal>
            <h2 id="pack" className="font-display text-5xl sm:text-6xl">The physical pack</h2>
            <ul className="mt-6 space-y-3 text-white/80">
              <li>• 8–10 physical cards in every pack</li>
              <li>• A chance of pulling a high-value, powerful card</li>
              <li>• White resealable pouch — Quick Start guide and all 14 rules printed on the back</li>
              <li>
                • <span className="font-semibold text-white">₹{settings.official_price}</span> per pack
              </li>
            </ul>
            <div className="mt-8">
              <OrderButton href={wa} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7. HOW TO ORDER */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6" aria-labelledby="order">
        <Reveal>
          <h2 id="order" className="font-display text-5xl sm:text-6xl">How to order</h2>
        </Reveal>
        <ol className="mt-10 grid gap-3 md:grid-cols-3">
          {[
            ["Tap Order", "WhatsApp opens with your order message already written."],
            ["Send the message", "Add your name and area, and how many packs you want."],
            ["Founder confirms", "The founder replies personally to confirm the order, payment and how you'll get your pack."],
          ].map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.06} className="rounded-2xl border border-line bg-surface p-6">
              <li className="list-none">
                <span className="font-display text-4xl text-primal-2">0{i + 1}</span>
                <h3 className="font-display mt-1 text-3xl">{t}</h3>
                <p className="mt-1 text-sm text-white/70">{d}</p>
              </li>
            </Reveal>
          ))}
        </ol>
        <p className="mt-6 text-sm text-muted">Under 18? Please ask a parent or guardian before ordering.</p>
      </section>

      {/* 8. FAQ */}
      <section id="faq" className="border-t border-line bg-surface/40" aria-labelledby="faq-h">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <h2 id="faq-h" className="font-display text-5xl sm:text-6xl">Frequently asked questions</h2>
          <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-surface">
            {faqs.map((f) => (
              <details key={f.key} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white">
                  {f.question}
                  <span className="text-fire transition group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="mt-3 text-white/75">{f.value}</p>
              </details>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">Can't find your answer? Tap “Ask the Beast Guide” or message us on WhatsApp.</p>
        </div>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.value } })),
          }).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}

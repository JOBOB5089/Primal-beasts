import Image from "next/image";
import Link from "next/link";
import { CARDS, getCard } from "@/data/catalog";
import { WIN_CONDITION } from "@/data/rules";
import { getFacts, getSettings } from "@/lib/repo";
import { whatsappOrderLink } from "@/lib/whatsapp";
import { CardFace } from "@/components/card-face";
import { OrderButton } from "@/components/order-button";
import { RandomCardButton } from "@/components/card-tools";
import { Reveal, Tilt } from "@/components/ui";

export const revalidate = 60;

const HERO_CARDS = ["infernyx", "a-raptor"];
const CLASS_PREVIEW: Record<string, string> = { Dragon: "stormhydra", Dinosaur: "sorlosaur", God: "nebula-weaver" };
const FEATURED = ["nebulisk", "blizaratop", "frost-fang", "speraptor", "tempestalon", "steagearadon", "lunaclaw", "zigongasaurus"];
/** FAQs already answered by the hero chips are left out on the home page to keep it light. */
const FAQ_SKIP = new Set(["audience", "players", "duration", "price"]);

type IconName = "cards" | "players" | "clock" | "age" | "pack" | "spark";
function Icon({ name }: { name: IconName }) {
  const d = {
    cards: "M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3-2h9a2 2 0 0 1 2 2v13",
    players: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a5 5 0 0 0-4-5",
    clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-15v5l3 2",
    age: "M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9L12 3Z",
    pack: "M6 3h12l1 18H5L6 3Zm3 4h6",
    spark: "M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3 2-7Z",
  }[name];
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

const SELLING_POINTS: { icon: IconName; big: string; small: string }[] = [
  { icon: "cards", big: "80", small: "unique cards" },
  { icon: "players", big: "2", small: "players" },
  { icon: "clock", big: "30–45", small: "min games" },
  { icon: "age", big: "10–18", small: "years" },
];

export default async function Home() {
  const [settings, facts] = await Promise.all([getSettings(), getFacts()]);
  const price = settings.official_price;
  const wa = whatsappOrderLink(settings.whatsapp_number, { price });
  const gods = CARDS.filter((c) => c.cardClass === "God").sort((a, b) => b.power - a.power);
  const faqs = facts.filter((f) => f.status === "verified" && f.isPublic && f.question && f.value && !FAQ_SKIP.has(f.key));
  const pick = (slugs: string[]) => slugs.map(getCard).filter(Boolean) as NonNullable<ReturnType<typeof getCard>>[];
  const heroCards = pick(HERO_CARDS);
  const featured = pick(FEATURED);
  const counts = { Dragon: 0, Dinosaur: 0, God: 0 } as Record<string, number>;
  for (const c of CARDS) counts[c.cardClass]++;

  return (
    <>
      {/* HERO */}
      <section className="stone relative -mt-16 overflow-hidden pt-16">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pb-14 pt-8 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-20 lg:pt-14">
          <div>
            <h1 className="sr-only">Primal Beasts — the trading card game of Dragons, Dinosaurs and Gods</h1>
            <div className="relative aspect-[719/332] w-full max-w-[480px]">
              <Image src="/images/brand/logo.png" alt="Primal Beasts logo" fill priority sizes="(max-width: 768px) 90vw, 480px" className="object-contain" />
            </div>
            <p className="font-display mt-3 text-5xl leading-none text-white sm:text-6xl">Unleash your beast.</p>
            <p className="mt-3 text-lg text-white/75">The physical card game of Dragons, Dinosaurs &amp; Gods.</p>

            {/* Price badge */}
            <div className="mt-6 inline-flex items-stretch overflow-hidden rounded-2xl border border-fire/60 bg-fire/10 shadow-[0_0_40px_-12px_rgba(255,90,31,0.7)]">
              <div className="px-5 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-fire-2">Per pack</p>
                <p className="font-display text-6xl leading-none text-white">₹{price}</p>
              </div>
              <div className="flex flex-col justify-center gap-1 border-l border-fire/40 bg-black/20 px-4 py-3 text-sm">
                <span className="flex items-center gap-2 text-white">
                  <Icon name="pack" /> 8–10 cards
                </span>
                <span className="flex items-center gap-2 text-gold">
                  <Icon name="spark" /> Chance of a powerful card
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <OrderButton href={wa} label="Order your pack" size="lg" />
              <Link href="/cards" className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-6 py-4 text-lg font-semibold text-white transition hover:border-primal hover:bg-primal/10">
                See the cards
              </Link>
            </div>

            <ul className="mt-8 grid max-w-lg grid-cols-4 gap-2" aria-label="Key facts">
              {SELLING_POINTS.map((s) => (
                <li key={s.small} className="rounded-xl border border-line bg-surface/70 px-2 py-2.5 text-center">
                  <span className="mx-auto flex w-fit text-primal-2">
                    <Icon name={s.icon} />
                  </span>
                  <p className="font-display mt-1 text-2xl leading-none text-white">{s.big}</p>
                  <p className="text-[11px] text-muted">{s.small}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto h-[420px] w-full max-w-[520px] sm:h-[520px]">
            <div className="pack-stage absolute left-1/2 top-1/2 h-[90%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-[28px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
              <div className="animate-float relative h-full w-full">
                <Image src="/images/pack/pack-front.jpg" alt="The Primal Beasts pack: a white resealable pouch with the logo on the front" fill priority sizes="(max-width: 768px) 60vw, 330px" className="object-contain p-3 mix-blend-multiply" />
              </div>
            </div>
            <div className="absolute left-0 top-12 w-[40%] -rotate-12 sm:left-2">
              <Tilt idle>{heroCards[0] && <CardFace card={heroCards[0]} compact uid="hero-l" />}</Tilt>
            </div>
            <div className="absolute right-0 top-12 w-[40%] rotate-12 sm:right-2">
              <Tilt idle idleDelay={3.5}>{heroCards[1] && <CardFace card={heroCards[1]} compact uid="hero-r" />}</Tilt>
            </div>
            <span className="font-display absolute bottom-6 right-0 rotate-6 rounded-xl bg-fire px-3 py-1.5 text-2xl text-black shadow-xl sm:right-4">₹{price}</span>
          </div>
        </div>
      </section>

      {/* CLASSES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="discover">
        <Reveal>
          <h2 id="discover" className="font-display text-5xl sm:text-6xl">
            Three classes. <span className="split-text">One winner.</span>
          </h2>
        </Reveal>
        <div className="mt-8 grid max-w-4xl grid-cols-3 gap-3 sm:gap-5">
          {(["Dragon", "Dinosaur", "God"] as const).map((k, i) => {
            const preview = getCard(CLASS_PREVIEW[k]);
            const label = k === "Dinosaur" ? "Dinosaurs" : `${k}s`;
            const tone = k === "Dragon" ? "text-fire-2" : k === "Dinosaur" ? "text-primal-2" : "text-gold";
            return (
              <Reveal key={k} delay={i * 0.08}>
                <Link href={`/cards?class=${k}`} className="group block rounded-2xl border border-line bg-surface p-2.5 transition hover:border-white/30 sm:p-4">
                  {preview && (
                    <Tilt idle idleDelay={i * 2.3}>
                      <CardFace card={preview} compact uid={`class-${k}`} />
                    </Tilt>
                  )}
                  <p className={`font-display mt-3 text-4xl leading-none sm:text-5xl ${tone}`}>{counts[k]}</p>
                  <p className="font-display text-xl text-white sm:text-2xl">{label} →</p>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* GOAL */}
      <section className="border-y border-line bg-surface/40" aria-labelledby="goal">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-5 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primal-2">How you win</p>
            <h2 id="goal" className="font-display mt-1 text-4xl leading-tight sm:text-5xl">
              {WIN_CONDITION}
            </h2>
          </div>
          <Link href="/how-to-play" className="shrink-0 rounded-full border border-white/20 px-5 py-3 font-semibold text-white hover:border-primal">
            Learn in 5 steps →
          </Link>
        </div>
      </section>

      {/* FEATURED — horizontal swipe on phones */}
      <section className="mx-auto max-w-7xl py-16" aria-labelledby="explore">
        <div className="flex flex-wrap items-end justify-between gap-3 px-4 sm:px-6">
          <Reveal>
            <h2 id="explore" className="font-display text-5xl sm:text-6xl">Every card, unique.</h2>
            <p className="mt-1 text-sm text-muted">Hover or press a card to tilt it.</p>
          </Reveal>
          <div className="flex gap-2">
            <RandomCardButton slugs={CARDS.map((c) => c.slug)} label="Random card" />
            <Link href="/cards" className="inline-flex items-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-white/90">
              All 80 cards
            </Link>
          </div>
        </div>
        <ul className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:px-6 lg:grid lg:grid-cols-8 lg:overflow-visible">
          {featured.map((c) => (
            <li key={c.slug} className="w-[42%] shrink-0 snap-start sm:w-[28%] lg:w-auto">
              <Link href={`/cards/${c.slug}`} aria-label={`${c.name}, ${c.cardClass}, power ${c.power}`}>
                <Tilt>
                  <CardFace card={c} compact uid={`feat-${c.slug}`} />
                </Tilt>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* GODS */}
      <section className="relative overflow-hidden border-y border-line" aria-labelledby="gods">
        <div className="absolute inset-0 bg-[radial-gradient(800px_400px_at_50%_0%,rgba(245,197,66,0.14),transparent)]" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">1200–2000 power</p>
            <h2 id="gods" className="font-display mt-1 text-5xl sm:text-6xl">The six Gods</h2>
          </Reveal>
          <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-6">
            {gods.map((c, i) => (
              <Reveal key={c.slug} delay={i * 0.05}>
                <Link href={`/cards/${c.slug}`} aria-label={`${c.name}, God, power ${c.power}`}>
                  <Tilt idle idleDelay={i * 1.1}>
                    <CardFace card={c} compact uid={`god-${c.slug}`} />
                  </Tilt>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PRICE + ORDER */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" aria-labelledby="order">
        <div className="grid items-center gap-8 overflow-hidden rounded-3xl border border-fire/40 bg-gradient-to-br from-fire/15 via-surface to-primal/10 p-6 sm:p-10 lg:grid-cols-[1fr_1.1fr]">
          <div className="pack-stage relative mx-auto aspect-[4/5] w-full max-w-[320px] overflow-hidden rounded-2xl">
            <Image src="/images/pack/pack-front.jpg" alt="Front of the Primal Beasts pack" fill sizes="320px" className="object-contain p-3" />
          </div>
          <div>
            <h2 id="order" className="font-display text-5xl sm:text-6xl">Get your pack</h2>
            <p className="font-display mt-2 text-8xl leading-none text-white">
              ₹{price}
              <span className="ml-2 text-2xl text-white/60">/ pack</span>
            </p>
            <ul className="mt-5 flex flex-wrap gap-2 text-sm">
              {["8–10 physical cards", "Chance of a powerful card", "Rules printed on the pouch"].map((t) => (
                <li key={t} className="rounded-full border border-white/15 bg-black/30 px-3 py-1.5 text-white/85">
                  ✓ {t}
                </li>
              ))}
            </ul>
            <ol className="mt-6 grid grid-cols-3 gap-2 text-center text-xs text-white/75 sm:text-sm">
              {["Tap Order", "Send on WhatsApp", "Founder confirms"].map((t, i) => (
                <li key={t} className="rounded-xl border border-line bg-surface/80 px-2 py-3">
                  <span className="font-display block text-2xl text-primal-2">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <OrderButton href={wa} label={`Order · ₹${price}`} size="lg" />
              <Link href="/order" className="text-sm font-semibold text-white/80 underline-offset-4 hover:underline">
                Order details
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted">Under 18? Ask a parent or guardian before ordering.</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      {faqs.length > 0 && (
        <section id="faq" className="border-t border-line bg-surface/40" aria-labelledby="faq-h">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
            <h2 id="faq-h" className="font-display text-5xl">Questions</h2>
            <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface">
              {faqs.map((f) => (
                <details key={f.key} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white">
                    {f.question}
                    <span className="text-xl text-fire transition group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-white/75">{f.value}</p>
                </details>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted">More questions? Tap “Ask” in the corner.</p>
          </div>
        </section>
      )}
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

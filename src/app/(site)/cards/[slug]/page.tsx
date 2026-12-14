import { singlePriceOf } from "@/lib/singles";
import { whatsappSinglesLink } from "@/lib/whatsapp";
import { OrderButton } from "@/components/order-button";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CARDS, cardArtwork, familyOf, getCard, movesOf } from "@/data/catalog";
import { CardFace, EnergyPips, classFrame } from "@/components/card-face";
import { Card3DViewer } from "@/components/card-3d-viewer";
import { CardKeyNav, RandomCardButton, ShareButton } from "@/components/card-tools";
import { Tilt } from "@/components/ui";
import { getSettings } from "@/lib/repo";
import { SITE_URL } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return CARDS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = getCard(slug);
  if (!c) return {};
  const desc = `${c.name}${c.subspecies ? ` (${c.subspecies})` : ""} — ${c.cardClass}, ${c.element} element, Power ${c.power}, HP ${c.hp}. Signature attack: ${c.signatureAttack?.name}. Card #${c.number} of 80 in Primal Beasts.`;
  return { title: `${c.name} — ${c.cardClass} card #${c.number}`, description: desc, alternates: { canonical: `/cards/${c.slug}` }, openGraph: { title: `${c.name} | Primal Beasts`, description: desc, type: "article" } };
}

export default async function CardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = getCard(slug);
  if (!card) notFound();
  const fam = familyOf(card.element);
  const idx = CARDS.findIndex((c) => c.slug === slug);
  const prev = CARDS[(idx - 1 + CARDS.length) % CARDS.length];
  const next = CARDS[(idx + 1) % CARDS.length];
  const related = CARDS.filter((c) => c.slug !== slug && familyOf(c.element).name === fam.name).slice(0, 6);
  const hasArt = Boolean(cardArtwork(card));
  const settings = await getSettings();
  const single = singlePriceOf(card.slug, settings.official_price);

  return (
    <article className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/cards" className="hover:text-white">
          Cards
        </Link>{" "}
        / <Link href={`/cards?class=${card.cardClass}`} className="hover:text-white">{card.cardClass === "Dinosaur" ? "Dinosaurs" : `${card.cardClass}s`}</Link> / <span className="text-white">{card.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 md:grid-cols-[minmax(0,360px)_1fr]">
        <div className="md:sticky md:top-24 md:self-start">
          <Card3DViewer frame={classFrame(card.cardClass)} name={card.name}>
            <CardFace card={card} priority uid={`${card.slug}-3d`} />
          </Card3DViewer>
          <p className="mt-3 text-center text-xs text-muted">{hasArt ? "Drag the card to turn it." : "Drag to turn it · concept art, official artwork coming soon"}</p>
        </div>

        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em]" style={{ color: fam.color }}>
            #{String(card.number).padStart(2, "0")} · {card.cardClass}
          </p>
          <h1 className="font-display mt-1 text-6xl leading-none sm:text-7xl">{card.name}</h1>
          {card.subspecies && <p className="mt-2 text-lg text-white/70">Subspecies: {card.subspecies}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <ShareButton title={`${card.name} — Primal Beasts`} path={`/cards/${card.slug}`} />
            <RandomCardButton slugs={CARDS.map((c) => c.slug)} current={card.slug} />
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Class", card.cardClass],
              ["Element", card.element],
              ["Power", String(card.power)],
              ["HP", String(card.hp)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-line bg-surface p-3">
                <dt className="text-xs uppercase tracking-wider text-muted">{k}</dt>
                <dd className="font-display mt-1 text-3xl text-white">{v}</dd>
              </div>
            ))}
          </dl>
          

          <h2 className="font-display mt-10 text-4xl">Attacks & abilities</h2>
          <ul className="mt-4 space-y-3">
            {movesOf(card).map(({ label, move }) => (
              <li key={label} className={`rounded-2xl border p-4 ${label === "Signature attack" ? "border-fire/50 bg-fire/[0.06]" : "border-line bg-surface"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
                    <h3 className="text-xl font-semibold text-white">{move.name}</h3>
                  </div>
                  {move.kind === "attack" ? (
                    <div className="text-right">
                      <EnergyPips cost={move.cost} size="md" />
                      <p className="mt-1 text-xs text-muted">{move.cost.map((c) => `${c.count} ${c.type}`).join(" + ")} energy</p>
                    </div>
                  ) : (
                    <span className="rounded-full bg-primal/15 px-3 py-1 text-xs font-semibold text-primal-2">Ability</span>
                  )}
                </div>
                {move.damage && (
                  <p className="font-display mt-2 text-3xl text-fire-2">
                    {move.damage.base}
                    {move.damage.modifier ?? ""} <span className="text-base text-muted">damage</span>
                  </p>
                )}
                {(() => {
                  const rest = move.damage ? move.effect.replace(/^\d+[+x]?\s*,?\s*/, "") : move.effect;
                  return rest ? <p className="mt-1 text-white/80">Effect: {rest}</p> : null;
                })()}
                <p className="mt-2 text-xs text-muted">Card text: “{move.raw}”</p>
              </li>
            ))}
          </ul>
          {card.clarification && (
            <p className="mt-4 rounded-xl border border-primal/40 bg-primal/10 p-4 text-sm text-white/85">
              <span className="font-semibold text-primal-2">Founder clarification: </span>
              {card.clarification.replace(/\s*\(founder clarification\)\.?$/i, ".")}
            </p>
          )}

          <div className="mt-10 flex items-center justify-between gap-3 text-sm">
            <Link href={`/cards/${prev.slug}`} className="rounded-full border border-line px-4 py-2 hover:border-white/40" rel="prev" aria-keyshortcuts="ArrowLeft">
              ← <span className="hidden sm:inline">#{prev.number} </span>{prev.name}
            </Link>
            <span className="hidden text-xs text-muted lg:inline">Tip: use ← → keys</span>
            <Link href={`/cards/${next.slug}`} className="rounded-full border border-line px-4 py-2 hover:border-white/40" rel="next" aria-keyshortcuts="ArrowRight">
              <span className="hidden sm:inline">#{next.number} </span>{next.name} →
            </Link>
          </div>
          <CardKeyNav prev={prev.slug} next={next.slug} />

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-fire/40 bg-gradient-to-r from-fire/15 to-primal/10 p-5">
            <div>
              <p className="font-display text-4xl leading-none text-white">
                ₹{settings.official_price} <span className="text-lg text-white/60">per pack</span>
              </p>
              <p className="mt-1 text-sm text-white/70">8–10 cards from the 80-card set in every pack</p>
            </div>
            <Link href="/order" className="rounded-full bg-fire px-5 py-3 font-semibold text-black hover:bg-fire-2">
              Order a pack
            </Link>
          </div>
          {single && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5">
              <div>
                <p className="font-display text-4xl leading-none text-white">
                  ₹{single.price} <span className="text-lg text-white/60">this card alone</span>
                </p>
                <p className="mt-1 text-sm text-white/70">
                  {single.tier} · <Link href="/singles" className="underline-offset-4 hover:underline">how single prices work</Link>
                </p>
              </div>
              <OrderButton href={whatsappSinglesLink(settings.whatsapp_number, [{ number: card.number, name: card.name, tier: single.tier, price: single.price }])} label="Buy this card" />
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20" aria-labelledby="related">
          <h2 id="related" className="font-display text-4xl">
            More from the {fam.name} family
          </h2>
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {related.map((c) => (
              <li key={c.slug}>
                <Link href={`/cards/${c.slug}`} aria-label={c.name}>
                  <Tilt>
                    <CardFace card={c} compact />
                  </Tilt>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Cards", item: `${SITE_URL}/cards` },
              { "@type": "ListItem", position: 2, name: card.name, item: `${SITE_URL}/cards/${card.slug}` },
            ],
          }).replace(/</g, "\\u003c"),
        }}
      />
    </article>
  );
}

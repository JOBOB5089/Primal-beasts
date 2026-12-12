import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CARDS } from "@/data/catalog";
import { CatalogBrowser } from "./catalog-browser";

export const metadata: Metadata = {
  title: "Card catalog — all 80 Dragons, Dinosaurs & Gods",
  description: "Browse all 80 Primal Beasts cards. Search by name, filter by class, element and power, and see every attack, ability and energy cost.",
  alternates: { canonical: "/cards" },
};

export default function CardsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6">
      <h1 className="font-display text-6xl sm:text-7xl">The card catalog</h1>
      <p className="mt-2 max-w-2xl text-white/70">All 80 numbered cards from the official card list. Tap any card for its full profile.</p>
      <Suspense fallback={<CatalogFallback />}>
        <CatalogBrowser />
      </Suspense>
      {/* Crawlable index for search engines and no-JS visitors */}
      <noscript>
        <ul className="mt-6 columns-2 text-sm">
          {CARDS.map((c) => (
            <li key={c.slug}>
              <Link href={`/cards/${c.slug}`}>
                #{c.number} {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </noscript>
    </div>
  );
}

function CatalogFallback() {
  return (
    <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" aria-label="Loading cards">
      {Array.from({ length: 10 }).map((_, i) => (
        <li key={i} className="aspect-[63/88] animate-pulse rounded-[14px] bg-surface-2" />
      ))}
    </ul>
  );
}

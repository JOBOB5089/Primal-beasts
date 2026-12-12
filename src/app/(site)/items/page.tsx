import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemsBrowser } from "./items-browser";

export const metadata: Metadata = {
  title: "Items — rarities from Common to Divine Artifact",
  description: "Every Primal Beasts item with its rarity and ability, from Common charms to the one-of-a-kind Divine Artifact.",
  alternates: { canonical: "/items" },
};

export default function ItemsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6">
      <h1 className="font-display text-6xl sm:text-7xl">Items</h1>
      <p className="mt-2 max-w-2xl text-white/70">Items are attached to your players. Remember the printed rules: items do not stack, and only one item can be attached per turn.</p>
      <Suspense fallback={null}>
        <ItemsBrowser />
      </Suspense>
    </div>
  );
}

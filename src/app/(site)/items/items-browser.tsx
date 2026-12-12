"use client";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ITEMS, RARITY_ORDER, itemArtwork, type Item } from "@/data/catalog";

const RARITY_COLOR: Record<string, string> = {
  Common: "#a8a29e",
  Uncommon: "#3fbf2f",
  Rare: "#2f8fff",
  Epic: "#9a6bff",
  Legendary: "#ff8a3d",
  Mythic: "#ff3b6b",
  Divine: "#f5c542",
  "Divine Artifact": "#fff1b8",
};

function ItemCard({ item }: { item: Item }) {
  const color = RARITY_COLOR[item.rarity] ?? "#a8a29e";
  const art = itemArtwork(item);
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border bg-surface" style={{ borderColor: `${color}55` }} id={item.slug}>
      <div className="relative aspect-[4/3]" style={{ background: `radial-gradient(circle at 50% 45%, ${color}44, #0b0b0e 70%)` }}>
        {art ? (
          <Image src={art} alt={`${item.name} artwork`} fill sizes="(max-width: 768px) 50vw, 280px" className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center" role="img" aria-label={`Artwork placeholder for ${item.name}`}>
            <svg viewBox="0 0 100 100" className="h-20 w-20" aria-hidden>
              <path d="M50 8 L86 30 L86 70 L50 92 L14 70 L14 30 Z" fill="none" stroke={color} strokeWidth="3" />
              <path d="M50 26 L68 38 L68 62 L50 74 L32 62 L32 38 Z" fill={color} opacity="0.5" />
            </svg>
            <span className="absolute bottom-2 rounded-sm bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/70">Artwork placeholder</span>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color }}>
          {item.rarity}
        </p>
        <h2 className="font-display mt-1 text-2xl leading-tight text-white">{item.name}</h2>
        <p className="mt-2 text-sm text-white/75">
          <span className="font-semibold text-white">Ability: </span>
          {item.ability}
        </p>
      </div>
    </article>
  );
}

export function ItemsBrowser() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [rarity, setRarity] = useState(sp.get("rarity") ?? "");
  useEffect(() => {
    router.replace(rarity ? `${pathname}?rarity=${encodeURIComponent(rarity)}` : pathname, { scroll: false });
  }, [rarity, pathname, router]);
  const rarities = RARITY_ORDER.filter((r) => ITEMS.some((i) => i.rarity === r));
  const list = useMemo(() => ITEMS.filter((i) => !rarity || i.rarity === rarity).sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity) || a.number - b.number), [rarity]);
  return (
    <>
      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter by rarity">
        {["", ...rarities].map((r) => (
          <button key={r || "all"} type="button" aria-pressed={rarity === r} onClick={() => setRarity(r)} className={`rounded-full border px-4 py-1.5 text-sm font-medium ${rarity === r ? "border-fire bg-fire text-black" : "border-line text-white hover:border-white/40"}`}>
            {r || "All rarities"} {r && <span className="opacity-60">({ITEMS.filter((i) => i.rarity === r).length})</span>}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted" aria-live="polite">
        {list.length} items
      </p>
      <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((i) => (
          <li key={i.slug}>
            <ItemCard item={i} />
          </li>
        ))}
      </ul>
    </>
  );
}

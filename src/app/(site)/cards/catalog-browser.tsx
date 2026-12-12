"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { CARDS, CLASSES, ELEMENT_FAMILIES, familyOf, type Card } from "@/data/catalog";
import { CardFace } from "@/components/card-face";
import { Tilt } from "@/components/ui";
import { RandomCardButton } from "@/components/card-tools";

type Sort = "number" | "power-desc" | "power-asc" | "hp-desc" | "name-asc" | "name-desc";
const SORTS: { v: Sort; l: string }[] = [
  { v: "number", l: "Card number" },
  { v: "power-desc", l: "Power: high → low" },
  { v: "power-asc", l: "Power: low → high" },
  { v: "hp-desc", l: "HP: high → low" },
  { v: "name-asc", l: "Name: A → Z" },
  { v: "name-desc", l: "Name: Z → A" },
];
const POWER_MAX = Math.max(...CARDS.map((c) => c.power));

function matches(c: Card, q: string) {
  if (!q) return true;
  const hay = [c.name, c.subspecies, c.element, c.cardClass, c.signatureAttack?.name, c.attack1?.name, c.attack2?.name, `#${c.number}`].filter(Boolean).join(" ").toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((t) => hay.includes(t));
}

export function CatalogBrowser() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [cls, setCls] = useState<string>(sp.get("class") ?? "");
  const [family, setFamily] = useState<string>(sp.get("family") ?? "");
  const [element, setElement] = useState<string>(sp.get("element") ?? "");
  const [minPower, setMinPower] = useState<number>(Number(sp.get("min") ?? 0) || 0);
  const [maxPower, setMaxPower] = useState<number>(Number(sp.get("max") ?? POWER_MAX) || POWER_MAX);
  const [sort, setSort] = useState<Sort>((sp.get("sort") as Sort) || "number");
  const dq = useDeferredValue(q);
  const [showFilters, setShowFilters] = useState(false);

  // keep URL shareable
  useEffect(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (cls) p.set("class", cls);
    if (family) p.set("family", family);
    if (element) p.set("element", element);
    if (minPower > 0) p.set("min", String(minPower));
    if (maxPower < POWER_MAX) p.set("max", String(maxPower));
    if (sort !== "number") p.set("sort", sort);
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [q, cls, family, element, minPower, maxPower, sort, pathname, router]);

  const elementsInFamily = useMemo(() => {
    const pool = family ? CARDS.filter((c) => familyOf(c.element).name === family) : CARDS;
    return [...new Set(pool.map((c) => c.element))].sort();
  }, [family]);

  const results = useMemo(() => {
    const r = CARDS.filter(
      (c) =>
        matches(c, dq) &&
        (!cls || c.cardClass === cls) &&
        (!family || familyOf(c.element).name === family) &&
        (!element || c.element === element) &&
        c.power >= minPower &&
        c.power <= maxPower,
    );
    const s = [...r];
    switch (sort) {
      case "power-desc":
        s.sort((a, b) => b.power - a.power || a.number - b.number);
        break;
      case "power-asc":
        s.sort((a, b) => a.power - b.power || a.number - b.number);
        break;
      case "hp-desc":
        s.sort((a, b) => b.hp - a.hp || a.number - b.number);
        break;
      case "name-asc":
        s.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "name-desc":
        s.sort((a, b) => b.name.localeCompare(a.name));
        break;
      default:
        s.sort((a, b) => a.number - b.number);
    }
    return s;
  }, [dq, cls, family, element, minPower, maxPower, sort]);

  const reset = () => {
    setQ("");
    setCls("");
    setFamily("");
    setElement("");
    setMinPower(0);
    setMaxPower(POWER_MAX);
    setSort("number");
  };
  const filtered = q || cls || family || element || minPower > 0 || maxPower < POWER_MAX;
  const select = "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-white focus:border-fire focus:outline-none";

  return (
    <div>
      <div className="sticky top-16 z-30 -mx-4 border-b border-line bg-bg/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr_1.2fr]">
          <div className="flex gap-2">
            <label htmlFor="cat-q" className="sr-only">
              Search by name
            </label>
            <input id="cat-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, attack, species…" className={select} autoComplete="off" />
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-controls="cat-more"
              className={`shrink-0 rounded-xl border px-3 text-sm font-semibold md:hidden ${showFilters ? "border-fire text-fire-2" : "border-line text-white"}`}
            >
              Filters
            </button>
          </div>
          <div id="cat-more" className={`${showFilters ? "grid" : "hidden"} gap-3 md:contents`}>
          <div>
            <label htmlFor="cat-family" className="sr-only">
              Element family
            </label>
            <select
              id="cat-family"
              value={family}
              onChange={(e) => {
                setFamily(e.target.value);
                setElement("");
              }}
              className={select}
            >
              <option value="">All element families</option>
              {ELEMENT_FAMILIES.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cat-el" className="sr-only">
              Element
            </label>
            <select id="cat-el" value={element} onChange={(e) => setElement(e.target.value)} className={select}>
              <option value="">All elements</option>
              {elementsInFamily.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cat-sort" className="sr-only">
              Sort
            </label>
            <select id="cat-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={select}>
              {SORTS.map((s) => (
                <option key={s.v} value={s.v}>
                  {s.l}
                </option>
              ))}
            </select>
          </div>
          <fieldset className="flex items-center gap-2">
            <legend className="sr-only">Power range</legend>
            <label className="sr-only" htmlFor="pmin">
              Minimum power
            </label>
            <input id="pmin" type="number" inputMode="numeric" min={0} max={POWER_MAX} step={50} value={minPower} onChange={(e) => setMinPower(Math.max(0, Number(e.target.value) || 0))} className={select} aria-describedby="prange" />
            <span className="text-muted" aria-hidden>
              –
            </span>
            <label className="sr-only" htmlFor="pmax">
              Maximum power
            </label>
            <input id="pmax" type="number" inputMode="numeric" min={0} max={POWER_MAX} step={50} value={maxPower} onChange={(e) => setMaxPower(Math.min(POWER_MAX, Number(e.target.value) || POWER_MAX))} className={select} aria-describedby="prange" />
          </fieldset>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by class">
          {["", ...CLASSES].map((c) => (
            <button
              key={c || "all"}
              type="button"
              aria-pressed={cls === c}
              onClick={() => setCls(c)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${cls === c ? "border-fire bg-fire text-black" : "border-line text-white hover:border-white/40"}`}
            >
              {c ? `${c === "Dinosaur" ? "Dinosaurs" : `${c}s`}` : "All"}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={sort === "power-desc"}
            onClick={() => setSort(sort === "power-desc" ? "number" : "power-desc")}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${sort === "power-desc" ? "border-gold bg-gold text-black" : "border-line text-white hover:border-white/40"}`}
          >
            Strongest first
          </button>
          <RandomCardButton
            slugs={results.map((c) => c.slug)}
            label="Surprise me"
            className="inline-flex items-center gap-1.5 rounded-full border border-primal/60 px-4 py-1.5 text-sm font-medium text-primal-2 transition hover:bg-primal/10"
          />
          <span id="prange" className="ml-auto text-sm text-muted" aria-live="polite">
            {results.length} of {CARDS.length} cards
          </span>
          {filtered && (
            <button type="button" onClick={reset} className="text-sm font-semibold text-fire-2 hover:underline">
              Clear filters
            </button>
          )}
        </div>
      </div>

      {results.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-display text-4xl">No beasts found</p>
          <p className="mt-2 text-muted">Try a different name or clear the filters.</p>
          <button type="button" onClick={reset} className="mt-6 rounded-full bg-fire px-5 py-2.5 font-semibold text-black">
            Show all 80 cards
          </button>
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {results.map((c) => (
            <li key={c.slug}>
              <Link href={`/cards/${c.slug}`} className="block" aria-label={`${c.name} — ${c.cardClass}, ${c.element}, power ${c.power}, HP ${c.hp}`}>
                <Tilt>
                  <CardFace card={c} />
                </Tilt>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

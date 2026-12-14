"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/discover", label: "Discover" },
  { href: "/cards", label: "Cards" },
  { href: "/items", label: "Items" },
  { href: "/singles", label: "Singles" },
  { href: "/how-to-play", label: "How to Play" },
  { href: "/order", label: "Order" },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  if (pathname.startsWith("/admin")) return null;
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const search = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/cards${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
    setOpen(false);
  };

  return (
    <header className={`sticky top-0 z-40 transition-colors ${scrolled || open ? "border-b border-line bg-bg/90 backdrop-blur" : "bg-transparent"}`}>
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6" aria-label="Main">
        <Link href="/" className="relative h-10 w-[86px] shrink-0" aria-label="Primal Beasts home">
          <Image src="/images/brand/logo.png" alt="Primal Beasts" fill sizes="86px" className="object-contain" priority />
        </Link>
        <ul className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} aria-current={active(l.href) ? "page" : undefined} className={`relative rounded-full px-3 py-2 text-sm font-medium transition ${active(l.href) ? "text-white" : "text-muted hover:text-white"}`}>
                {l.label}
                {active(l.href) && <span className="absolute inset-x-0 -bottom-0.5 mx-auto block h-0.5 w-4 rounded bg-fire" aria-hidden />}
              </Link>
            </li>
          ))}
        </ul>
        <form onSubmit={search} role="search" className="ml-auto hidden md:block">
          <label htmlFor="nav-search" className="sr-only">
            Search cards
          </label>
          <input id="nav-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cards…" className="w-44 rounded-full border border-line bg-surface px-4 py-2 text-sm text-white placeholder:text-muted focus:w-56 focus:border-fire focus:outline-none transition-all" />
        </form>
        <Link href="/order" className="ml-auto hidden rounded-full bg-fire px-4 py-2 text-sm font-semibold text-black transition hover:bg-fire-2 sm:inline-flex md:ml-0">
          Order now
        </Link>
        <button type="button" className="ml-auto rounded-md p-2 text-white sm:ml-0 lg:hidden" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((v) => !v)}>
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </nav>
      {open && (
        <div id="mobile-menu" className="border-t border-line px-4 pb-5 lg:hidden">
          <form onSubmit={search} role="search" className="mt-3">
            <label htmlFor="m-search" className="sr-only">
              Search cards
            </label>
            <input id="m-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cards…" className="w-full rounded-full border border-line bg-surface px-4 py-2.5 text-white placeholder:text-muted focus:border-fire focus:outline-none" />
          </form>
          <ul className="mt-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={active(l.href) ? "page" : undefined} className={`block rounded-lg px-3 py-3 font-display text-2xl ${active(l.href) ? "text-fire-2" : "text-white"}`}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/order" className="mt-2 flex justify-center rounded-full bg-fire py-3 font-semibold text-black">
            Order your pack
          </Link>
        </div>
      )}
    </header>
  );
}

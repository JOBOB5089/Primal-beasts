"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Site-wide helpers: a sticky price + order bar on phones (appears after the first screen, hidden on /order)
 * and a back-to-top button on long pages.
 */
export function QuickActions({ price }: { price: number }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 600);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const showBar = scrolled && !pathname.startsWith("/order") && !pathname.startsWith("/singles");
  useEffect(() => {
    // Lets the chat button move up out of the bar's way (see globals.css).
    document.documentElement.dataset.orderbar = showBar ? "1" : "";
  }, [showBar]);

  return (
    <>
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0d0d10]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform duration-300 sm:hidden ${showBar ? "translate-y-0" : "translate-y-full"}`}
        aria-hidden={!showBar}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 leading-tight">
            <p className="font-display text-3xl leading-none text-white">₹{price}</p>
            <p className="truncate text-[11px] text-muted">per pack · 8–10 cards</p>
          </div>
          <Link href="/order" tabIndex={showBar ? 0 : -1} className="rounded-full bg-fire px-5 py-3 font-semibold text-black active:scale-[0.98]">
            Order now
          </Link>
        </div>
      </div>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
        className={`fixed left-4 z-40 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-surface-2 text-white shadow-xl transition-all duration-300 hover:border-fire ${showBar ? "bottom-24" : "bottom-4"} sm:bottom-4 ${scrolled && !pathname.startsWith("/singles") ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
        aria-label="Back to top"
        tabIndex={scrolled ? 0 : -1}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
          <path d="M6 14l6-6 6 6" />
        </svg>
      </button>
    </>
  );
}

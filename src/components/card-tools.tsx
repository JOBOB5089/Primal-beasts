"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const pill = "inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-white transition hover:border-white/40 active:scale-[0.98]";

/** Native share sheet on phones; copies the link elsewhere. */
export function ShareButton({ title, path }: { title: string; path: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={pill}
      onClick={async () => {
        const url = new URL(path, window.location.origin).toString();
        try {
          if (navigator.share) {
            await navigator.share({ title, url });
            return;
          }
          await navigator.clipboard.writeText(url);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          /* user cancelled the share sheet */
        }
      }}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14" />
      </svg>
      <span aria-live="polite">{done ? "Link copied" : "Share"}</span>
    </button>
  );
}

/** Jumps to a random card (never the current one). */
export function RandomCardButton({ slugs, current, label = "Random card", className = pill }: { slugs: string[]; current?: string; label?: string; className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const pool = slugs.filter((s) => s !== current);
        if (pool.length) router.push(`/cards/${pool[Math.floor(Math.random() * pool.length)]}`);
      }}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8" cy="8" r="1.2" fill="currentColor" />
        <circle cx="16" cy="16" r="1.2" fill="currentColor" />
        <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      </svg>
      {label}
    </button>
  );
}

/** ← / → keys move between cards (ignored while typing in a field). */
export function CardKeyNav({ prev, next }: { prev: string; next: string }) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
      if (e.key === "ArrowLeft") router.push(`/cards/${prev}`);
      if (e.key === "ArrowRight") router.push(`/cards/${next}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, router]);
  return null;
}

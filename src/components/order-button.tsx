"use client";
import Link from "next/link";

/** Order button. Opens WhatsApp with a prefilled message and counts the tap anonymously (no personal data). */
export function OrderButton({ href, label = "Order your pack", className = "", size = "md" }: { href: string | null; label?: string; className?: string; size?: "sm" | "md" | "lg" }) {
  const pad = size === "lg" ? "px-7 py-4 text-lg" : size === "sm" ? "px-4 py-2 text-sm" : "px-5 py-3 text-base";
  const cls = `inline-flex items-center justify-center gap-2 rounded-full bg-fire font-semibold text-black transition hover:bg-fire-2 active:scale-[0.98] ${pad} ${className}`;
  if (!href) {
    return (
      <Link href="/order#ordering" className={cls}>
        {label}
      </Link>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cls}
      onClick={() => {
        try {
          navigator.sendBeacon?.("/api/order-click", new Blob([JSON.stringify({ source: "site" })], { type: "application/json" }));
        } catch {}
      }}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5 5 0 0 0 1 2.7 11.5 11.5 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z" />
      </svg>
      {label}
    </a>
  );
}

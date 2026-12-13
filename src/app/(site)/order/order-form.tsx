"use client";
import { useState } from "react";
import { MAX_PACKS_PER_ORDER, whatsappOrderLink } from "@/lib/whatsapp";
import { OrderButton } from "@/components/order-button";

const OPTIONS = Array.from({ length: MAX_PACKS_PER_ORDER }, (_, i) => i + 1);

export function OrderForm({ number, price, className = "mt-4" }: { number: string; price: number; className?: string }) {
  const [qty, setQty] = useState(1);
  const href = whatsappOrderLink(number, { quantity: qty, price });
  return (
    <div className={className}>
      <div className="flex items-end justify-between gap-4">
        <span id="qty-label" className="text-sm text-muted">
          How many packs? <span className="text-white/50">(up to {MAX_PACKS_PER_ORDER} per order)</span>
        </span>
        <span className="font-display text-3xl tabular-nums" aria-live="polite">
          ₹{(qty * price).toLocaleString("en-IN")}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-6 gap-2" role="radiogroup" aria-labelledby="qty-label">
        {OPTIONS.map((n) => {
          const on = n === qty;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${n} pack${n > 1 ? "s" : ""}`}
              onClick={() => setQty(n)}
              className={`h-12 rounded-xl border font-display text-xl transition ${
                on ? "border-fire bg-fire text-white shadow-[0_0_24px_-6px_rgba(255,90,31,0.8)]" : "border-line bg-white/[0.03] text-white/80 hover:border-fire/60"
              }`}
            >
              {n}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">
        {qty} × ₹{price.toLocaleString("en-IN")} · {qty * 8}–{qty * 10} cards in total
      </p>
      {href ? (
        <OrderButton href={href} label={`Order ${qty} pack${qty > 1 ? "s" : ""} on WhatsApp`} size="lg" className="mt-4 w-full" />
      ) : (
        <p role="status" className="mt-5 rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-white/85">
          WhatsApp ordering will open as soon as the order number is published here. Please check back shortly.
        </p>
      )}
    </div>
  );
}

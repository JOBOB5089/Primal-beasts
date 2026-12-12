"use client";
import { useState } from "react";
import { whatsappOrderLink } from "@/lib/whatsapp";
import { OrderButton } from "@/components/order-button";

export function OrderForm({ number, price }: { number: string; price: number }) {
  const [qty, setQty] = useState(1);
  const href = whatsappOrderLink(number, { quantity: qty, price });
  return (
    <div className="mt-4">
      <div className="flex items-center gap-4">
        <span id="qty-label" className="text-sm text-muted">
          Packs
        </span>
        <div className="flex items-center rounded-full border border-line" role="group" aria-labelledby="qty-label">
          <button type="button" className="h-11 w-11 text-xl disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="One pack fewer">
            −
          </button>
          <output className="w-10 text-center font-display text-2xl" aria-live="polite">
            {qty}
          </output>
          <button type="button" className="h-11 w-11 text-xl disabled:opacity-30" onClick={() => setQty((q) => Math.min(20, q + 1))} disabled={qty >= 20} aria-label="One pack more">
            +
          </button>
        </div>
        <span className="ml-auto font-display text-3xl">₹{(qty * price).toLocaleString("en-IN")}</span>
      </div>
      {href ? (
        <OrderButton href={href} label={`Order ${qty} pack${qty > 1 ? "s" : ""} on WhatsApp`} size="lg" className="mt-5 w-full" />
      ) : (
        <p role="status" className="mt-5 rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-white/85">
          WhatsApp ordering will open as soon as the order number is published here. Please check back shortly.
        </p>
      )}
    </div>
  );
}

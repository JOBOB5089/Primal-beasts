import type { Metadata } from "next";
import Image from "next/image";
import { getSettings, getActiveOffers } from "@/lib/repo";
import { validOffers } from "@/lib/commercial";
import { OrderForm } from "./order-form";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Order a pack — ₹599 on WhatsApp",
  description: "Order Primal Beasts packs on WhatsApp. ₹599 per pack, 8–10 physical cards in every pack with a chance of a powerful card.",
  alternates: { canonical: "/order" },
};

export default async function OrderPage() {
  const [settings, offersRaw] = await Promise.all([getSettings(), getActiveOffers()]);
  const offers = validOffers({ offers: offersRaw, maxDiscount: settings.max_discount });
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6">
      <div className="grid gap-12 lg:grid-cols-2">
        <div className="order-2 grid grid-cols-2 gap-4 self-start lg:order-1">
          <div className="pack-stage relative col-span-2 aspect-[4/5] overflow-hidden rounded-3xl sm:aspect-[5/5]">
            <Image src="/images/pack/pack-front.jpg" alt="Primal Beasts pack, front" fill priority sizes="(max-width: 1024px) 90vw, 560px" className="object-contain p-4" />
          </div>
          <div className="pack-stage relative col-span-2 aspect-[4/5] overflow-hidden rounded-3xl sm:col-span-1">
            <Image src="/images/pack/pack-back.jpg" alt="Primal Beasts pack, back with the Quick Start and rules" fill sizes="(max-width: 1024px) 45vw, 270px" className="object-contain p-3" />
          </div>
          <div className="col-span-2 rounded-3xl border border-line bg-surface p-5 sm:col-span-1">
            <h2 className="font-display text-3xl">What's included</h2>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li>• 1 to 6 physical Primal Beasts packs per order</li>
              <li>• 8–10 cards per pack</li>
              <li>• A chance of a high-value, powerful card</li>
              <li>• Quick Start + 14 rules printed on the pouch</li>
            </ul>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <h1 className="font-display text-6xl sm:text-7xl">Get your pack</h1>
          <div className="mt-5 inline-flex flex-wrap items-end gap-x-4 gap-y-2 rounded-2xl border border-fire/60 bg-fire/10 px-5 py-4 shadow-[0_0_40px_-12px_rgba(255,90,31,0.7)]">
            <p className="font-display text-7xl leading-none text-white">
              ₹{settings.official_price}
              <span className="ml-2 text-2xl text-white/60">/ pack</span>
            </p>
            <ul className="flex flex-wrap gap-2 pb-1 text-xs">
              {["8–10 cards", "Chance of a powerful card", "2 players · ages 10–18"].map((t) => (
                <li key={t} className="rounded-full border border-white/15 bg-black/30 px-2.5 py-1 text-white/85">
                  {t}
                </li>
              ))}
            </ul>
          </div>
          {offers.length > 0 && (
            <ul className="mt-4 space-y-2">
              {offers.map((o) => (
                <li key={o.id} className="rounded-xl border border-primal/50 bg-primal/10 p-3 text-sm">
                  <span className="font-semibold text-primal-2">{o.title}:</span> ₹{o.discount_amount} off — ₹{settings.official_price - o.discount_amount} per pack. {o.description}
                </li>
              ))}
            </ul>
          )}

          <div id="ordering" className="mt-8 scroll-mt-24 rounded-3xl border border-line bg-surface p-6">
            <h2 className="font-display text-3xl">Order on WhatsApp</h2>
            <OrderForm number={settings.whatsapp_number} price={settings.official_price} />
          </div>

          <h2 className="font-display mt-10 text-3xl">How ordering works</h2>
          <ol className="mt-3 space-y-3 text-white/80">
            <li>
              <span className="font-semibold text-white">1. Choose how many packs</span> and tap the button — WhatsApp opens with your order already written.
            </li>
            <li>
              <span className="font-semibold text-white">2. Send the message</span> with your name and area.
            </li>
            <li>
              <span className="font-semibold text-white">3. The founder replies personally</span> to confirm your order, how to pay and how you'll receive your pack.
            </li>
          </ol>
          <div className="mt-6 rounded-2xl border border-line p-4 text-sm text-muted">
            <p>
              <span className="font-semibold text-white">Good to know:</span> there's no online payment or checkout on this website, and no live stock or order tracking. Every order is confirmed by a real person on WhatsApp.
            </p>
            <p className="mt-2">Under 18? Please ask a parent or guardian before ordering.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

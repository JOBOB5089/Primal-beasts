/** Most packs a customer can order in one go from the website. Larger requests go to the founder. */
export const MAX_PACKS_PER_ORDER = 6;

/** Builds a wa.me link with a prefilled order message. Returns null if no WhatsApp number is configured. */
export function whatsappOrderLink(number: string, opts: { quantity?: number; price: number; extra?: string } ) {
  const digits = number.replace(/[^\d]/g, "");
  if (digits.length < 8) return null;
  const q = Math.max(1, Math.min(MAX_PACKS_PER_ORDER, Math.floor(opts.quantity ?? 1)));
  const lines = [
    "Hi Primal Beasts! I'd like to order:",
    `• ${q} pack${q > 1 ? "s" : ""} × ₹${opts.price.toLocaleString("en-IN")} = ₹${(q * opts.price).toLocaleString("en-IN")}`,
    opts.extra ?? "",
    "My name:",
    "My city / area:",
  ].filter(Boolean);
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

/** wa.me link for buying single cards. Each line: "#12 Name (Tier) – ₹price". */
export function whatsappSinglesLink(number: string, items: { number: number; name: string; tier: string; price: number }[]) {
  const digits = number.replace(/[^\d]/g, "");
  if (digits.length < 8 || items.length === 0) return null;
  const total = items.reduce((s, i) => s + i.price, 0);
  const lines = [
    `Hi Primal Beasts! I'd like to buy ${items.length === 1 ? "this single card" : `these ${items.length} single cards`}:`,
    ...items.map((i) => `• #${i.number} ${i.name} (${i.tier}) – ₹${i.price.toLocaleString("en-IN")}`),
    `Total: ₹${total.toLocaleString("en-IN")}`,
    "My name:",
    "My city / area:",
  ];
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

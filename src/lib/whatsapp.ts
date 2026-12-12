/** Builds a wa.me link with a prefilled order message. Returns null if no WhatsApp number is configured. */
export function whatsappOrderLink(number: string, opts: { quantity?: number; price: number; extra?: string } ) {
  const digits = number.replace(/[^\d]/g, "");
  if (digits.length < 8) return null;
  const q = Math.max(1, Math.min(50, Math.floor(opts.quantity ?? 1)));
  const lines = [
    "Hi Primal Beasts! I'd like to order:",
    `• ${q} pack${q > 1 ? "s" : ""} × ₹${opts.price.toLocaleString("en-IN")} = ₹${(q * opts.price).toLocaleString("en-IN")}`,
    opts.extra ?? "",
    "My name:",
    "My city / area:",
  ].filter(Boolean);
  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
}

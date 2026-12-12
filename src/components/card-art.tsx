import Image from "next/image";
import { cardArtwork, familyOf, type Card } from "@/data/catalog";

/** Class emblems for placeholder art (simple original shapes, not the official artwork). */
function Emblem({ cardClass, color }: { cardClass: Card["cardClass"]; color: string }) {
  if (cardClass === "Dinosaur")
    return (
      <g fill={color} opacity="0.9">
        <ellipse cx="50" cy="66" rx="17" ry="14" />
        <ellipse cx="31" cy="40" rx="6.5" ry="12" transform="rotate(-25 31 40)" />
        <ellipse cx="50" cy="32" rx="6.5" ry="13" />
        <ellipse cx="69" cy="40" rx="6.5" ry="12" transform="rotate(25 69 40)" />
      </g>
    );
  if (cardClass === "God")
    return (
      <g fill={color} opacity="0.95">
        <circle cx="50" cy="52" r="34" fill="none" stroke={color} strokeWidth="2" opacity="0.5" />
        <path d="M22 66 L28 36 L40 52 L50 28 L60 52 L72 36 L78 66 Z" />
        <rect x="22" y="68" width="56" height="7" rx="2" />
      </g>
    );
  return (
    <g fill={color} opacity="0.9">
      <path d="M50 30 C 40 30 34 40 36 52 L 14 40 C 18 58 26 66 38 68 L 44 80 L 50 72 L 56 80 L 62 68 C 74 66 82 58 86 40 L 64 52 C 66 40 60 30 50 30 Z" />
      <circle cx="45" cy="45" r="2.2" fill="#0a0a0c" />
      <circle cx="55" cy="45" r="2.2" fill="#0a0a0c" />
    </g>
  );
}

/**
 * Card artwork window. Uses the official image if one has been added to /public/artwork/cards/<slug>.*;
 * otherwise renders a clearly-labelled placeholder that keeps the card's element identity.
 */
export function CardArt({ card, priority = false, sizes = "(max-width: 768px) 45vw, 260px", showLabel = true }: { card: Card; priority?: boolean; sizes?: string; showLabel?: boolean }) {
  const src = cardArtwork(card);
  const fam = familyOf(card.element);
  if (src) {
    return <Image src={src} alt={`${card.name} official card artwork`} fill sizes={sizes} className="object-cover" priority={priority} />;
  }
  return (
    <div className="absolute inset-0" role="img" aria-label={`Artwork placeholder for ${card.name} — official artwork not yet added`}>
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 40%, ${fam.color}55 0%, ${fam.color}18 38%, #0b0b0e 75%), repeating-linear-gradient(135deg, #ffffff06 0 6px, transparent 6px 12px)`,
        }}
      />
      <svg viewBox="0 0 100 100" className="absolute inset-0 m-auto h-[70%] w-[70%]" aria-hidden>
        <Emblem cardClass={card.cardClass} color={fam.color} />
      </svg>
      {showLabel && (
        <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/70">
          Artwork placeholder
        </span>
      )}
    </div>
  );
}

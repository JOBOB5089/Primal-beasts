import type { CSSProperties } from "react";
import { familyOf, type Card, type Move } from "@/data/catalog";
import { cardDesign } from "@/lib/card-design";
import { CardArt } from "./card-art";

export function classFrame(cardClass: Card["cardClass"]) {
  if (cardClass === "God") return "linear-gradient(135deg, #7be05a 0%, #3fbf2f 30%, #f5c542 50%, #ff5a1f 70%, #ff8a3d 100%)";
  if (cardClass === "Dinosaur") return "linear-gradient(160deg, #7be05a, #1f6b16 55%, #0f2e0b)";
  return "linear-gradient(160deg, #ff8a3d, #b8360b 55%, #3a1305)";
}

export function EnergyPips({ cost, size = "sm" }: { cost: Move["cost"]; size?: "sm" | "md" }) {
  const pips = cost.flatMap((c) => Array.from({ length: c.count }, () => c.type));
  const s = size === "md" ? "h-3.5 w-3.5" : "h-2.5 w-2.5";
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={cost.map((c) => `${c.count} ${c.type} energy`).join(", ")}>
      {pips.map((t, i) => (
        <span key={i} className={`${s} rounded-full ring-1 ring-black/40 ${t === "dragon" ? "bg-fire" : "bg-primal"}`} title={`${t} energy`} />
      ))}
    </span>
  );
}

/** Seeded corner ornament — one of four shapes, so frames differ card to card. */
function Corner({ variant, color, className }: { variant: number; color: string; className: string }) {
  const d = ["M0 0 L10 0 L0 10 Z", "M0 0 C 8 0, 10 2, 10 10 C 6 6, 4 4, 0 0 Z", "M0 0 L10 0 L10 2 L2 2 L2 10 L0 10 Z", "M0 0 L6 0 L10 4 L4 4 L4 10 L0 6 Z"][variant % 4];
  return (
    <svg viewBox="0 0 10 10" className={`pointer-events-none absolute h-3.5 w-3.5 ${className}`} aria-hidden>
      <path d={d} fill={color} />
    </svg>
  );
}

/**
 * The collectible card visual (63:88). Data comes straight from the workbook; the look (palette, corners,
 * artwork, foil) is generated per card. Wrap in <Tilt> for interactive 3D.
 */
export function CardFace({ card, priority = false, compact = false, uid }: { card: Card; priority?: boolean; compact?: boolean; uid?: string }) {
  const fam = familyOf(card.element);
  const d = cardDesign(card);
  const p = d.palette;
  const sig = card.signatureAttack;
  const style = { background: classFrame(card.cardClass), "--foil": d.foil } as CSSProperties;
  return (
    <div className="pb-card relative aspect-[63/88] w-full rounded-[14px] p-[3px] shadow-[0_14px_40px_-12px_rgba(0,0,0,0.85)]" style={style}>
      <div className="relative flex h-full flex-col overflow-hidden rounded-[11px]" style={{ background: `linear-gradient(180deg, ${p.deep} 0%, #0e0e11 55%, ${p.deep} 100%)`, boxShadow: `inset 0 0 0 1px ${p.base}55` }}>
        <Corner variant={d.parts.marking} color={p.accent} className="left-1 top-1" />
        <Corner variant={d.parts.marking} color={p.accent} className="right-1 top-1 -scale-x-100" />
        <div className="pb-float flex items-center justify-between gap-2 px-2.5 pt-2 pb-1.5">
          <span className={`font-display leading-none text-white ${compact ? "text-[15px]" : "text-lg"} truncate`} style={{ textShadow: `0 0 12px ${p.base}` }}>
            {card.name}
          </span>
          <span className="shrink-0 font-display text-sm leading-none text-white/90">
            <span className="text-[10px] text-white/50">HP </span>
            {card.hp}
          </span>
        </div>
        <div className="relative mx-2 min-h-0 flex-1 overflow-hidden rounded-md" style={{ boxShadow: `0 0 0 1px ${p.base}88, 0 0 18px -4px ${p.base}` }}>
          <CardArt card={card} priority={priority} showLabel={!compact} uid={uid} />
        </div>
        <div className="pb-float flex items-center justify-between px-2.5 pt-1.5 text-[10px] uppercase tracking-wider">
          <span className="font-semibold" style={{ color: fam.color }}>
            {card.element}
          </span>
          <span className="text-white/55">{card.cardClass}</span>
        </div>
        {!compact && sig && (
          <div className="mx-2 mt-1 shrink-0 rounded-md px-2 py-1.5" style={{ background: `${p.base}14`, boxShadow: `inset 0 0 0 1px ${p.base}26` }}>
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-semibold text-white">{sig.name}</span>
              <EnergyPips cost={sig.cost} />
            </div>
            <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-white/60">{sig.effect}</p>
          </div>
        )}
        <div className="pb-float flex items-center justify-between px-2.5 py-1.5">
          <span className="text-[10px] text-white/45">#{String(card.number).padStart(2, "0")}/80</span>
          <span className="font-display text-base leading-none">
            <span className="text-[10px] text-white/50">PWR </span>
            <span className={card.cardClass === "God" ? "text-gold" : card.cardClass === "Dinosaur" ? "text-primal-2" : "text-fire-2"}>{card.power}</span>
          </span>
        </div>
      </div>
      {/* Holographic foil + glare; visible while the card is tilted (see .pb-card rules in globals.css). */}
      <div className={`pb-foil ${d.god ? "pb-foil-gold" : ""}`} aria-hidden />
      <div className="pb-glare" aria-hidden />
    </div>
  );
}

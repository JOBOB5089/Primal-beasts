import { familyOf, type Card, type Move } from "@/data/catalog";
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

/** The collectible card visual (63:88). Purely presentational — data comes straight from the workbook. */
export function CardFace({ card, priority = false, compact = false }: { card: Card; priority?: boolean; compact?: boolean }) {
  const fam = familyOf(card.element);
  const sig = card.signatureAttack;
  return (
    <div className="relative aspect-[63/88] w-full rounded-[14px] p-[3px] shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8)]" style={{ background: classFrame(card.cardClass) }}>
      <div className="flex h-full flex-col overflow-hidden rounded-[11px] bg-[#0e0e11]">
        <div className="flex items-center justify-between gap-2 px-2.5 pt-2 pb-1.5">
          <span className={`font-display leading-none text-white ${compact ? "text-[15px]" : "text-lg"} truncate`}>{card.name}</span>
          <span className="shrink-0 font-display text-sm leading-none text-white/90">
            <span className="text-[10px] text-white/50">HP </span>
            {card.hp}
          </span>
        </div>
        <div className="relative mx-2 flex-[1.25] overflow-hidden rounded-md ring-1 ring-white/10">
          <CardArt card={card} priority={priority} showLabel={!compact} />
        </div>
        <div className="flex items-center justify-between px-2.5 pt-1.5 text-[10px] uppercase tracking-wider">
          <span className="font-semibold" style={{ color: fam.color }}>
            {card.element}
          </span>
          <span className="text-white/55">{card.cardClass}</span>
        </div>
        {!compact && sig && (
          <div className="mx-2 mt-1 flex-1 rounded-md bg-white/[0.04] px-2 py-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-semibold text-white">{sig.name}</span>
              <EnergyPips cost={sig.cost} />
            </div>
            <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-white/60">{sig.effect}</p>
          </div>
        )}
        <div className="flex items-center justify-between px-2.5 py-1.5">
          <span className="text-[10px] text-white/45">#{String(card.number).padStart(2, "0")}/80</span>
          <span className="font-display text-base leading-none">
            <span className="text-[10px] text-white/50">PWR </span>
            <span className={card.cardClass === "God" ? "text-gold" : card.cardClass === "Dinosaur" ? "text-primal-2" : "text-fire-2"}>{card.power}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

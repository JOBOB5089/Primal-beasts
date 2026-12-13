import Image from "next/image";

/** The back of a Primal Beasts card: class-neutral frame, logo, fire/green glow. */
export function CardBack({ frame = "linear-gradient(135deg, #3fbf2f, #ff5a1f)", className = "" }: { frame?: string; className?: string }) {
  return (
    <div className={`h-full w-full rounded-[14px] p-[3px] ${className}`} style={{ background: frame }} aria-hidden>
      <div className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[11px] bg-[#0e0e11]">
        <div className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(circle at 30% 20%, rgb(63 191 47 / .35), transparent 55%), radial-gradient(circle at 70% 85%, rgb(255 90 31 / .35), transparent 55%)" }} />
        <div className="absolute inset-3 rounded-lg border border-white/10" />
        <div className="relative aspect-[719/332] w-[78%]">
          <Image src="/images/brand/logo.png" alt="" fill sizes="260px" className="object-contain" />
        </div>
      </div>
    </div>
  );
}

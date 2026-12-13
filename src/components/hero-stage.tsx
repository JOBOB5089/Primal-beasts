"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Card } from "@/data/catalog";
import { CardFace } from "@/components/card-face";

/**
 * 3D hero scene: the white pack sits in the middle of a lit stage and three cards (one per class) rise out of it
 * into a fan. The whole stage turns toward the pointer (or the phone's tilt), with an idle sway when nobody is
 * interacting. Cards sit at different depths, so turning the stage gives real parallax. Pure CSS 3D, no canvas.
 */
const FAN = [
  { x: -58, y: -4, z: -30, rz: -16, ry: 18 },
  { x: 0, y: -16, z: 40, rz: 0, ry: 0 },
  { x: 58, y: -4, z: -30, rz: 16, ry: -18 },
];

export function HeroStage({ cards, price }: { cards: Card[]; price: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0, live: false });
  const [risen, setRisen] = useState(false);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = setTimeout(() => setRisen(true), reduce ? 0 : 250);
    if (reduce) return () => clearTimeout(t0);

    let raf = 0;
    let idleTimer = 0;
    const cur = { x: 0, y: 0 };
    const start = performance.now();
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      target.current = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5, live: true };
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => (target.current.live = false), 2500);
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      target.current = { x: Math.max(-1, Math.min(1, e.gamma / 30)) / 2, y: Math.max(-1, Math.min(1, (e.beta - 45) / 30)) / 2, live: true };
    };
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const goal = target.current.live ? target.current : { x: Math.sin(t * 0.45) * 0.22, y: Math.cos(t * 0.33) * 0.1 };
      cur.x += (goal.x - cur.x) * 0.06;
      cur.y += (goal.y - cur.y) * 0.06;
      el.style.setProperty("--ry", `${(cur.x * 26).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${(-cur.y * 16).toFixed(2)}deg`);
      el.style.setProperty("--px", (cur.x * 2).toFixed(3));
      el.style.setProperty("--py", (cur.y * 2).toFixed(3));
      el.style.setProperty("--gx", `${((cur.x + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${((cur.y + 0.5) * 100).toFixed(1)}%`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    return () => {
      clearTimeout(t0);
      cancelAnimationFrame(raf);
      window.clearTimeout(idleTimer);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, []);

  return (
    <div className="relative mx-auto h-[440px] w-full max-w-[560px] [perspective:1300px] sm:h-[540px]">
      {/* floor glow + light cone */}
      <div className="pointer-events-none absolute inset-x-[8%] bottom-[4%] h-[22%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,90,31,0.45),rgba(63,191,47,0.18)_55%,transparent)] blur-2xl" aria-hidden />
      <div className="pointer-events-none absolute left-1/2 top-[-10%] h-[80%] w-[70%] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(255,255,255,0.09),transparent)]" aria-hidden />

      <div
        ref={stage}
        className="pb-show-foil absolute inset-0 [transform-style:preserve-3d]"
        style={{ transform: "rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))" } as CSSProperties}
      >
        {/* cards rise out of the pack into a fan */}
        {cards.slice(0, 3).map((c, i) => {
          const f = FAN[i];
          const style: CSSProperties = {
            transform: risen
              ? `translate3d(${f.x}%, ${f.y}%, ${f.z}px) rotateZ(${f.rz}deg) rotateY(${f.ry}deg)`
              : `translate3d(0, 38%, -60px) rotateZ(0deg) scale(0.82)`,
            opacity: risen ? 1 : 0,
            transition: `transform 1.1s cubic-bezier(.2,.9,.25,1.15) ${0.15 + i * 0.14}s, opacity .5s ease ${0.15 + i * 0.14}s`,
            zIndex: i === 1 ? 3 : 2,
          };
          return (
            <div key={c.slug} className="absolute left-[31%] top-[4%] w-[38%] [transform-style:preserve-3d]">
              <div style={style} className="[transform-style:preserve-3d]">
                <div className="pb-hero-bob" style={{ animationDelay: `${i * -2.1}s` }}>
                  <CardFace card={c} compact priority uid={`hero-${c.slug}`} />
                </div>
              </div>
            </div>
          );
        })}

        {/* the pack, in front of the fan */}
        <div className="absolute bottom-[3%] left-[27%] h-[58%] w-[46%]" style={{ transform: "translateZ(70px)", zIndex: 4 }}>
          <div className="pack-stage relative h-full w-full rounded-[24px] shadow-[0_40px_80px_-25px_rgba(0,0,0,0.95)]">
            <Image src="/images/pack/pack-front.jpg" alt="The Primal Beasts pack: a white resealable pouch with the logo on the front" fill priority sizes="(max-width: 768px) 46vw, 260px" className="object-contain p-2 mix-blend-multiply" />
            <div className="pb-glare pointer-events-none absolute inset-0 rounded-[24px]" aria-hidden />
          </div>
        </div>

        {/* price tag floats closest to the viewer */}
        <span
          className="font-display absolute bottom-[10%] right-[8%] rotate-6 sm:right-[4%] rounded-xl bg-fire px-3 py-1.5 text-2xl text-black shadow-[0_10px_30px_-5px_rgba(255,90,31,0.8)] sm:text-3xl"
          style={{ transform: "translateZ(130px) rotate(6deg)" }}
        >
          ₹{price}
        </span>
      </div>
    </div>
  );
}

"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Drag-to-rotate 3D card. Real card thickness (stacked edge layers), a back face, flip and reset controls.
 * Rotation also drives the artwork parallax (--px/--py) and the foil position, so the generated art reads as depth.
 */
export function Card3DViewer({ children, frame, name }: { children: ReactNode; frame: string; name: string }) {
  const reduce = useReducedMotion();
  const [rot, setRot] = useState({ x: -4, y: -18 });
  const [touched, setTouched] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; rx: number; ry: number; id: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [motion, setMotion] = useState<"off" | "on" | "unsupported">("off");
  const [hasTouch, setHasTouch] = useState(false);
  useEffect(() => setHasTouch(window.matchMedia("(hover: none)").matches && "DeviceOrientationEvent" in window), []);

  // Phone motion: tilt the phone to turn the card.
  useEffect(() => {
    if (motion !== "on") return;
    const on = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      setRot({ x: Math.max(-30, Math.min(30, -(e.beta - 45) * 0.7)), y: Math.max(-50, Math.min(50, e.gamma * 1.1)) });
    };
    window.addEventListener("deviceorientation", on);
    return () => window.removeEventListener("deviceorientation", on);
  }, [motion]);

  async function enableMotion() {
    setTouched(true);
    const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    try {
      if (typeof D.requestPermission === "function" && (await D.requestPermission()) !== "granted") return setMotion("unsupported");
      setMotion((m) => (m === "on" ? "off" : "on"));
    } catch {
      setMotion("unsupported");
    }
  }

  // Gentle idle sway until the visitor interacts, so it's obvious the card is 3D.
  useEffect(() => {
    if (reduce || touched) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const s = (t - t0) / 1000;
      setRot({ x: -4 + Math.sin(s * 0.9) * 5, y: -18 + Math.sin(s * 0.6) * 26 });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduce, touched]);

  // Facing angle (−180..180) feeds the parallax + foil.
  const face = ((((rot.y + 180) % 360) + 360) % 360) - 180;
  const front = Math.abs(face) < 90;
  const px = Math.max(-1, Math.min(1, face / 35));
  const py = Math.max(-1, Math.min(1, -rot.x / 25));
  const vars = {
    transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
    "--px": front ? px.toFixed(3) : "0",
    "--py": py.toFixed(3),
    "--gx": `${(50 + px * 40).toFixed(1)}%`,
    "--gy": `${(50 + py * 40).toFixed(1)}%`,
  } as React.CSSProperties;

  const EDGES = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];

  return (
    <div>
      <div
        ref={stage}
        className="relative mx-auto w-full max-w-[340px] cursor-grab touch-pan-y select-none [perspective:1100px] active:cursor-grabbing"
        onPointerDown={(e) => {
          setTouched(true);
          drag.current = { x: e.clientX, y: e.clientY, rx: rot.x, ry: rot.y, id: e.pointerId };
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          setRot({ x: Math.max(-35, Math.min(35, d.rx - (e.clientY - d.y) * 0.35)), y: d.ry + (e.clientX - d.x) * 0.5 });
        }}
        onPointerUp={() => {
          drag.current = null;
          setDragging(false);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
        role="group"
        aria-roledescription="3D card viewer"
        aria-label={`${name} card. Drag to rotate, or use the buttons below.`}
      >
        <div className="pb-show-foil relative aspect-[63/88] w-full [transform-style:preserve-3d]" style={{ ...vars, transition: dragging || !touched || motion === "on" ? "none" : "transform 0.5s cubic-bezier(.2,.8,.2,1)" }}>
          {/* thickness */}
          {EDGES.map((z) => (
            <div key={z} className="pb-edge" style={{ background: frame, transform: `translateZ(${z}px)`, filter: "brightness(0.55)" }} aria-hidden />
          ))}
          {/* front */}
          <div className="absolute inset-0 [backface-visibility:hidden]" style={{ transform: "translateZ(3px)" }}>
            {children}
          </div>
          {/* back */}
          <div className="absolute inset-0 rounded-[14px] p-[3px] [backface-visibility:hidden]" style={{ transform: "rotateY(180deg) translateZ(3px)", background: frame }} aria-hidden>
            <div className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[11px] bg-[#0e0e11]">
              <div className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(circle at 30% 20%, rgb(63 191 47 / .35), transparent 55%), radial-gradient(circle at 70% 85%, rgb(255 90 31 / .35), transparent 55%)" }} />
              <div className="absolute inset-3 rounded-lg border border-white/10" />
              <div className="relative aspect-[719/332] w-[78%]">
                <Image src="/images/brand/logo.png" alt="" fill sizes="260px" className="object-contain" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-5 flex justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            setTouched(true);
            setRot((r) => ({ x: 0, y: Math.round(r.y / 180) * 180 + 180 }));
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-white hover:border-white/40"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16M3 21v-5h5" />
          </svg>
          Flip
        </button>
        <button
          type="button"
          onClick={() => {
            setTouched(true);
            setRot({ x: 0, y: 0 });
          }}
          className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-white hover:border-white/40"
        >
          Face front
        </button>
        {hasTouch && motion !== "unsupported" && (
          <button
            type="button"
            onClick={enableMotion}
            aria-pressed={motion === "on"}
            className={`rounded-full border px-4 py-2 text-sm font-semibold ${motion === "on" ? "border-primal bg-primal/15 text-primal-2" : "border-line bg-surface text-white"}`}
          >
            {motion === "on" ? "Motion on" : "Tilt phone"}
          </button>
        )}
      </div>
    </div>
  );
}

"use client";
import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Fade/slide-in on scroll. Content is visible in the server HTML (no-JS, crawlers, slow devices); only elements that
 * start below the fold are hidden on mount and revealed when scrolled into view. Respects prefers-reduced-motion.
 */
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"static" | "hidden" | "shown">("static");
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    setState("hidden");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("shown");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`${className} ${state === "hidden" ? "translate-y-6 opacity-0" : "translate-y-0 opacity-100"} transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]`}
      style={{ transitionDelay: state === "shown" ? `${delay}s` : undefined }}
    >
      {children}
    </div>
  );
}

/**
 * Interactive 3D tilt. Rotates the card toward the pointer, lifts it, and feeds --px/--py (parallax depth for the
 * artwork layers) and --gx/--gy (foil + glare position) to everything inside. Mouse hover, or press-and-move on touch.
 */
export function Tilt({ children, className = "", max = 20, idle = false, idleDelay = 0 }: { children: ReactNode; className?: string; max?: number; idle?: boolean; idleDelay?: number }) {
  const reduce = useReducedMotion();
  const inner = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const reset = () => {
    const el = inner.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.classList.remove("pb-active");
    el.style.transform = "";
    el.style.setProperty("--px", "0");
    el.style.setProperty("--py", "0");
  };
  return (
    <div
      className={`[perspective:900px] ${className}`}
      onPointerMove={(e) => {
        const el = inner.current;
        if (reduce || !el) return;
        if (e.pointerType !== "mouse" && e.buttons === 0) return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) - 0.5;
        const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) - 0.5;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
          el.classList.add("pb-active");
          el.style.transform = `rotateY(${(x * max * 2).toFixed(2)}deg) rotateX(${(-y * max * 2).toFixed(2)}deg) translateZ(28px)`;
          el.style.setProperty("--px", (x * 2).toFixed(3));
          el.style.setProperty("--py", (y * 2).toFixed(3));
          el.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
          el.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(1)}%`);
        });
      }}
      onPointerLeave={reset}
      onPointerCancel={reset}
      onPointerUp={(e) => e.pointerType !== "mouse" && reset()}
    >
      <div ref={inner} style={idle ? { animationDelay: `-${idleDelay}s` } : undefined} className={`pb-tilt ${idle ? "pb-idle" : ""} relative transition-transform duration-200 ease-out will-change-transform [transform-style:preserve-3d]`}>
        {children}
      </div>
    </div>
  );
}

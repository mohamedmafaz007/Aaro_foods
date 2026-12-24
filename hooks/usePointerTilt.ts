"use client";

import { RefObject, useEffect } from "react";
import { gsap } from "@/lib/gsap";

/** Leans `target` toward the pointer while it moves over `area`. Mouse only. */
export function usePointerTilt(
  area: RefObject<HTMLElement | null>,
  target: RefObject<HTMLElement | null>,
  maxDeg = 7
) {
  useEffect(() => {
    const areaEl = area.current;
    const targetEl = target.current;
    const ok = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    ).matches;
    if (!areaEl || !targetEl || !ok) return;

    const ctx = gsap.context(() => {
      gsap.set(targetEl, { transformPerspective: 1100 });
    });
    const rotX = gsap.quickTo(targetEl, "rotationX", { duration: 0.9, ease: "power3" });
    const rotY = gsap.quickTo(targetEl, "rotationY", { duration: 0.9, ease: "power3" });

    const onMove = (e: PointerEvent) => {
      const r = areaEl.getBoundingClientRect();
      rotY(((e.clientX - r.left) / r.width - 0.5) * 2 * maxDeg);
      rotX(-((e.clientY - r.top) / r.height - 0.5) * 2 * maxDeg);
    };
    const onLeave = () => {
      rotX(0);
      rotY(0);
    };

    areaEl.addEventListener("pointermove", onMove);
    areaEl.addEventListener("pointerleave", onLeave);
    return () => {
      areaEl.removeEventListener("pointermove", onMove);
      areaEl.removeEventListener("pointerleave", onLeave);
      gsap.killTweensOf(targetEl);
      ctx.revert();
    };
  }, [area, target, maxDeg]);
}

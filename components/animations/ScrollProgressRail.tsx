"use client";

import { useRef } from "react";
import { KERNEL_PATH } from "@/components/ui/Kernel";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { clamp01 } from "@/lib/math";

const KERNELS = Array.from({ length: 14 }, (_, i) => ({
  y: 196 - i * 13.2,
  side: i % 2 ? 1 : -1,
  at: (i + 0.5) / 14,
}));

/** Page progress as an ear of wheat that fills kernel by kernel. */
export function ScrollProgressRail() {
  const railRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLElement | null>(null);
  if (typeof document !== "undefined" && !bodyRef.current) {
    bodyRef.current = document.body;
  }

  useScrollProgress(
    bodyRef,
    (p) => {
      railRef.current?.querySelectorAll<SVGPathElement>("[data-at]").forEach((el) => {
        el.style.opacity = String(0.22 + clamp01((p - Number(el.dataset.at)) * 14 + 0.5) * 0.78);
      });
    },
    { start: "top top", end: "bottom bottom" }
  );

  return (
    <div
      ref={railRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 motion-safe:min-[1400px]:block"
    >
      <svg viewBox="0 0 40 220" className="h-44 w-8 overflow-visible">
        <path d="M20 218V14" stroke="#B98A2E" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
        {KERNELS.map((k) => (
          <path
            key={k.at}
            data-at={k.at}
            d={KERNEL_PATH}
            fill="#D6A342"
            opacity="0.22"
            transform={`translate(20 ${k.y.toFixed(1)}) rotate(${k.side * 38}) scale(0.58)`}
          />
        ))}
      </svg>
    </div>
  );
}

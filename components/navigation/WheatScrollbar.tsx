"use client";

import { PointerEvent, useEffect, useRef } from "react";
import { KERNEL_PATH } from "@/components/ui/Kernel";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { prefersReducedMotion } from "@/lib/gsap";
import { clamp01 } from "@/lib/math";

const COUNT = 14;
const KERNELS = Array.from({ length: COUNT }, (_, i) => ({
  y: 196 - i * 13.2,
  side: i % 2 ? 1 : -1,
  at: (i + 0.5) / COUNT,
}));

/**
 * The page's scrollbar, as an ear of wheat: it travels down the right edge with the page and
 * ripens from green to gold, grain by grain. Drag it, or click anywhere along its line. It takes the place of the
 * browser's own bar where there is a mouse; `.wheat-scroll` in globals.css decides where.
 */
export function WheatScrollbar() {
  const lineRef = useRef<HTMLDivElement>(null);
  const earRef = useRef<HTMLDivElement>(null);
  const swayRef = useRef<SVGSVGElement>(null);
  /** Pixels between the pointer and the top of the ear while it is held. */
  const held = useRef<number | null>(null);
  const size = useRef({ page: 0, travel: 0 });

  useEffect(() => {
    const line = lineRef.current;
    const ear = earRef.current;
    const sway = swayRef.current;
    if (!line || !ear || !sway) return;
    const kernels = Array.from(sway.querySelectorAll<SVGPathElement>("[data-at]"));
    const still = prefersReducedMotion();
    let lean = 0;
    let push = 0;
    let lastY = window.scrollY;
    let raf = 0;

    const place = () => {
      const { page, travel } = size.current;
      const p = page > 0 ? clamp01(window.scrollY / page) : 0;
      ear.style.transform = `translate3d(0, ${(p * travel).toFixed(1)}px, 0)`;
      kernels.forEach((el) => {
        el.style.opacity = String(clamp01((p - Number(el.dataset.at)) * COUNT + 0.5));
      });
    };
    /* The ear trails behind the movement and swings back when it stops. */
    const swing = () => {
      push *= 0.86;
      lean += (push - lean) * 0.18;
      sway.style.transform = `rotate(${lean.toFixed(2)}deg)`;
      raf = Math.abs(lean) + Math.abs(push) > 0.03 ? requestAnimationFrame(swing) : 0;
    };
    const onScroll = () => {
      place();
      if (still) return;
      push = Math.max(-13, Math.min(13, push + (window.scrollY - lastY) * 0.05));
      lastY = window.scrollY;
      if (!raf) raf = requestAnimationFrame(swing);
    };
    const measure = () => {
      size.current = {
        page: document.documentElement.scrollHeight - window.innerHeight,
        travel: line.clientHeight - ear.offsetHeight,
      };
      place();
    };

    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(document.body);
    sizes.observe(line);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      sizes.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  /** Scrolls so that the top of the ear stands at this height of the window. */
  const bringTo = (top: number, immediate: boolean) => {
    const { page, travel } = size.current;
    const start = lineRef.current?.getBoundingClientRect().top ?? 0;
    scrollToTarget(clamp01((top - start) / Math.max(1, travel)) * page, 0, immediate);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const ear = earRef.current;
    if (e.button !== 0 || !ear) return;
    e.preventDefault();
    const box = ear.getBoundingClientRect();
    if (e.clientY < box.top || e.clientY > box.bottom) {
      bringTo(e.clientY - box.height / 2, false);
      return;
    }
    held.current = e.clientY - box.top;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.held = "";
  };
  const onPointerMove = (e: PointerEvent) => {
    if (held.current !== null) bringTo(e.clientY - held.current, true);
  };
  const release = (e: PointerEvent<HTMLDivElement>) => {
    held.current = null;
    delete e.currentTarget.dataset.held;
  };

  return (
    // For the mouse only: the keyboard and screen readers scroll the page itself.
    <div
      ref={lineRef}
      aria-hidden="true"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      className="wheat-scroll group fixed top-[5.5rem] right-0 bottom-2 z-[45] w-9 cursor-pointer touch-none select-none data-held:cursor-grabbing"
    >
      <span className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 rounded-full bg-[#B98A2E]/35 transition-colors duration-300 group-hover:bg-[#B98A2E]/70" />
      <div
        ref={earRef}
        className="relative h-40 w-full cursor-grab will-change-transform group-data-held:cursor-grabbing"
      >
        <svg
          ref={swayRef}
          viewBox="0 0 40 220"
          className="h-full w-full origin-bottom overflow-visible drop-shadow-[0_1px_1.5px_rgba(58,38,4,0.45)]"
        >
          <defs>
            <linearGradient id="wheat-scroll-green" x1="0" y1="1" x2="0.35" y2="0">
              <stop offset="0" stopColor="#4F7A2C" />
              <stop offset="0.55" stopColor="#7FA23F" />
              <stop offset="1" stopColor="#C3D487" />
            </linearGradient>
            <linearGradient id="wheat-scroll-grain" x1="0" y1="1" x2="0.35" y2="0">
              <stop offset="0" stopColor="#B57A1C" />
              <stop offset="0.55" stopColor="#DDA63F" />
              <stop offset="1" stopColor="#F6D58A" />
            </linearGradient>
          </defs>
          <g className="origin-bottom transition-transform duration-300 group-hover:scale-[1.06] group-data-held:scale-[1.1]">
            <path d="M20 220V14" stroke="#A8761F" strokeWidth="2" strokeLinecap="round" />
            {KERNELS.map((k) => (
              <g
                key={k.at}
                transform={`translate(20 ${k.y.toFixed(1)}) rotate(${k.side * 34}) scale(0.62)`}
              >
                <path d={KERNEL_PATH} fill="url(#wheat-scroll-green)" />
                <path data-at={k.at} d={KERNEL_PATH} fill="url(#wheat-scroll-grain)" opacity="0" />
                <path d="M0 -4V-31" stroke="#5E4A12" strokeWidth="1.3" opacity="0.4" />
              </g>
            ))}
            <path d={KERNEL_PATH} fill="url(#wheat-scroll-grain)" transform="translate(20 22) scale(0.6)" />
          </g>
        </svg>
      </div>
    </div>
  );
}

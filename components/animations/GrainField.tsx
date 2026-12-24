"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";

interface Grain {
  x: number;
  y: number;
  depth: number;
  angle: number;
  spin: number;
  drift: number;
  color: string;
}

const PALETTE = {
  light: ["#D6A342", "#C98F2B", "#B9853A", "#E2BE74"],
  dark: ["#D6A342", "#E4B65A", "#A97F2E", "#F0D49A"],
};

/**
 * Loose wheat grains falling through a section. Scrolling pushes them:
 * the faster the scroll, the harder they stream and tumble.
 */
export function GrainField({
  tone = "light",
  density = 1,
}: {
  tone?: "light" | "dark";
  density?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || prefersReducedMotion()) return;

    const colors = PALETTE[tone];
    let width = 0;
    let height = 0;
    let grains: Grain[] = [];
    let visible = false;
    let lastScroll = window.scrollY;
    let push = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(46, (width * height) / 24000) * density);
      grains = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        depth: 0.35 + Math.random() * 0.65,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.7,
        drift: Math.random() * Math.PI * 2,
        color: colors[i % colors.length],
      }));
    };

    const draw = (time: number, deltaMs: number) => {
      const scroll = window.scrollY;
      const scrolled = scroll - lastScroll;
      lastScroll = scroll;
      if (!visible) return;

      const dt = Math.min(deltaMs, 50) / 1000;
      push += (Math.max(-60, Math.min(60, scrolled)) - push) * 0.12;
      ctx.clearRect(0, 0, width, height);

      for (const g of grains) {
        g.y += (16 * dt - push * 0.42) * g.depth;
        g.x += Math.sin(time * 0.5 + g.drift) * 9 * dt;
        g.angle += (g.spin + push * 0.05) * dt;
        if (g.y > height + 20) g.y = -20;
        else if (g.y < -20) g.y = height + 20;

        const len = 13 * g.depth;
        const w = len * 0.3;
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(g.angle);
        ctx.globalAlpha = 0.16 + g.depth * 0.5;
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.moveTo(0, -len / 2);
        ctx.bezierCurveTo(w, -len / 4, w, len / 4, 0, len / 2);
        ctx.bezierCurveTo(-w, len / 4, -w, -len / 4, 0, -len / 2);
        ctx.fill();
        ctx.restore();
      }
    };

    resize();
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);
    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    viewObserver.observe(canvas);
    gsap.ticker.add(draw);

    return () => {
      gsap.ticker.remove(draw);
      sizeObserver.disconnect();
      viewObserver.disconnect();
    };
  }, [tone, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

"use client";

import { useEffect, useRef } from "react";
import { backdrop } from "@/lib/backdrop";
import { drawGrainSheet, GrainSheet, paintGrain, ROLLS, TILTS, wheatEar } from "@/lib/grainSprites";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { luminance } from "@/lib/looks";

export interface GrainFieldProps {
  /** Colours of the falling grain. */
  colors?: string[];
  /** Grain width against its length, and depth against its width. */
  wide?: number;
  thick?: number;
  /** Whole ears of wheat drift down among the grains. */
  ears?: boolean;
  density?: number;
  /** Fills the screen behind the page instead of one section. */
  fixed?: boolean;
}

interface Flake {
  x: number;
  y: number;
  /** 0 is far away, 1 is close to the eye. */
  depth: number;
  size: number;
  sheet: number;
  soft: boolean;
  ear: boolean;
  alpha: number;
  angle: number;
  spin: number;
  tilt: number;
  tumble: number;
  roll: number;
  turn: number;
  sway: number;
  /** Sideways speed left over from the pointer's breeze. */
  drift: number;
}

const WHEAT = ["#D9A441", "#C98B2E", "#E6BE6E"];
/** How far around the pointer the air moves, in pixels. */
const BREEZE = 170;

/**
 * Wheat falling through the air behind the page. Each grain turns in depth, near ones
 * are out of focus, scrolling carries them along and the pointer stirs them.
 */
export function GrainField({
  colors = WHEAT,
  wide = 0.46,
  thick = 0.9,
  ears = true,
  density = 1,
  fixed = false,
}: GrainFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = colors.join();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || prefersReducedMotion()) return;

    let width = 0;
    let height = 0;
    let ratio = 1;
    let flakes: Flake[] = [];
    let visible = fixed;
    let lastScroll = window.scrollY;
    let push = 0;
    const pointer = { x: -999, y: -999, vx: 0, vy: 0 };
    const sheets: GrainSheet[] = [];
    let ear: HTMLCanvasElement | null = null;

    /** Round grains cover more than slim ones of the same length, so they fall smaller. */
    const plump = Math.sqrt(0.46 / Math.max(0.46, wide));
    /** Dark grains fade back, so dark words stay easy to read over them. */
    const faint = palette.split(",").map((color) => (luminance(color) < 0.2 ? 0.42 : 0.92));

    const make = (i: number, count: number): Flake => {
      const isEar = ears && i < Math.max(2, Math.round(count / 13));
      const near = !isEar && i >= count - Math.max(2, Math.round(count / 11));
      const depth = near ? 1 : isEar ? 0.5 + Math.random() * 0.3 : Math.random() * 0.75;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        depth,
        size: near ? (44 + Math.random() * 26) * plump : isEar ? 110 + Math.random() * 60 : (13 + depth * 17) * plump,
        sheet: i % palette.split(",").length,
        soft: near,
        ear: isEar,
        alpha:
          faint[i % faint.length] * (near ? 0.3 : isEar ? 0.62 : 0.36 + depth * 0.64),
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * (isEar ? 0.35 : 0.9),
        tilt: Math.random() * TILTS * 2,
        tumble: (Math.random() - 0.5) * 7,
        roll: Math.random() * ROLLS,
        turn: (Math.random() - 0.5) * 9,
        sway: Math.random() * Math.PI * 2,
        drift: 0,
      };
    };

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      // Phones resize the window whenever their address bar slides away; keep the grains.
      const reset = w !== width;
      if (!reset && Math.abs(h - height) < 1) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = w;
      height = h;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ratio = dpr;
      if (reset) {
        const count = Math.round(Math.min(54, 12 + (width * height) / 34000) * density);
        flakes = Array.from({ length: count }, (_, i) => make(i, count));
      }
    };

    const draw = (time: number, deltaMs: number) => {
      const scroll = window.scrollY;
      const scrolled = scroll - lastScroll;
      lastScroll = scroll;
      if (!visible || !sheets.length || (fixed && backdrop.hidden)) return;

      const dt = Math.min(deltaMs, 50) / 1000;
      push += (Math.max(-70, Math.min(70, scrolled)) - push) * 0.14;
      pointer.vx *= 0.9;
      pointer.vy *= 0.9;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const f of flakes) {
        const near = 0.35 + f.depth * 0.9;
        f.y += (15 + 34 * f.depth) * dt - push * 0.34 * near;
        f.x += (Math.sin(time * 0.55 + f.sway) * 13 * near + f.drift) * dt;
        f.drift *= 1 - 1.6 * dt;
        const dx = f.x - pointer.x;
        const dy = f.y - pointer.y;
        const reach = dx * dx + dy * dy;
        if (reach < BREEZE * BREEZE) {
          const pull = 1 - Math.sqrt(reach) / BREEZE;
          f.drift += pointer.vx * pull * 0.9;
          f.y += pointer.vy * pull * 0.05;
        }
        const wind = 1 + Math.min(2.4, Math.abs(push) * 0.05 + Math.abs(f.drift) * 0.012);
        f.angle += f.spin * wind * dt;
        f.tilt += f.tumble * wind * dt;
        f.roll += f.turn * wind * dt;

        const edge = f.ear ? f.size : f.size * 0.7;
        if (f.y > height + edge) {
          f.y = -edge;
          f.x = Math.random() * width;
        } else if (f.y < -edge) f.y = height + edge;
        if (f.x > width + edge) f.x = -edge;
        else if (f.x < -edge) f.x = width + edge;

        ctx.globalAlpha = f.alpha;
        const cos = Math.cos(f.angle) * ratio;
        const sin = Math.sin(f.angle) * ratio;
        // Turning about its stem, an ear narrows and widens again.
        const thin = f.ear ? 0.55 + 0.45 * Math.abs(Math.cos(f.roll * 0.12)) : 1;
        ctx.setTransform(cos * thin, sin * thin, -sin, cos, f.x * ratio, f.y * ratio);
        if (f.ear && ear) {
          ctx.drawImage(ear, -f.size * 0.238, -f.size / 2, f.size * 0.476, f.size);
        } else {
          const sheet = sheets[f.sheet % sheets.length];
          paintGrain(ctx, f.soft ? sheet.soft : sheet.sharp, f.tilt, f.roll, f.size);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const box = fixed ? { left: 0, top: 0 } : canvas.getBoundingClientRect();
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;
      if (pointer.x > -900) {
        pointer.vx += Math.max(-30, Math.min(30, x - pointer.x)) * 0.4;
        pointer.vy += Math.max(-30, Math.min(30, y - pointer.y)) * 0.4;
      }
      pointer.x = x;
      pointer.y = y;
    };

    resize();
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);
    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    if (!fixed) viewObserver.observe(canvas);

    /* The pictures of the grains are drawn a little at a time, between other work. */
    let timer = 0;
    let drawing: Generator<void, GrainSheet> | null = null;
    const prepare = () => {
      const color = palette.split(",")[sheets.length];
      if (!color) {
        if (ears) ear = wheatEar(sheets[0].sharp);
        return;
      }
      drawing ??= drawGrainSheet({ color, wide, thick, crease: wide > 0.44 && wide < 0.6 });
      const step = drawing.next();
      if (step.done) {
        sheets.push(step.value);
        drawing = null;
      }
      timer = window.setTimeout(prepare, 24);
    };
    timer = window.setTimeout(prepare, 60);
    gsap.ticker.add(draw);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      window.clearTimeout(timer);
      gsap.ticker.remove(draw);
      window.removeEventListener("pointermove", onPointerMove);
      sizeObserver.disconnect();
      viewObserver.disconnect();
    };
  }, [palette, wide, thick, ears, density, fixed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none ${
        fixed ? "fixed top-0 left-0 -z-10 h-lvh w-full" : "absolute inset-0 h-full w-full"
      }`}
    />
  );
}

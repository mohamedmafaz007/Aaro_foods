"use client";

import { RefObject, useEffect, useImperativeHandle, useRef } from "react";
import { PRODUCTS, Product } from "@/data/products";
import { drawGrainSheet, paintGrain, TILTS } from "@/lib/grainSprites";
import { prefersReducedMotion } from "@/lib/gsap";
import { grainOf } from "@/lib/looks";

export interface GrainSpillHandle {
  /** Pours a product's grain out at a point, measured in the section. */
  pour: (product: Product, x: number, y: number, count?: number) => void;
}

interface Grain {
  x: number;
  y: number;
  /** Height above the counter in pixels. */
  z: number;
  vx: number;
  vy: number;
  vz: number;
  angle: number;
  tilt: number;
  roll: number;
  size: number;
  sheet: HTMLCanvasElement;
  wait: number;
  fade: number;
}

const MOST = 340;
/** How far the pointer sweeps grain aside, in pixels. */
const REACH = 62;
const GRAVITY = 2100;
const between = (a: number, b: number) => a + Math.random() * (b - a);

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Drawings of a product's grain, made a few rows at a time so nothing stutters. */
async function sheetsOf(product: Product) {
  const { seeds, wide, thick = 0.9 } = grainOf(product);
  const sheets: HTMLCanvasElement[] = [];
  for (const color of seeds.slice(0, 2)) {
    const drawing = drawGrainSheet({ color, wide, thick, crease: wide > 0.44 && wide < 0.6 });
    let row = drawing.next();
    while (!row.done) {
      await frame();
      row = drawing.next();
    }
    sheets.push(row.value.sharp);
  }
  return sheets;
}

/** One soft shadow, turned and stretched under every grain. */
function shadowSprite() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const soft = ctx.createRadialGradient(24, 24, 3, 24, 24, 23);
    soft.addColorStop(0, "rgba(2,14,8,0.62)");
    soft.addColorStop(1, "rgba(2,14,8,0)");
    ctx.fillStyle = soft;
    ctx.fillRect(0, 0, 48, 48);
  }
  return canvas;
}

/** Loose grain on the counter: it pours out with each pack and moves out of the pointer's way. */
export function GrainSpill({
  root,
  handle,
}: {
  root: RefObject<HTMLElement | null>;
  handle: RefObject<GrainSpillHandle | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pourRef = useRef<GrainSpillHandle["pour"]>(() => {});

  useImperativeHandle(handle, () => ({ pour: (...args) => pourRef.current(...args) }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = root.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !section || !ctx) return;
    const calm = prefersReducedMotion();
    const shadow = shadowSprite();
    let grains: Grain[] = [];
    let raf = 0;
    let last = 0;
    let gone = false;
    let dpr = 1;
    let width = 1;

    const paint = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const place = (x: number, y: number, angle: number) => {
        const [c, s] = [Math.cos(angle) * dpr, Math.sin(angle) * dpr];
        ctx.setTransform(c, s, -s, c, x * dpr, y * dpr);
      };
      for (const g of grains) {
        if (g.wait > 0) continue;
        // The lamp hangs to the upper left, so shadows fall to the lower right.
        place(g.x + 2.2 + g.z * 0.5, g.y + 2.6 + g.z * 0.62, g.angle);
        ctx.globalAlpha = g.fade / (1 + g.z * 0.02);
        const spread = 1 + g.z * 0.006;
        ctx.drawImage(shadow, -g.size * 0.48 * spread, -g.size * 0.62 * spread,
          g.size * 0.96 * spread, g.size * 1.24 * spread);
      }
      for (const g of grains) {
        if (g.wait > 0) continue;
        place(g.x, g.y, g.angle);
        ctx.globalAlpha = g.fade;
        paintGrain(ctx, g.sheet, g.tilt, g.roll, g.size * (1 + g.z / 420));
      }
      ctx.globalAlpha = 1;
    };

    const step = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.033) : 0.016;
      last = now;
      let moving = false;
      const over = grains.length - MOST;
      grains.forEach((g, i) => {
        if (i < over) {
          g.fade -= dt * 2;
          moving = true;
        }
        if (g.wait > 0) {
          g.wait -= dt;
          moving = true;
          return;
        }
        const speed = Math.hypot(g.vx, g.vy);
        if (g.z <= 0 && speed < 3) return;
        moving = true;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.roll += (speed * dt) / 7;
        g.angle += g.vx * dt * 0.012;
        if (g.z > 0 || g.vz > 0) {
          g.vz -= GRAVITY * dt;
          g.z += g.vz * dt;
          g.tilt += dt * 22;
          if (g.z <= 0) {
            g.z = 0;
            // The first bounce scatters it; after that it slides to a stop.
            g.vz = g.vz < -260 ? g.vz * -between(0.16, 0.3) : 0;
            g.vx += between(-70, 70);
            g.vy += between(-70, 70);
            if (!g.vz) g.tilt = Math.round(g.tilt / (TILTS * 2)) * TILTS * 2;
          }
        } else {
          const drag = Math.exp(-dt * 6.5);
          g.vx *= drag;
          g.vy *= drag;
        }
      });
      grains = grains.filter((g) => g.fade > 0);
      paint();
      raf = moving ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(step);
    };

    const add = (sheets: HTMLCanvasElement[], x: number, y: number, spread: number, height: number) => {
      const away = Math.random() ** 0.7 * spread;
      const angle = Math.random() * Math.PI * 2;
      grains.push({
        x: x + Math.cos(angle) * away,
        y: y + Math.sin(angle) * away * 0.8,
        z: height ? height * between(0.8, 1.25) : 0,
        vx: 0,
        vy: 0,
        vz: 0,
        angle: Math.random() * Math.PI * 2,
        tilt: height ? Math.random() * TILTS * 2 : 0,
        roll: Math.random() * 8,
        size: between(13, 16.5),
        sheet: sheets[Math.floor(Math.random() * sheets.length)],
        wait: height ? Math.random() * 0.42 : 0,
        fade: 1,
      });
    };

    pourRef.current = async (product, x, y, count = 46) => {
      const sheets = await sheetsOf(product);
      if (gone) return;
      for (let i = 0; i < count; i++) add(sheets, x, y, 64, calm ? 0 : 230);
      if (calm) {
        grains.splice(0, Math.max(0, grains.length - MOST));
        paint();
      } else wake();
    };

    const layout = () => {
      const next = section.clientWidth;
      const height = section.clientHeight;
      // Grain keeps its place against the middle of the page when the width changes.
      for (const g of grains) g.x += (next - width) / 2;
      width = next;
      dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3_200_000 / (next * height)));
      canvas.width = Math.round(next * dpr);
      canvas.height = Math.round(height * dpr);
      paint();
    };

    let sizes: ResizeObserver | null = null;
    const near = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        const wheat = PRODUCTS.find((p) => p.id === "high-protein-atta");
        const sheets = wheat ? await sheetsOf(wheat) : [];
        if (gone || !sheets.length) return;
        width = section.clientWidth;
        // A few handfuls already lie where the pictures of bowl and wheat are.
        section.querySelectorAll<HTMLElement>("[data-grain-spot]").forEach((spot) => {
          const box = spot.getBoundingClientRect();
          if (!box.width) return;
          const from = section.getBoundingClientRect();
          const count = Number(spot.dataset.grainSpot);
          for (let i = 0; i < count; i++) {
            add(sheets, box.left + box.width / 2 - from.left, box.top + box.height / 2 - from.top,
              Math.min(box.width, 190), 0);
          }
        });
        sizes = new ResizeObserver(layout);
        sizes.observe(section);
      },
      { rootMargin: "700px 0px" }
    );
    near.observe(section);

    const pointer = { x: 0, y: 0, at: 0 };
    const onMove = (e: PointerEvent) => {
      const box = section.getBoundingClientRect();
      const [x, y] = [e.clientX - box.left, e.clientY - box.top];
      const gap = Math.max(8, e.timeStamp - pointer.at);
      const quick = gap < 120;
      const [vx, vy] = quick ? [((x - pointer.x) / gap) * 1000, ((y - pointer.y) / gap) * 1000] : [0, 0];
      Object.assign(pointer, { x, y, at: e.timeStamp });
      if (!quick) return;
      let touched = false;
      for (const g of grains) {
        const [dx, dy] = [g.x - x, g.y - y];
        const d = Math.hypot(dx, dy);
        if (d > REACH || g.z > 12) continue;
        const push = 1 - d / REACH;
        g.vx += ((dx / (d || 1)) * 190 + Math.max(-900, Math.min(900, vx)) * 0.3) * push;
        g.vy += ((dy / (d || 1)) * 190 + Math.max(-900, Math.min(900, vy)) * 0.3) * push;
        touched = true;
      }
      if (touched) wake();
    };
    if (!calm) section.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      near.disconnect();
      sizes?.disconnect();
      section.removeEventListener("pointermove", onMove);
      pourRef.current = () => {};
    };
  }, [root]);

  return (
    <canvas
      ref={canvasRef}
      width={1}
      height={1}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
    />
  );
}

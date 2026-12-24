"use client";

import { RefObject, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { whenUncovered } from "@/components/navigation/GrainPour";
import { Product } from "@/data/products";
import {
  createProgram,
  FULL_SCREEN,
  FULL_SCREEN_VERTEX,
  getGl,
  grainFragment,
  GrainProgram,
  loadPicture,
  loadTexture,
  LOGO_LAYOUT,
  releaseWhenGone,
  tintGrains,
} from "@/lib/grains";
import { prefersReducedMotion } from "@/lib/gsap";
import { grainOf, productTheme, rgb } from "@/lib/looks";
import { LEAF_SHADOWS } from "@/lib/sunlight";
import { PACK_QUALITY } from "@/lib/pictures";
import {
  BACK_FRAGMENT,
  DONE,
  DUST_FRAGMENT,
  DUST_VERTEX,
  FRONT_FRAGMENT,
  PACK_FRAGMENT,
  PACK_VERTEX,
  SPECK_VERTEX,
} from "./powderShaders";

const FLOUR_HEAP = "/images/scenes/flour-heap.webp";
const CORNER: [string, number][] = [["aCorner", 2]];
/** Once the flour has settled the picture is drawn with every dot of the screen, at half the pace. */
const SETTLED = DONE + 3;
/** Milliseconds between those drawings above which the device goes back to fewer dots. */
const TOO_SLOW = 48;
/** A pack that has not arrived by now is shown without the scene. */
const PATIENCE_MS = 6000;

const randoms = (count: number) => new Float32Array(count * 9).map(Math.random);

/**
 * The product's own flour pours in, takes the shape of its pack, then slides off the
 * print. `area` is the section the canvas fills; the pack stands in this component's box.
 */
export function PowderStage({
  product,
  area,
  replayRef,
}: {
  product: Product;
  area: RefObject<HTMLElement | null>;
  /** Filled in with a way to pour again, once the scene is running. */
  replayRef: RefObject<(() => void) | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  /** The plain picture shows until the scene takes over, and again if it cannot run. */
  const [scene, setScene] = useState<"waiting" | "live" | "plain">("waiting");

  useEffect(() => {
    const canvas = canvasRef.current;
    const slot = slotRef.current;
    const image = imageRef.current;
    const root = area.current;
    if (!canvas || !slot || !image || !root) return;

    let cancelled = false;
    let stop = () => {};
    const plain = () => {
      if (!cancelled) setScene("plain");
    };
    if (prefersReducedMotion()) {
      plain();
      return;
    }

    const start = async () => {
      const gl = getGl(canvas);
      if (!gl) throw new Error("WebGL unavailable");
      const late = new Promise<never>((_, reject) => {
        window.setTimeout(() => reject(new Error("Picture too slow")), PATIENCE_MS);
      });
      const [leaves, heap] = await Promise.race([
        Promise.all([loadPicture(LEAF_SHADOWS), loadPicture(FLOUR_HEAP), image.decode()]),
        late,
      ]);
      if (cancelled) return;

      const grain = grainOf(product);
      const programs: Record<"back" | "pack" | "front" | "specks" | "dust", GrainProgram> = {
        back: createProgram(gl, FULL_SCREEN_VERTEX, BACK_FRAGMENT),
        pack: createProgram(gl, PACK_VERTEX, PACK_FRAGMENT),
        front: createProgram(gl, FULL_SCREEN_VERTEX, FRONT_FRAGMENT),
        specks: createProgram(
          gl,
          SPECK_VERTEX,
          grainFragment("uWide", "uniform float uWide;")
        ),
        dust: createProgram(gl, DUST_VERTEX, DUST_FRAGMENT),
      };
      const all = Object.values(programs);
      programs.back.upload(FULL_SCREEN, CORNER);
      programs.pack.upload(FULL_SCREEN, CORNER);
      programs.front.upload(FULL_SCREEN, CORNER);
      programs.specks.upload(
        tintGrains(randoms(window.innerWidth < 768 ? 3200 : 5200), grain.seeds.map(rgb)),
        LOGO_LAYOUT
      );
      programs.dust.upload(randoms(46), LOGO_LAYOUT);
      const textures = [
        loadTexture(gl, 0, leaves, true),
        loadTexture(gl, 1, image),
        loadTexture(gl, 2, heap, true),
      ];
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);

      const theme = productTheme(product);
      const flour = rgb(grain.flour);
      const glow = rgb(theme.glow);
      const pack = new Float32Array(4);
      const words = new Float32Array(4);
      const wordsBox = root.querySelector("[data-words]");
      const box = { w: 1, h: 1, dpr: 1, reach: 0.9 };
      const sharp = { most: 2, tried: false, drawn: 0, spent: 0, odd: false };
      const gloss = { x: 0.2, to: 0.75, power: 0 };
      let time = 0;
      let last = 0;
      let raf = 0;
      let visible = true;
      let running = false;

      const layout = () => {
        const outer = root.getBoundingClientRect();
        const inner = slot.getBoundingClientRect();
        box.w = root.clientWidth;
        box.h = root.clientHeight;
        const wanted = Math.min(window.devicePixelRatio || 1, sharp.most);
        // Keeps very large screens to a size any graphics chip can fill every frame.
        box.dpr = Math.min(wanted, Math.sqrt(4_200_000 / (box.w * box.h)));
        canvas.width = Math.round(box.w * box.dpr);
        canvas.height = Math.round(box.h * box.dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        const scale = Math.min(
          inner.width / image.naturalWidth,
          inner.height / image.naturalHeight
        );
        const w = image.naturalWidth * scale;
        const h = image.naturalHeight * scale;
        pack.set([
          inner.left - outer.left + (inner.width - w) / 2,
          inner.bottom - outer.top - h,
          w,
          h,
        ]);
        const text = wordsBox?.getBoundingClientRect();
        if (text) {
          words.set([
            text.left - outer.left,
            text.top - outer.top,
            text.right - outer.left,
            text.bottom - outer.top,
          ]);
          const beside = (words[0] - pack[0] - w / 2) / w - 0.02;
          box.reach = words[1] < pack[1] + h ? Math.min(0.9, Math.max(0.56, beside)) : 0.9;
        }
      };

      const draw = () => {
        gl.clear(gl.COLOR_BUFFER_BIT);
        all.forEach((program) => {
          program.use();
          program.set("uRes", box.w, box.h);
          program.set("uDpr", box.dpr);
          program.set("uTime", time);
          program.setList("uPack", pack);
          program.set("uFlour", ...flour);
          program.set("uReach", box.reach);
        });
        programs.back.use();
        programs.back.sample("uLeaves", 0);
        programs.back.sample("uHeap", 2);
        programs.back.set("uGlow", ...glow);
        programs.back.setList("uWords", words);
        programs.back.draw(gl.TRIANGLE_STRIP);
        programs.pack.use();
        programs.pack.sample("uLeaves", 0);
        programs.pack.sample("uPicture", 1);
        programs.pack.set("uGloss", gloss.x, gloss.power);
        programs.pack.draw(gl.TRIANGLE_STRIP);
        programs.front.use();
        programs.front.sample("uHeap", 2);
        programs.front.draw(gl.TRIANGLE_STRIP);
        programs.specks.use();
        programs.specks.set("uWide", grain.wide);
        programs.specks.set("uShadow", 1);
        programs.specks.draw(gl.POINTS);
        programs.specks.set("uShadow", 0);
        programs.specks.draw(gl.POINTS);
        if (time < DONE + 3) {
          programs.dust.use();
          programs.dust.draw(gl.POINTS);
        }
      };

      const frame = (now: number) => {
        raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
        if (time > SETTLED) {
          sharp.odd = !sharp.odd;
          if (sharp.odd) return;
          if (!sharp.tried) {
            sharp.tried = true;
            sharp.most = 3;
            layout();
          } else if (sharp.most > 2 && last) {
            sharp.drawn++;
            sharp.spent += now - last;
            if (sharp.drawn === 30 && sharp.spent / 30 > TOO_SLOW) {
              sharp.most = 2;
              layout();
            }
          }
        }
        const step = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
        last = now;
        time += step;
        gloss.x += (gloss.to - gloss.x) * (1 - Math.exp(-step * 3.2));
        gloss.power += ((time > DONE - 0.9 ? 1 : 0) - gloss.power) * (1 - Math.exp(-step * 4));
        draw();
      };
      const wake = () => {
        if (!running || raf || !visible || document.hidden) return;
        last = 0;
        raf = requestAnimationFrame(frame);
      };

      const onPointerMove = (e: PointerEvent) => {
        const outer = root.getBoundingClientRect();
        gloss.to = 0.1 + 1.1 * ((e.clientX - outer.left) / outer.width);
      };
      const onLost = (e: Event) => {
        e.preventDefault();
        cancelAnimationFrame(raf);
        running = false;
        plain();
      };

      layout();
      const sizes = new ResizeObserver(() => {
        layout();
        if (running) draw();
      });
      sizes.observe(root);
      const views = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        wake();
      });
      views.observe(root);
      root.addEventListener("pointermove", onPointerMove, { passive: true });
      canvas.addEventListener("webglcontextlost", onLost);
      document.addEventListener("visibilitychange", wake);

      // One frame ahead of time, so nothing has to compile once the page is in view.
      draw();
      setScene("live");
      const forget = whenUncovered(() => {
        running = true;
        wake();
      });
      replayRef.current = () => {
        time = 0;
        gloss.power = 0;
        wake();
      };

      stop = () => {
        forget();
        cancelAnimationFrame(raf);
        sizes.disconnect();
        views.disconnect();
        root.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("webglcontextlost", onLost);
        document.removeEventListener("visibilitychange", wake);
        replayRef.current = null;
        all.forEach((program) => program.dispose());
        textures.forEach((texture) => gl.deleteTexture(texture));
        releaseWhenGone(gl, canvas);
      };
    };

    start().catch(plain);
    return () => {
      cancelled = true;
      stop();
    };
  }, [product, area, replayRef]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full ${scene === "plain" ? "hidden" : ""}`}
      />
      <div ref={slotRef} className="relative h-full w-full">
        <Image
          ref={imageRef}
          src={product.image}
          quality={PACK_QUALITY}
          alt={`${product.name} pack, ${product.netWeight}`}
          fill
          // Not "priority": that also downloads the picture when a link is only hovered.
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 1024px) 40vw, 100vw"
          className={`object-contain object-bottom ${
            scene === "plain" ? "opacity-100" : "opacity-0 noscript:opacity-100"
          }`}
        />
      </div>
    </>
  );
}

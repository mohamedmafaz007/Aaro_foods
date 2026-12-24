"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { NAV_ITEMS } from "@/data/navigation";
import { Product, productHref } from "@/data/products";
import { getActiveLenis, scrollToTarget } from "@/hooks/useSmoothScroll";
import { prefersReducedMotion } from "@/lib/gsap";
import {
  createProgram,
  fitLines,
  getGl,
  grainFragment,
  GrainProgram,
  linesToGrains,
  LOGO_LAYOUT,
  tintGrains,
} from "@/lib/grains";
import { GrainLook, productLook, rgb, SECTION_LOOKS } from "@/lib/looks";
import { clamp01 } from "@/lib/math";
import { visit } from "@/lib/visit";
import {
  CURTAIN_FRAGMENT,
  CURTAIN_VERTEX,
  NAME_VERTEX,
  SPRAY_VERTEX,
} from "./pourShaders";

/* Seconds from the click. */
const FILLED = 0.62;
const JUMP = 1.06;
const DRAIN = 1.42;
const END = 2.12;
/** How much faster everything runs once the visitor taps, scrolls or presses Escape. */
const HURRY = 2.6;

const NAV_OFFSET = -74;

/** Waiting this long for a page means something is wrong: load it the plain way. */
const PATIENCE = 9;

interface Pour {
  name: string;
  look: GrainLook;
  /** What was clicked; the grain starts above it. */
  link: Element;
  /** Section to land on. */
  section?: string;
  /** Page to open, when it is not this one. */
  page?: string;
}

let play: ((pour: Pour) => boolean) | null = null;
/** The screen is hidden behind grain right now. */
let covered = false;
const waiting = new Set<() => void>();

const uncover = () => {
  covered = false;
  waiting.forEach((start) => start());
  waiting.clear();
};

/** Runs `start` as soon as the page can be seen: now, or when the grain begins to drain. */
export function whenUncovered(start: () => void) {
  if (!covered) {
    start();
    return () => {};
  }
  waiting.add(start);
  return () => {
    waiting.delete(start);
  };
}

/**
 * Goes to a section of the home page behind a fall of grain that spells its name.
 * Returns false when the link should simply be followed.
 */
export function pourToSection(section: string, link: Element, label?: string) {
  const name = label ?? NAV_ITEMS.find((item) => item.href === section)?.label ?? "";
  const here = document.querySelector(section) !== null;
  const look = SECTION_LOOKS[section];
  if (look && play?.({ name, look, link, section, page: here ? undefined : "/" })) return true;
  if (here) scrollToTarget(section, NAV_OFFSET);
  return here;
}

/** Opens a product's page behind a fall of its own grain. False: follow the link. */
export function pourToProduct(product: Product, link: Element) {
  return (
    play?.({
      name: product.name,
      look: productLook(product),
      link,
      page: productHref(product),
    }) ?? false
  );
}

interface Scene {
  gl: WebGLRenderingContext;
  curtain: GrainProgram;
  name: GrainProgram;
  spray: GrainProgram;
}

/** Lives in the layout, so the falling grain survives the change from page to page. */
export function GrainPour() {
  const router = useRouter();
  const pathname = usePathname();
  const routerRef = useRef(router);
  const arrivedRef = useRef<(() => void) | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    arrivedRef.current?.();
  }, [pathname]);

  useEffect(() => {
    const overlay = overlayRef.current;
    const canvas = canvasRef.current;
    if (!overlay || !canvas) return;

    let scene: Scene | null = null;
    let failed = false;
    let busy = false;
    /** The page is usable again, though the last grains are still falling. */
    let released = false;
    let raf = 0;
    let speed = 1;

    const prepare = () => {
      if (scene || failed) return scene;
      try {
        const gl = getGl(canvas);
        if (!gl) throw new Error("WebGL unavailable");
        const grain = grainFragment("uWide", "uniform float uWide;");
        scene = {
          gl,
          curtain: createProgram(gl, CURTAIN_VERTEX, CURTAIN_FRAGMENT),
          name: createProgram(gl, NAME_VERTEX, grain),
          spray: createProgram(gl, SPRAY_VERTEX, grain),
        };
        scene.curtain.upload(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [["aCorner", 2]]);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.clearColor(0, 0, 0, 0);
      } catch {
        failed = true;
      }
      return scene;
    };

    const rest = () => {
      busy = false;
      overlay.style.visibility = "hidden";
      overlay.style.pointerEvents = "none";
      // A tiny canvas gives the screen-sized memory back between uses.
      canvas.width = 1;
      canvas.height = 1;
    };

    play = ({ name: label, look, link, section, page: target }) => {
      if (busy && !released) return true;
      const page = target === window.location.pathname ? undefined : target;
      if (prefersReducedMotion()) return false;
      const ready = prepare();
      if (!ready || ready.gl.isContextLost()) return false;
      const { gl, curtain, name, spray } = ready;

      const from = link.getBoundingClientRect();
      const fromX = from.left + from.width / 2;
      const fromY = from.top + from.height / 2;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let word: { x: number; y: number; width: number; tall: number; size: number };
      try {
        const { size: m, font } = fitLines(label, w * 0.86, h * 0.56, Math.min(250, h * 0.34));
        const width = m.width * font;
        const height = m.height * font;
        const grains = linesToGrains(m, Math.min(11000, Math.max(2600, width * height * 0.034)));
        name.upload(tintGrains(grains, look.letters.map(rgb)), LOGO_LAYOUT);
        // Same area per grain whatever the word, so short and long names look equally full.
        const size = Math.max(2.6, Math.sqrt((width * height) / (grains.length / 9)) * 1.04);
        word = {
          x: (w - width) / 2,
          y: (h - height) / 2,
          width,
          tall: m.height / m.width,
          size: size / Math.sqrt(0.5 + look.wide * 0.9),
        };
      } catch {
        return false;
      }
      const loose = new Float32Array(Math.round(Math.min(1900, 500 + w)) * 9).map(Math.random);
      spray.upload(tintGrains(loose, look.spray.map(rgb)), LOGO_LAYOUT);

      cancelAnimationFrame(raf);
      busy = true;
      released = false;
      speed = 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      overlay.style.visibility = "visible";
      overlay.style.pointerEvents = "auto";
      covered = true;
      getActiveLenis()?.stop();
      if (page) routerRef.current.prefetch(page);

      const seed = Math.random() * 6;
      const wall = rgb(look.wall);
      const fleck = rgb(look.fleck);
      /** The fall and drain wait on `time`; `clock` never stops, so a wait still glitters. */
      let time = 0;
      let clock = 0;
      let last = 0;
      let jumped = false;
      let landed = false;

      const land = () => {
        if (landed) return;
        landed = true;
        arrivedRef.current = null;
        getActiveLenis()?.stop();
        if (section && document.querySelector(section)) {
          scrollToTarget(section, NAV_OFFSET, true);
        } else {
          scrollToTarget(0, 0, true);
        }
      };
      const jump = () => {
        if (!page) {
          land();
          return;
        }
        visit.openingSeen = true;
        // The new page gets two frames to draw itself before it is shown.
        arrivedRef.current = () => {
          arrivedRef.current = null;
          requestAnimationFrame(() => requestAnimationFrame(land));
        };
        routerRef.current.push(page, { scroll: false });
      };

      const frame = (now: number) => {
        // Capped steps: the jump to the new section pauses the scene, never skips it.
        const step = (last ? Math.min((now - last) / 1000, 0.034) : 0.016) * speed;
        last = now;
        clock += step;
        time = landed || time + step < DRAIN ? time + step : DRAIN;

        const fill = Math.pow(clamp01(time / FILLED), 1.6);
        const drain = Math.pow(clamp01((time - DRAIN) / (END - DRAIN)), 1.7);
        const settle = 1 - Math.pow(1 - clamp01(time / 0.95), 3);

        gl.clear(gl.COLOR_BUFFER_BIT);
        [curtain, spray, name].forEach((program) => {
          program.use();
          program.set("uRes", w, h);
          program.set("uDpr", dpr);
          program.set("uFill", fill);
          program.set("uDrain", drain);
          program.set("uFrom", fromX, Math.min(fromY, 40));
          program.set("uSeed", seed);
          program.set("uWide", look.wide);
        });
        curtain.use();
        curtain.set("uWall", ...wall);
        curtain.set("uFleck", ...fleck);
        curtain.set("uFlow", (settle + drain) * h * 1.1);
        curtain.draw(gl.TRIANGLE_STRIP);
        spray.use();
        spray.set("uSize", 11);
        spray.draw(gl.POINTS);
        name.use();
        name.set("uTime", clock);
        name.set("uWord", word.x, word.y, word.width);
        name.set("uTall", word.tall);
        name.set("uSize", word.size);
        name.draw(gl.POINTS);

        if (!jumped && time >= JUMP) {
          jumped = true;
          jump();
        }
        if (page && !landed && clock > PATIENCE * speed) {
          window.location.assign(section ? `${page}${section}` : page);
          return;
        }
        if (covered && landed && time >= DRAIN) uncover();
        if (!released && landed && time >= DRAIN + 0.2) {
          released = true;
          overlay.style.pointerEvents = "none";
          getActiveLenis()?.start();
        }
        if (time >= END) {
          rest();
          return;
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      return true;
    };

    const hurry = () => {
      if (busy) speed = HURRY;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") hurry();
    };
    overlay.addEventListener("pointerdown", hurry);
    overlay.addEventListener("wheel", hurry, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    /* Ready soon after the page, in a quiet moment, so no scroll or first click waits. */
    let idle = 0;
    let quiet = 0;
    if (!prefersReducedMotion()) {
      quiet = window.setTimeout(() => {
        if (window.requestIdleCallback) idle = window.requestIdleCallback(() => prepare());
        else prepare();
      }, 2500);
    }

    return () => {
      play = null;
      window.clearTimeout(quiet);
      if (idle) window.cancelIdleCallback(idle);
      cancelAnimationFrame(raf);
      uncover();
      if (busy && !released) getActiveLenis()?.start();
      rest();
      overlay.removeEventListener("pointerdown", hurry);
      overlay.removeEventListener("wheel", hurry);
      window.removeEventListener("keydown", onKeyDown);
      scene?.curtain.dispose();
      scene?.name.dispose();
      scene?.spray.dispose();
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      style={{ visibility: "hidden", pointerEvents: "none" }}
      className="fixed inset-0 z-[80] touch-none"
    >
      <canvas ref={canvasRef} width={1} height={1} className="h-full w-full" />
    </div>
  );
}

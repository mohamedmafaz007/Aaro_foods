"use client";

import { useEffect, useRef } from "react";
import { NAV_ITEMS } from "@/data/navigation";
import { getActiveLenis, scrollToTarget } from "@/hooks/useSmoothScroll";
import { prefersReducedMotion } from "@/lib/gsap";
import {
  createProgram,
  getGl,
  grainFragment,
  GrainProgram,
  LOGO_LAYOUT,
  measureWord,
  wordToGrains,
} from "@/lib/grains";
import { clamp01 } from "@/lib/math";
import {
  CURTAIN_FRAGMENT,
  CURTAIN_VERTEX,
  NAME_VERTEX,
  SPRAY_VERTEX,
} from "./pourShaders";

type Rgb = [number, number, number];

interface GrainLook {
  /** Colour of the grain that fills the screen, and its lighter flecks. */
  wall: string;
  fleck: string;
  letters: string[];
  spray: string[];
  /** Grain shape, from slim (0.3) to round (1). */
  wide: number;
}

/** Every section falls as a different grain. */
const LOOKS: Record<string, GrainLook> = {
  // Rice
  "#home": {
    wall: "#14492F",
    fleck: "#5E9168",
    letters: ["#FFFBF0", "#F6EBD0"],
    spray: ["#FFFBF0", "#F3E4C2", "#8FB58A"],
    wide: 0.4,
  },
  // Ragi
  "#about": {
    wall: "#6B2A1C",
    fleck: "#B9603F",
    letters: ["#FBE3BC", "#F4CB8C"],
    spray: ["#8E3B26", "#B9603F", "#E9B27A"],
    wide: 0.92,
  },
  // A mix from the whole shelf: ragi, millet, rice, wheat
  "#products": {
    wall: "#DDA63F",
    fleck: "#FBE0A0",
    letters: ["#0E3A26", "#174D31"],
    spray: ["#8B2F1E", "#C26A1E", "#FFF6E0", "#6A3F10", "#F0C552"],
    wide: 0.6,
  },
  // Millet
  "#categories": {
    wall: "#3B6B33",
    fleck: "#A9B95A",
    letters: ["#FFE9A8", "#F8CF62"],
    spray: ["#F0C552", "#D6A342", "#FBE7A9"],
    wide: 0.95,
  },
  // Wheat
  "#story-pin": {
    wall: "#EBD5A3",
    fleck: "#FFF7E0",
    letters: ["#6A3F10", "#7E4E17"],
    spray: ["#C08A2C", "#D6A342", "#9A6A20"],
    wide: 0.54,
  },
  // Toasted gold on night green
  "#contact": {
    wall: "#07351F",
    fleck: "#3E7A4E",
    letters: ["#F3CB74", "#E4B65A"],
    spray: ["#E4B65A", "#F3CB74", "#A97F2E"],
    wide: 0.54,
  },
};

/* Seconds from the click. */
const FILLED = 0.62;
const JUMP = 1.06;
const DRAIN = 1.42;
const END = 2.12;
/** How much faster everything runs once the visitor taps, scrolls or presses Escape. */
const HURRY = 2.6;

const NAV_OFFSET = -74;

const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Gives each grain (9 floats, colour at 3 to 5 counting from 1) a colour from the list. */
const tint = (data: Float32Array, colours: string[]) => {
  const list = colours.map(rgb);
  for (let i = 0; i < data.length; i += 9) {
    data.set(list[Math.floor(Math.random() * list.length)], i + 2);
  }
  return data;
};

let play: ((href: string, name: string, x: number, y: number) => boolean) | null = null;

/** Goes to a menu section behind a fall of grain that spells its name. */
export function pourToSection(href: string, link: HTMLElement) {
  const name = NAV_ITEMS.find((item) => item.href === href)?.label;
  const box = link.getBoundingClientRect();
  const started =
    name !== undefined && play?.(href, name, box.left + box.width / 2, box.top + box.height / 2);
  if (!started) scrollToTarget(href, NAV_OFFSET);
}

interface Scene {
  gl: WebGLRenderingContext;
  curtain: GrainProgram;
  name: GrainProgram;
  spray: GrainProgram;
}

export function SectionPour() {
  const overlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

    play = (href, label, fromX, fromY) => {
      const look = LOOKS[href];
      if (busy && !released) return true;
      if (!look || prefersReducedMotion()) return false;
      const ready = prepare();
      if (!ready || ready.gl.isContextLost()) return false;
      const { gl, curtain, name, spray } = ready;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let word: { x: number; y: number; width: number; tall: number; size: number };
      try {
        const m = measureWord(label);
        const font = Math.min((w * 0.86) / m.width, h * 0.34, 250);
        const width = m.width * font;
        const count = Math.min(11000, Math.max(2600, width * m.height * font * 0.034));
        const grains = wordToGrains(label, m, count);
        name.upload(tint(grains, look.letters), LOGO_LAYOUT);
        // Same area per grain whatever the word, so short and long names look equally full.
        const size = Math.max(2.6, Math.sqrt((width * m.height * font) / (grains.length / 9)) * 1.04);
        word = {
          x: (w - width) / 2,
          y: (h - m.height * font) / 2,
          width,
          tall: m.height / m.width,
          size: size / Math.sqrt(0.5 + look.wide * 0.9),
        };
      } catch {
        return false;
      }
      const loose = new Float32Array(Math.round(Math.min(1900, 500 + w)) * 9).map(Math.random);
      spray.upload(tint(loose, look.spray), LOGO_LAYOUT);

      cancelAnimationFrame(raf);
      busy = true;
      released = false;
      speed = 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      overlay.style.visibility = "visible";
      overlay.style.pointerEvents = "auto";
      const lenis = getActiveLenis();
      lenis?.stop();

      const seed = Math.random() * 6;
      const wall = rgb(look.wall);
      const fleck = rgb(look.fleck);
      let time = 0;
      let last = 0;
      let jumped = false;

      const frame = (now: number) => {
        // Capped steps: the jump to the new section pauses the scene, never skips it.
        time += (last ? Math.min((now - last) / 1000, 0.034) : 0.016) * speed;
        last = now;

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
        name.set("uTime", time);
        name.set("uWord", word.x, word.y, word.width);
        name.set("uTall", word.tall);
        name.set("uSize", word.size);
        name.draw(gl.POINTS);

        if (!jumped && time >= JUMP) {
          jumped = true;
          scrollToTarget(href, NAV_OFFSET, true);
        }
        if (!released && time >= DRAIN + 0.2) {
          released = true;
          overlay.style.pointerEvents = "none";
          lenis?.start();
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

    // Built when the visitor first reaches for the menu, so the first click responds at once.
    const warmUp = () => {
      if (!prefersReducedMotion()) prepare();
    };
    const header = document.querySelector("header");
    header?.addEventListener("pointerover", warmUp, { once: true });

    return () => {
      play = null;
      cancelAnimationFrame(raf);
      if (busy && !released) getActiveLenis()?.start();
      rest();
      overlay.removeEventListener("pointerdown", hurry);
      overlay.removeEventListener("wheel", hurry);
      window.removeEventListener("keydown", onKeyDown);
      header?.removeEventListener("pointerover", warmUp);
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

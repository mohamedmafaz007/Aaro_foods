"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { KERNEL_PATH } from "@/components/ui/Kernel";
import { prefersReducedMotion } from "@/lib/gsap";
import {
  createProgram,
  getGl,
  GRAIN_FRAGMENT,
  LOGO_ASPECT,
  LOGO_LAYOUT,
  LOGO_SIZES,
  logoToGrains,
} from "@/lib/grains";
import { clamp01, lerp, smoothstep } from "@/lib/math";
import { MILL_VERTEX, SKY_FRAGMENT, SKY_VERTEX } from "./splashShaders";

interface SplashCurtainProps {
  /** Played again from the footer: first closes over the page, then runs as usual. */
  replay?: boolean;
  /** Replay only: the page is fully hidden and can be reset. */
  onCovered?: () => void;
  /** Fires when the page underneath starts to show. */
  onReveal: () => void;
  onComplete: () => void;
}

/* Seconds, counted from the moment the first grain lands. */
const LOGO_CRISP = 1.85;
const SUNRISE = 2.75;
/* Seconds, counted from the start of the sunrise. */
const REVEAL = 0.62;
const DONE = 1.7;
const CLOSE = 0.75;

const easeInOut = (t: number) => {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

/** Builds the WebGL scene, or returns null where the browser cannot run it. */
function createScene(canvas: HTMLCanvasElement) {
  try {
    const gl = getGl(canvas);
    if (!gl) return null;
    const sky = createProgram(gl, SKY_VERTEX, SKY_FRAGMENT);
    sky.upload(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [["aCorner", 2]]);
    const mill = createProgram(gl, MILL_VERTEX, GRAIN_FRAGMENT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Slightly different every time it plays.
    const direction = Math.random() < 0.5 ? -1 : 1;
    const arms = 2 + Math.floor(Math.random() * 4);
    const tilt = 0.3 + Math.random() * 0.26;
    let grains = false;

    return {
      addLogo: (image: HTMLImageElement, count: number) => {
        mill.upload(logoToGrains(image, count), LOGO_LAYOUT);
        grains = true;
      },
      draw: (s: {
        time: number;
        sun: number;
        hole: number;
        glow: number;
        fade: number;
        logo: number;
        pointer: { x: number; y: number; power: number };
      }) => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
          gl.viewport(0, 0, canvas.width, canvas.height);
        }
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        sky.use();
        sky.set("uRes", w, h);
        sky.set("uDpr", dpr);
        sky.set("uTime", s.time);
        sky.set("uGlow", s.glow);
        sky.set("uSun", s.sun);
        sky.set("uHole", s.hole);
        sky.draw(gl.TRIANGLE_STRIP);

        if (!grains || s.time <= 0 || s.fade <= 0) return;
        mill.use();
        mill.set("uRes", w, h);
        mill.set("uDpr", dpr);
        mill.set("uTime", s.time);
        mill.set("uLogo", s.logo);
        mill.set("uLogoHalf", (s.logo * LOGO_ASPECT) / 2);
        mill.set("uDir", direction);
        mill.set("uArms", arms);
        mill.set("uTilt", tilt);
        mill.set("uSize", Math.max(2.6, s.logo / 165));
        mill.set("uSun", s.sun);
        mill.set("uFade", s.fade);
        mill.set("uPointer", s.pointer.x, s.pointer.y, s.pointer.power);
        mill.draw(gl.POINTS);
      },
      release: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
      dispose: () => {
        sky.dispose();
        mill.dispose();
      },
    };
  } catch {
    return null;
  }
}

/**
 * The opening: one grain falls, bursts into thousands that turn like a millstone,
 * and they settle into the logo. A sunrise then opens onto the page while the logo
 * travels to its place in the menu bar.
 */
export function SplashCurtain({
  replay = false,
  onCovered,
  onReveal,
  onComplete,
}: SplashCurtainProps) {
  const [gone, setGone] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const seedRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLImageElement>(null);
  const taglineRef = useRef<HTMLImageElement>(null);
  const greenRef = useRef<HTMLImageElement>(null);
  const callbacks = useRef({ onCovered, onReveal, onComplete });
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    callbacks.current = { onCovered, onReveal, onComplete };
  });

  useEffect(() => {
    const page = document.documentElement;
    const overlay = overlayRef.current;
    const canvas = canvasRef.current;
    const seed = seedRef.current;
    const logo = logoRef.current;
    const light = lightRef.current;
    const tagline = taglineRef.current;
    const green = greenRef.current;

    const finish = () => {
      delete page.dataset.splashLive;
      setGone(true);
      callbacks.current.onComplete();
    };

    if (
      !overlay || !canvas || !seed || !logo || !light || !tagline || !green ||
      prefersReducedMotion() ||
      page.dataset.splashSkipped === "1"
    ) {
      callbacks.current.onReveal();
      finish();
      return;
    }

    // From here on the skip button plays the sunrise instead of cutting the scene off.
    page.dataset.splashLive = "1";

    const scene = createScene(canvas);
    const pointer = { x: 0, y: 0, power: 0, tx: 0, ty: 0, seen: 0 };
    let closing = replay ? 0 : -1;
    let time = -1;
    let sunrise = -1;
    let waited = 0;
    let logoReady = false;
    let skipped = false;
    let revealed = false;
    let last = 0;
    let raf = 0;
    let cancelled = false;

    light.decode().catch(() => {}).then(() => {
      if (cancelled) return;
      try {
        // Phones get fewer grains, matching their smaller logo.
        scene?.addLogo(light, Math.min(8200, Math.max(3600, logo.offsetWidth * 11.5)));
      } catch {
        /* The plain logo still fades in. */
      }
      logoReady = true;
    });

    const seedLanded = () =>
      seed.getAnimations().every((a) => a.playState === "finished" || a.playState === "idle");

    const drawLogo = () => {
      const crisp = skipped && sunrise >= 0
        ? smoothstep(sunrise / 0.25)
        : smoothstep((time - LOGO_CRISP) / 0.45);
      const width = logo.offsetWidth;
      const { sun } = radii();
      light.style.opacity = String(sun > width ? 0 : crisp);
      const open = 50 * (1 - easeInOut(skipped ? crisp : (time - LOGO_CRISP) / 0.8));
      tagline.style.opacity = String(sun > width ? 0 : crisp);
      tagline.style.clipPath = `inset(84% ${open}% 0 ${open}%)`;
      // The name turns from ivory to brand green exactly where the sun passes behind it.
      green.style.opacity = sunrise > 0 ? String(skipped ? crisp : 1) : "0";
      green.style.clipPath = sun > width ? "none" : `circle(${sun}px at 50% 50%)`;

      const home = document.querySelector("[data-nav-logo]")?.getBoundingClientRect();
      if (!home || !home.width) return;
      const go = easeInOut((sunrise - 0.34) / 0.86);
      const x = (home.left + home.width / 2 - window.innerWidth / 2) * go;
      const y = (home.top + home.height / 2 - window.innerHeight / 2) * go;
      logo.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${lerp(1, home.width / width, go)})`;
    };

    const radii = () => {
      const span = Math.hypot(window.innerWidth, window.innerHeight) * 0.5 * 1.08;
      if (closing >= 0) {
        const left = 1 - easeInOut(closing / CLOSE);
        return { sun: left * span * 1.12, hole: left * span * 1.3 - span * 0.06 };
      }
      return {
        sun: sunrise < 0 ? 0 : easeInOut(sunrise / 0.95) * span * 1.25,
        hole: sunrise < 0 ? 0 : easeInOut((sunrise - REVEAL) / 1.05) * span * 1.45,
      };
    };

    const frame = (now: number) => {
      // Steps are capped so a busy moment pauses the scene instead of skipping part of it.
      const dt = last ? Math.min((now - last) / 1000, 0.04) : 0.016;
      last = now;

      if (closing >= 0) {
        closing += dt;
        if (closing >= CLOSE) {
          closing = -1;
          overlay.removeAttribute("data-closing");
          page.dataset.splashLogo = "flying";
          // Give the solid background two frames on screen before the page jumps behind it.
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              if (!cancelled) callbacks.current.onCovered?.();
            })
          );
        }
      } else if (time < 0) {
        waited += dt;
        if ((logoReady || waited > 3) && (skipped || seedLanded())) {
          time = 0;
          seed.style.visibility = "hidden";
        }
      } else {
        time += dt;
        if (sunrise < 0 && (time >= SUNRISE || skipped)) {
          sunrise = 0;
          overlay.dataset.leaving = "";
        } else if (sunrise >= 0) sunrise += dt;
      }

      pointer.x += (pointer.tx - pointer.x) * 0.16;
      pointer.y += (pointer.ty - pointer.y) * 0.16;
      pointer.power += ((now - pointer.seen < 260 ? 1 : 0) - pointer.power) * 0.09;

      const { sun, hole } = radii();
      scene?.draw({
        time: Math.max(0, time),
        sun,
        hole,
        // Warmest while the mill turns, then calm so the logo reads clearly.
        glow: time < 0 ? 0.3 : lerp(0.3, 1, smoothstep(time / 0.6)) * lerp(1, 0.4, smoothstep((time - 1.3) / 0.9)),
        fade: sunrise < 0 ? 1 : 1 - smoothstep((sunrise - 0.6) / 0.6),
        logo: logo.offsetWidth,
        pointer,
      });
      // Solid behind the canvas except while the page is meant to show through.
      if (scene) overlay.style.backgroundColor = closing >= 0 || hole > 0 ? "transparent" : "#06301F";
      else if (closing < 0) overlay.style.opacity = String(1 - smoothstep((sunrise - 0.4) / 0.6));
      if (time >= 0) drawLogo();

      if (!revealed && sunrise >= REVEAL) {
        revealed = true;
        overlay.style.pointerEvents = "none";
        callbacks.current.onReveal();
      }
      if (sunrise >= DONE) {
        delete page.dataset.splashLogo;
        scene?.release();
        finish();
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    const skip = () => {
      skipped = true;
    };
    skipRef.current = skip;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip();
    };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX - window.innerWidth / 2;
      pointer.ty = e.clientY - window.innerHeight / 2;
      if (pointer.power < 0.05) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      pointer.seen = performance.now();
    };
    window.addEventListener("keydown", onKeyDown);
    overlay.addEventListener("wheel", skip, { passive: true });
    overlay.addEventListener("pointermove", onPointerMove);

    if (!replay) page.dataset.splashLogo = "flying";
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      delete page.dataset.splashLogo;
      window.removeEventListener("keydown", onKeyDown);
      overlay.removeEventListener("wheel", skip);
      overlay.removeEventListener("pointermove", onPointerMove);
      scene?.dispose();
    };
  }, [replay]);

  if (gone) return null;

  const logoImage = {
    alt: "",
    width: 1354,
    height: 556,
    loading: "eager" as const,
    sizes: LOGO_SIZES,
    draggable: false,
    className: "absolute inset-0 h-full w-full opacity-0",
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      data-aaro-splash="true"
      data-closing={replay ? "" : undefined}
      aria-label="Aaro Foods opening animation"
      style={{ backgroundColor: replay ? "transparent" : undefined }}
      className="fixed inset-0 z-[90] flex touch-none items-center justify-center overflow-hidden bg-[#06301F] select-none"
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />

      {/* The first grain. Plain CSS, so it is already falling while the page loads. */}
      <div ref={seedRef} aria-hidden="true" className="splash-seed absolute">
        <span className="splash-seed-glow absolute top-1/2 left-1/2 -mt-20 -ml-20 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(244,196,98,0.55),rgba(214,163,66,0.16)_38%,transparent_68%)]" />
        <svg viewBox="-9 -36 18 36" className="relative h-9 w-[18px] rotate-[18deg]" fill="#F3CB74">
          <path d={KERNEL_PATH} />
        </svg>
      </div>

      <div
        ref={logoRef}
        className="pointer-events-none relative aspect-[1354/556] w-[min(720px,84vw,130vh)] will-change-transform"
      >
        <Image
          {...logoImage}
          ref={lightRef}
          src="/images/logo/aaro-logo-light.png"
          style={{ clipPath: "inset(0 0 16% 0)" }}
        />
        <Image {...logoImage} ref={taglineRef} src="/images/logo/aaro-logo-light.png" />
        <Image {...logoImage} ref={greenRef} src="/images/logo/aaro-logo-transparent.png" />
      </div>

      {/* Works before the page has finished loading too, through the small script in layout.tsx */}
      <button
        type="button"
        data-aaro-skip="true"
        onClick={() => skipRef.current()}
        aria-label="Skip opening animation"
        className="splash-skip absolute right-5 bottom-5 z-20 rounded-full border border-[#FAF5E9]/30 px-5 py-2.5 text-[13px] font-semibold text-[#FAF5E9]/85 transition-colors hover:border-[#E4B65A] hover:text-[#E4B65A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E4B65A] sm:right-8 sm:bottom-8"
      >
        Skip
      </button>
    </div>
  );
}

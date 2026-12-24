"use client";

import { RefObject, useEffect, useRef } from "react";
import { createProgram, FULL_SCREEN, FULL_SCREEN_VERTEX, loadPicture, loadTexture } from "@/lib/grains";
import { prefersReducedMotion } from "@/lib/gsap";
import { runScene } from "@/lib/liveScene";
import { clamp01, lerp, smoothstep } from "@/lib/math";
import { FIELD_FRAGMENT, HORIZON, SPECK_FRAGMENT, SPECK_VERTEX } from "./sunriseShaders";

/** In the order of their texture units. */
const PICTURES = [
  ["uClouds", "sunrise-clouds"],
  ["uDepth", "sunrise-depth"],
  ["uFarSky", "sunrise-far-sky"],
  ["uFarSun", "sunrise-far-sun"],
  ["uNearSky", "sunrise-near-sky"],
  ["uNearSun", "sunrise-near-sun"],
] as const;

const SPECKS = 70;
const BIRDS = 7;

/** Draws the wheat field live while the sun comes up. */
export function SunriseField({
  root,
  dawn,
}: {
  root: RefObject<HTMLDivElement | null>;
  /** 0 before sunrise, 1 with the sun up; written by scrolling. */
  dawn: RefObject<number>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = root.current;
    if (!canvas || !stage || prefersReducedMotion()) return;
    const pointer = { x: -9999, y: 0, near: 0, push: 0, inside: false };
    const onMove = (e: PointerEvent) => {
      const box = stage.getBoundingClientRect();
      const x = e.clientX - box.left;
      if (pointer.inside) {
        const push = pointer.push + (x - pointer.x) * 0.00026;
        pointer.push = Math.max(-0.035, Math.min(0.035, push));
      }
      Object.assign(pointer, { x, y: e.clientY - box.top, inside: true });
    };
    const onLeave = () => {
      pointer.inside = false;
    };
    stage.addEventListener("pointermove", onMove, { passive: true });
    stage.addEventListener("pointerleave", onLeave);

    const stop = runScene({
      canvas,
      root: stage,
      margin: "1400px 0px",
      maxPixels: 2_300_000,
      onLive: (live) => {
        canvas.style.opacity = live ? "1" : "0";
      },
      build: async (gl, pause) => {
        const field = createProgram(gl, FULL_SCREEN_VERTEX, FIELD_FRAGMENT);
        const specks = createProgram(gl, SPECK_VERTEX, SPECK_FRAGMENT);
        const pictures = await Promise.all(
          PICTURES.map(([, name]) => loadPicture(`/images/scenes/${name}.webp`))
        );
        const textures: (WebGLTexture | null)[] = [];
        for (const [unit, picture] of pictures.entries()) {
          await pause();
          textures.push(loadTexture(gl, unit, picture));
        }
        for (let i = 0; i < 4; i++) await pause();
        field.upload(FULL_SCREEN, [["aCorner", 2]]);
        await pause();
        specks.use();
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

        const box = { w: 1, h: 1, dpr: 1, horizon: 1 };
        const frame = new Float32Array(4);
        const at = new Float32Array(4);
        const seeds = Array.from({ length: SPECKS }, () => Array.from({ length: 4 }, Math.random));
        const flock = Array.from({ length: BIRDS }, (_, i) => ({
          back: Math.abs(i - 2) * 26 + Math.random() * 16,
          side: (i - 2) * 15 + Math.random() * 9,
          rate: 6.4 + Math.random() * 1.8,
          size: 13 + Math.random() * 5,
        }));
        let now = dawn.current;
        /** How high the sun ends up: behind the last word of the headline. */
        let sunTop = 0.365;

        return {
          layout: (w, h, dpr) => {
            // Wide screens fit the picture's width; tall ones let less of the field in.
            const high = Math.max((w * 1.06) / 2, h * 0.8);
            const horizon = Math.max(h * 0.6, h - high * (1 - HORIZON));
            Object.assign(box, { w, h, dpr, horizon });
            const narrow = clamp01((1 - w / (high * 2)) / 0.7);
            sunTop = lerp(0.365, 0.3, narrow);
            frame.set([high * 2, high, horizon, -0.225 * narrow]);
          },
          draw: (time, step) => {
            now = lerp(now, dawn.current, 1 - Math.exp(-step * 5));
            const { w, h, dpr, horizon } = box;
            pointer.near = lerp(pointer.near, pointer.inside ? 1 : 0, 1 - Math.exp(-step * 4));
            pointer.push *= Math.exp(-step * 1.9);
            const size = Math.max(Math.min(w * 0.62, h), h * 0.5);
            const sunX = w / 2;
            const sunY = lerp(horizon + size * 0.09, h * sunTop, smoothstep(now) * 0.55 + now * 0.45);

            for (const program of [field, specks]) {
              program.use();
              program.set("uRes", w, h);
              program.set("uDpr", dpr);
            }
            field.use();
            field.set("uTime", time);
            field.set("uDawn", now);
            field.set("uSun", sunX, sunY);
            field.setList("uFrame", frame);
            at.set([pointer.x, pointer.y, pointer.push, pointer.near]);
            field.setList("uPointer", at);
            PICTURES.forEach(([name], unit) => field.sample(name, unit));
            field.draw(gl.TRIANGLE_STRIP);

            /* Chaff floats up through the light; a few birds pass in front of the sun. */
            const list: number[] = [];
            for (const [a, b, c, d] of seeds) {
              const rise = (b + time * (0.008 + 0.02 * c)) % 1;
              const x = w * ((a + time * (0.006 + 0.012 * d) + 0.012 * Math.sin(time * 0.7 + b * 20)) % 1);
              const y = lerp(h * 1.02, horizon - h * 0.22, rise);
              const close = Math.exp((-Math.hypot(x - sunX, y - sunY) / size) * 1.1);
              list.push(
                x, y, 2 + 6 * d ** 3, 0, 0,
                now * (0.35 + 0.9 * close) * Math.min(1, rise * 5, (1 - rise) * 3) *
                  (0.55 + 0.45 * Math.sin(time * (0.8 + c) + a * 30))
              );
            }
            // They rise from the field beside the headline, fly off to the right and return later.
            const flown = ((time + 6) % 44) / 30;
            const near = lerp(0.55, 1.35, flown);
            for (const { back, side, rate, size: wide } of flock) {
              const glide = Math.sin(time * 0.6 + side) > 0.35 ? 0.25 : 1;
              list.push(
                lerp(w * 0.66, w * 1.16, flown) - back * near,
                lerp(horizon - h * 0.05, h * 0.2, flown ** 1.4) + side * near + Math.sin(time * 0.5 + back) * 3,
                wide * near, 1, Math.sin(time * rate + back) * 0.42 * glide + 0.12,
                flown < 1 ? 0.7 * smoothstep(now * 2.4) * smoothstep(flown * 9) : 0
              );
            }
            specks.use();
            specks.upload(new Float32Array(list), [["aAt", 3], ["aLook", 3]]);
            specks.draw(gl.POINTS);
          },
          dispose: () => {
            field.dispose();
            specks.dispose();
            textures.forEach((texture) => gl.deleteTexture(texture));
          },
        };
      },
    });
    return () => {
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      stop();
    };
  }, [root, dawn]);

  return (
    <canvas
      ref={canvasRef}
      width={1}
      height={1}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700"
    />
  );
}

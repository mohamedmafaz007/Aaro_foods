"use client";

import { RefObject, useEffect, useRef } from "react";
import {
  createProgram,
  FULL_SCREEN,
  FULL_SCREEN_VERTEX,
  getGl,
  loadPicture,
  loadTexture,
  releaseWhenGone,
} from "@/lib/grains";
import { prefersReducedMotion } from "@/lib/gsap";
import { LEAF_SHADOWS } from "@/lib/sunlight";
import {
  MOTE_FRAGMENT,
  MOTE_VERTEX,
  PACK_FRAGMENT,
  PACK_VERTEX,
  PACKS,
  ROOM,
  ROOM_FRAGMENT,
} from "./kitchenShaders";

export const COUNTER_PHOTO = "/images/backgrounds/kitchen-counter.webp";

/** The part of the day being shown; written by the scroll or by a tap, read every frame. */
export interface Daylight {
  /** 0 is early morning, 1 is dinner time. */
  day: number;
  /** How far along the counter the camera has moved, in widths of the room. */
  pan: number;
}

/**
 * Lights the kitchen counter live: sun through a window, a tree moving outside, and the
 * packs standing in that light. The packs are the page's own pictures, found by
 * [data-counter-pack], front to back order as they appear.
 */
export function KitchenLight({
  room,
  daylight,
  onLive,
}: {
  room: RefObject<HTMLDivElement | null>;
  daylight: RefObject<Daylight>;
  /** True once the scene is drawing the packs itself; false if it cannot. */
  onLive: (live: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onLiveRef = useRef(onLive);

  useEffect(() => {
    onLiveRef.current = onLive;
  }, [onLive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const root = room.current;
    if (!canvas || !root || prefersReducedMotion()) return;

    let cancelled = false;
    let stop = () => {};
    const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

    /* One piece per frame: this happens while the visitor is still scrolling toward it. */
    const start = async () => {
      const links = Array.from(root.querySelectorAll<HTMLElement>("[data-counter-pack]"));
      const images = links.map((link) => link.querySelector("img"));
      if (links.length !== PACKS) return;
      const [leaves, wall] = await Promise.all([
        loadPicture(LEAF_SHADOWS),
        loadPicture(COUNTER_PHOTO),
        ...images.map((image) => {
          if (!image) throw new Error("Pack picture missing");
          image.loading = "eager";
          return image.decode();
        }),
      ]);
      const gl = getGl(canvas);
      if (!gl || cancelled) return;
      await nextFrame();
      const scene = createProgram(gl, FULL_SCREEN_VERTEX, ROOM_FRAGMENT);
      const packs = createProgram(gl, PACK_VERTEX, PACK_FRAGMENT);
      const motes = createProgram(gl, MOTE_VERTEX, MOTE_FRAGMENT);
      await nextFrame();
      const textures = [loadTexture(gl, 0, leaves, true)];
      await nextFrame();
      textures.push(loadTexture(gl, 1, wall));
      for (const [i, image] of images.entries()) {
        await nextFrame();
        if (image && !cancelled) textures.push(loadTexture(gl, 2 + i, image));
      }
      // By now the graphics driver has had time to build all three.
      for (let i = 0; i < 8; i++) await nextFrame();
      scene.upload(FULL_SCREEN, [["aCorner", 2]]);
      await nextFrame();
      packs.upload(FULL_SCREEN, [["aCorner", 2]]);
      motes.upload(new Float32Array(90 * 4).map(Math.random), [["aRand", 4]]);
      const dispose = () => {
        [scene, packs, motes].forEach((program) => program.dispose());
        textures.forEach((texture) => gl.deleteTexture(texture));
        releaseWhenGone(gl, canvas);
      };
      if (cancelled) {
        dispose();
        return;
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      const box = { w: 1, h: 1, dpr: 1, wide: false };
      const photo = new Float32Array(4);
      const spots = new Float32Array(PACKS * 4);
      const drawn = new Float32Array(PACKS * 4);
      const one = new Float32Array(4);
      const lift = new Float32Array(8);
      const lifted = new Float32Array(8);
      let centres = [0, 0, 0];
      let time = 0;
      let last = 0;
      let raf = 0;
      let visible = false;

      const layout = () => {
        box.w = root.clientWidth;
        box.h = root.clientHeight;
        const wanted = Math.min(window.devicePixelRatio || 1, 2);
        box.dpr = Math.min(wanted, Math.sqrt(2_600_000 / (box.w * box.h)));
        canvas.width = Math.round(box.w * box.dpr);
        canvas.height = Math.round(box.h * box.dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        const high = Math.max(box.h, box.w / ROOM.aspect);
        photo.set([(box.w - high * ROOM.aspect) / 2, box.h - high, high * ROOM.aspect, high]);

        /* Where each pack stands, without the camera's movement. */
        const outer = root.getBoundingClientRect();
        const track = links[0].closest<HTMLElement>("[data-counter-track]");
        const moved = track ? new DOMMatrix(getComputedStyle(track).transform).m41 : 0;
        links.forEach((link, i) => {
          const image = images[i];
          if (!image) return;
          const r = link.getBoundingClientRect();
          const scale = Math.min(r.width / image.naturalWidth, r.height / image.naturalHeight);
          const w = image.naturalWidth * scale;
          const h = image.naturalHeight * scale;
          spots.set(
            [r.left - outer.left - moved + (r.width - w) / 2, r.bottom - outer.top - h, w, h],
            i * 4
          );
        });
        centres = [0, 1, 2].map((pair) => {
          const [a, b] = [pair * 8, pair * 8 + 4];
          return (
            (Math.min(spots[a], spots[b]) +
              Math.max(spots[a] + spots[a + 2], spots[b] + spots[b + 2])) / 2
          );
        });
        box.wide = centres[2] < box.w;
      };

      const draw = () => {
        const { day, pan } = daylight.current;
        const camera = box.wide ? 0 : pan * box.w;
        // The light waits a little at each pair, then moves on.
        const along = day * 2;
        const from = Math.min(1, Math.floor(along));
        const step = along - from;
        const eased = step * step * (3 - 2 * step);
        const sun =
          centres[from] + (centres[from + 1] - centres[from]) * (0.35 * step + 0.65 * eased);

        drawn.set(spots);
        for (let i = 0; i < PACKS; i++) {
          drawn[i * 4] -= camera;
          // Picked up a little under the pointer.
          const grow = 1 + 0.035 * lifted[i];
          const [w, h] = [drawn[i * 4 + 2], drawn[i * 4 + 3]];
          drawn[i * 4] -= (w * (grow - 1)) / 2;
          drawn[i * 4 + 1] -= h * (grow - 1) + 7 * lifted[i];
          drawn[i * 4 + 2] = w * grow;
          drawn[i * 4 + 3] = h * grow;
        }

        [scene, packs, motes].forEach((program) => {
          program.use();
          program.set("uRes", box.w, box.h);
          program.set("uDpr", box.dpr);
          program.set("uTime", time);
          program.set("uDay", day);
          program.set("uSun", sun - camera);
          program.set("uPan", camera);
          program.setList("uRoom", photo);
          program.sample("uLeaves", 0);
        });
        scene.use();
        scene.sample("uWall", 1);
        scene.setList("uPacks", drawn);
        scene.setList("uLift", lifted);
        scene.draw(gl.TRIANGLE_STRIP);
        packs.use();
        // Each pair is listed front pack first, so draw the one behind before it.
        for (const i of [1, 0, 3, 2, 5, 4]) {
          one.set(drawn.subarray(i * 4, i * 4 + 4));
          if (one[0] > box.w || one[0] + one[2] < 0) continue;
          packs.setList("uBox", one);
          packs.sample("uPicture", 2 + i);
          packs.draw(gl.TRIANGLE_STRIP);
        }
        motes.use();
        motes.draw(gl.POINTS);
      };

      const frame = (now: number) => {
        const step = last ? Math.min((now - last) / 1000, 0.034) : 0.016;
        last = now;
        time += step;
        for (let i = 0; i < PACKS; i++) {
          lifted[i] += (lift[i] - lifted[i]) * (1 - Math.exp(-step * 9));
        }
        draw();
        raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
      };
      const wake = () => {
        if (raf || !visible || document.hidden) return;
        last = 0;
        raf = requestAnimationFrame(frame);
      };
      const onLost = (e: Event) => {
        e.preventDefault();
        cancelAnimationFrame(raf);
        visible = false;
        stop();
        onLiveRef.current(false);
      };
      const hover = links.map((link, i) => {
        const up = () => (lift[i] = 1);
        const down = () => (lift[i] = 0);
        const pairs = [
          ["pointerenter", up],
          ["focus", up],
          ["pointerleave", down],
          ["blur", down],
        ] as const;
        pairs.forEach(([name, run]) => link.addEventListener(name, run));
        return () => pairs.forEach(([name, run]) => link.removeEventListener(name, run));
      });

      layout();
      draw();
      onLiveRef.current(true);
      const sizes = new ResizeObserver(() => {
        layout();
        draw();
      });
      sizes.observe(root);
      const views = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        wake();
      });
      views.observe(root);
      canvas.addEventListener("webglcontextlost", onLost);
      document.addEventListener("visibilitychange", wake);

      stop = () => {
        stop = () => {};
        cancelAnimationFrame(raf);
        sizes.disconnect();
        views.disconnect();
        hover.forEach((off) => off());
        canvas.removeEventListener("webglcontextlost", onLost);
        document.removeEventListener("visibilitychange", wake);
        dispose();
      };
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        start().catch(() => onLiveRef.current(false));
      },
      { rootMargin: "1200px 0px" }
    );
    near.observe(root);

    return () => {
      cancelled = true;
      near.disconnect();
      stop();
    };
  }, [room, daylight]);

  return (
    <canvas
      ref={canvasRef}
      width={1}
      height={1}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

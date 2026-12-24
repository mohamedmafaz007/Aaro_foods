"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { prefersReducedMotion } from "@/lib/gsap";
import {
  createProgram,
  getGl,
  GRAIN_FRAGMENT,
  LOGO_LAYOUT,
  LOGO_NAME_ASPECT,
  logoToGrains,
  releaseWhenGone,
} from "@/lib/grains";
import { FIELD_VERTEX, WORDMARK_VERTEX } from "./wordmarkShaders";

/** Height of the low hill the wheat stands on; matches the SVG below. */
const HILL = 34;

const FIELD_LAYOUT: [string, number][] = [
  ["aStalk", 4],
  ["aLook", 4],
  ["aColor", 3],
];

/** Wheat as points: short in the middle so the name stays clear, tall at both sides. */
function buildField(width: number): Float32Array {
  const out: number[] = [];
  const small = Math.min(1, 0.55 + width / 2600);
  const stalks = Math.round(Math.max(34, width / 11));
  for (let i = 0; i < stalks; i++) {
    const at = (i + Math.random()) / stalks;
    const side = Math.abs(at * 2 - 1);
    const x = at * width;
    const base = HILL * (1 - (at * 2 - 1) ** 2) - 3;
    const height = (34 + 176 * side ** 2.4) * (0.7 + Math.random() * 0.5) * small;
    const phase = Math.random();
    const far = Math.random();
    const light = 0.5 + 0.5 * far;
    const ear = Math.min(height * 0.5, 62 * small);
    const push = (h: number, off: number, rot: number, size: number, c: number[]) =>
      out.push(x, base, h, height, off, rot, size, phase, c[0] * light, c[1] * light, c[2] * light);

    for (let h = 0; h < height - 4; h += 1.7) push(h, 0, 0, 3, [0.5, 0.5, 0.22]);
    const step = 6.2 * small;
    for (let h = height - ear; h < height; h += step) {
      push(h, 3.4 * small, 0.5, 11 * small, [0.84, 0.64, 0.26]);
      push(h + step / 2, -3.4 * small, -0.5, 11 * small, [0.72, 0.51, 0.17]);
    }
    push(height + 3, 0, 0, 11 * small, [0.92, 0.74, 0.36]);
  }
  return new Float32Array(out);
}

/**
 * The brand name written in loose grains above a wheat field. The grains are carried up
 * out of the field when the footer arrives, wind runs through them, and the cursor parts them.
 */
export function GrainWordmark() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const image = imageRef.current;
    if (!root || !canvas || !image) return;

    const still = prefersReducedMotion();
    let cancelled = false;
    let stop = () => {};
    const showPlainLogo = () => {
      image.style.opacity = "1";
    };

    const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

    /* Set up one piece per frame: this happens while the visitor is still scrolling. */
    const start = async () => {
      const gl = getGl(canvas);
      if (!gl) return;
      const name = createProgram(gl, WORDMARK_VERTEX, GRAIN_FRAGMENT);
      await nextFrame();
      const field = createProgram(gl, FIELD_VERTEX, GRAIN_FRAGMENT);
      await nextFrame();
      const firstField = buildField(root.clientWidth);
      await nextFrame();
      if (cancelled) {
        name.dispose();
        field.dispose();
        return;
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);

      const box = { w: 1, h: 1, dpr: 1, logo: 1, top: 0, size: 3, ready: false };
      const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, power: 0, over: false };
      const pulse = { x: 0, y: 0, age: 9 };
      let time = still ? 60 : 0;
      let visible = false;
      let raf = 0;
      let last = 0;

      const layout = () => {
        const w = root.clientWidth;
        const h = root.clientHeight;
        if (w === box.w && h === box.h) return;
        const widthChanged = w !== box.w;
        box.w = w;
        box.h = h;
        box.dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * box.dpr);
        canvas.height = Math.round(h * box.dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        box.logo = image.offsetWidth;
        box.top = image.offsetTop;
        if (widthChanged) {
          const count = Math.min(15000, Math.max(4200, box.logo * 13.5));
          name.upload(logoToGrains(image, count), LOGO_LAYOUT);
          field.upload(box.ready ? buildField(w) : firstField, FIELD_LAYOUT);
          box.ready = true;
          box.size = Math.max(2.7, (box.logo / Math.sqrt(count)) * 0.62);
        }
        if (still) draw();
      };

      const draw = () => {
        gl.clear(gl.COLOR_BUFFER_BIT);
        [name, field].forEach((program) => {
          program.use();
          program.set("uRes", box.w, box.h);
          program.set("uDpr", box.dpr);
          program.set("uTime", time);
          program.set("uPointer", pointer.x, pointer.y, pointer.power);
          if (program === name) {
            program.set("uLogo", box.logo, box.top);
            program.set("uSize", box.size);
            program.set("uPulse", pulse.x, pulse.y, pulse.age);
          }
          program.draw(gl.POINTS);
        });
      };

      const frame = (now: number) => {
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
        last = now;
        time += dt;
        pulse.age += dt;
        pointer.x += (pointer.tx - pointer.x) * 0.14;
        pointer.y += (pointer.ty - pointer.y) * 0.14;
        pointer.power += ((pointer.over ? 1 : 0) - pointer.power) * 0.08;
        draw();
        raf = requestAnimationFrame(frame);
      };

      const place = (e: PointerEvent) => {
        const rect = root.getBoundingClientRect();
        pointer.tx = e.clientX - rect.left;
        pointer.ty = e.clientY - rect.top;
        if (pointer.power < 0.03) {
          pointer.x = pointer.tx;
          pointer.y = pointer.ty;
        }
      };
      const onMove = (e: PointerEvent) => {
        place(e);
        pointer.over = true;
      };
      const onLeave = () => {
        pointer.over = false;
      };
      const onClick = (e: MouseEvent) => {
        const rect = root.getBoundingClientRect();
        pulse.x = e.clientX - rect.left;
        pulse.y = e.clientY - rect.top;
        pulse.age = 0;
      };

      layout();
      const sizes = new ResizeObserver(layout);
      sizes.observe(root);
      image.style.opacity = "0";
      canvas.addEventListener("webglcontextlost", showPlainLogo);

      if (still) {
        stop = () => {
          sizes.disconnect();
          name.dispose();
          field.dispose();
        };
        return;
      }

      const views = new IntersectionObserver(
        ([entry]) => {
          if (entry.intersectionRatio >= 0.22 && !visible) {
            visible = true;
            last = 0;
            raf = requestAnimationFrame(frame);
          } else if (!entry.isIntersecting && visible) {
            // Out of sight: stop drawing, and be ready to grow again next time.
            visible = false;
            cancelAnimationFrame(raf);
            time = 0;
            gl.clear(gl.COLOR_BUFFER_BIT);
          }
        },
        { threshold: [0, 0.22] }
      );
      views.observe(root);
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
      root.addEventListener("pointercancel", onLeave);
      root.addEventListener("click", onClick);

      stop = () => {
        cancelAnimationFrame(raf);
        sizes.disconnect();
        views.disconnect();
        root.removeEventListener("pointermove", onMove);
        root.removeEventListener("pointerleave", onLeave);
        root.removeEventListener("pointercancel", onLeave);
        root.removeEventListener("click", onClick);
        name.dispose();
        field.dispose();
        releaseWhenGone(gl, canvas);
      };
    };

    // Set up shortly before the footer is reached, not while the page is opening.
    const arming = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        arming.disconnect();
        image.loading = "eager";
        image
          .decode()
          .then(() => (cancelled ? undefined : start()))
          .catch(() => {
            /* The plain logo picture stays in place. */
          });
      },
      { rootMargin: "900px 0px" }
    );
    arming.observe(root);

    return () => {
      cancelled = true;
      arming.disconnect();
      canvas.removeEventListener("webglcontextlost", showPlainLogo);
      stop();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="relative flex h-[calc(min(86vw,1080px)*0.3323+100px)] justify-center overflow-hidden select-none lg:h-[calc(min(86vw,1080px)*0.3323+126px)]"
    >
      <div className="absolute inset-x-0 bottom-0 h-full bg-[radial-gradient(ellipse_46%_70%_at_50%_100%,rgba(214,163,66,0.2),transparent)]" />
      {/* Cropped to the name; the tagline is written out beside it in the footer */}
      <Image
        ref={imageRef}
        src="/images/logo/aaro-logo-light.png"
        alt=""
        width={1354}
        height={556}
        sizes="(min-width: 1256px) 1080px, 86vw"
        style={{ clipPath: `inset(0 0 ${100 - (LOGO_NAME_ASPECT / (556 / 1354)) * 100}% 0)` }}
        className="absolute top-2 h-auto w-[min(86vw,1080px)]"
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <svg
        viewBox="0 0 100 34"
        preserveAspectRatio="none"
        className="absolute inset-x-0 -bottom-px h-[35px] w-full fill-[#031C11]"
      >
        <path d="M0 34Q50 -34 100 34Z" />
      </svg>
    </div>
  );
}

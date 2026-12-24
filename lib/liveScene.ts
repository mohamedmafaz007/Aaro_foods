import { getGl, releaseWhenGone } from "./grains";

/** A picture that is drawn live. Sizes are in CSS pixels. */
export interface Scene {
  layout: (width: number, height: number, dpr: number) => void;
  draw: (time: number, step: number) => void;
  dispose: () => void;
}

interface SceneOptions {
  canvas: HTMLCanvasElement;
  /** The element the canvas covers. */
  root: HTMLElement;
  /** Makes the scene. Await `pause` between heavy pieces, so scrolling never waits for them. */
  build: (gl: WebGLRenderingContext, pause: () => Promise<void>) => Promise<Scene>;
  /** True once the scene is on screen; false if it cannot be shown. */
  onLive: (live: boolean) => void;
  /** How long before it is seen the scene is made ready. */
  margin?: string;
  /** Most pixels to draw, so large sharp screens stay smooth. */
  maxPixels?: number;
}

/** Frames to judge the speed by, and the milliseconds a frame may take on average. */
const SAMPLE = 45;
const SLOW = 24;

/** Sets a scene up shortly before it is seen and draws it only while it is on screen. */
export function runScene({
  canvas,
  root,
  build,
  onLive,
  margin = "1200px 0px",
  maxPixels = 2_600_000,
}: SceneOptions) {
  let cancelled = false;
  let stop = () => {};
  const pause = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  const start = async () => {
    const gl = getGl(canvas);
    if (!gl) throw new Error("WebGL unavailable");
    const scene = await build(gl, pause);
    const dispose = () => {
      scene.dispose();
      releaseWhenGone(gl, canvas);
    };
    if (cancelled) {
      dispose();
      return;
    }

    let time = 0;
    let last = 0;
    let raf = 0;
    let visible = false;

    /* On a device that cannot keep up, the scene is drawn a little coarser. */
    let quality = 1;
    let coarser = true;
    let before = { quality: 1, mean: Infinity };
    let watched = { frames: 0, time: 0 };
    const watch = (gap: number) => {
      if (!coarser) return;
      watched.frames++;
      watched.time += gap;
      if (watched.frames < SAMPLE) return;
      const mean = watched.time / SAMPLE;
      watched = { frames: 0, time: 0 };
      if (mean < SLOW) return;
      if (quality < 1 && mean > before.mean * 0.92) {
        // Fewer pixels did not help, so something else sets the pace: go back to sharp.
        quality = before.quality;
        coarser = false;
      } else {
        before = { quality, mean };
        quality *= 0.78;
        coarser = quality > 0.55;
      }
      layout();
    };

    const layout = () => {
      const width = root.clientWidth;
      const height = root.clientHeight;
      const sharp = Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(maxPixels / Math.max(1, width * height))
      );
      // Never coarser than one dot for each CSS pixel, unless the screen itself is.
      const dpr = Math.max(sharp * quality, Math.min(sharp, 1));
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      scene.layout(width, height, dpr);
      scene.draw(time, 0);
    };
    const frame = (now: number) => {
      if (last) watch(now - last);
      const step = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      time += step;
      scene.draw(time, step);
      raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      if (raf || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const sizes = new ResizeObserver(layout);
    const views = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
      onLive(false);
    };

    stop = () => {
      stop = () => {};
      visible = false;
      cancelAnimationFrame(raf);
      sizes.disconnect();
      views.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      document.removeEventListener("visibilitychange", wake);
      dispose();
    };

    layout();
    onLive(true);
    sizes.observe(root);
    views.observe(root);
    canvas.addEventListener("webglcontextlost", onLost);
    document.addEventListener("visibilitychange", wake);
  };

  const near = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      start().catch(() => {
        if (!cancelled) onLive(false);
      });
    },
    { rootMargin: margin }
  );
  near.observe(root);

  return () => {
    cancelled = true;
    near.disconnect();
    stop();
  };
}

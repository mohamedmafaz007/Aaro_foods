export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
/** Wraps v into [-size / 2, size / 2). */
export const wrapCentered = (v: number, size: number) =>
  ((((v + size / 2) % size) + size) % size) - size / 2;

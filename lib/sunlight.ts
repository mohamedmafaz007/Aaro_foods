/** Sun through a window with a tree outside it, shared by the kitchen and product scenes. */
export const LEAF_SHADOWS = "/images/backgrounds/leaf-shadows.webp";

/** Lengths are measured against the height of the wall. */
export const SUNLIGHT = `
uniform sampler2D uLeaves;

/* How much sun gets past the leaves, 0 to 1. Two branches move at their own pace. */
float pastLeaves(vec2 p, float t) {
  vec2 sway = vec2(sin(t * 0.7) * 0.008 + sin(t * 1.9 + p.y * 3.0) * 0.003, cos(t * 0.53) * 0.006);
  float close = texture2D(uLeaves, p * 0.8 + sway).r;
  float far = texture2D(uLeaves, p * 0.55 + sway * 1.9 + 0.37).g;
  return 1.0 - min(1.0, close * 0.62 + far * 0.55);
}
float band(float d, float reach, float soft) {
  return smoothstep(reach + soft, reach - soft, abs(d));
}`;

/** Panes of light: a window two wide and two high. Works in vertex shaders too. */
export const WINDOW_PANES = `
float panes(vec2 q, vec2 reach, float soft) {
  float whole = smoothstep(reach.x + soft, reach.x - soft, abs(q.x))
    * smoothstep(reach.y + soft, reach.y - soft, abs(q.y));
  float bars = smoothstep(0.004, 0.012 + soft * 0.7, abs(q.x)) * smoothstep(0.004, 0.012 + soft * 0.7, abs(q.y + reach.y * 0.12));
  return whole * mix(0.35, 1.0, bars);
}`;

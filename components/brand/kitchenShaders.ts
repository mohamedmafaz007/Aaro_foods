import { SUNLIGHT, WINDOW_PANES } from "@/lib/sunlight";

/** Where things are in the photo of the room, as fractions of its height. */
export const ROOM = { aspect: 16 / 9, joint: 0.808, edge: 0.919, stand: 0.884 };
export const PACKS = 6;

/**
 * Sunlight entering a room, in CSS pixels from the top left.
 * uRoom: left, top, width and height of the photo. uDay runs from 0, early morning, to
 * 1, dinner time. uSun is where the window's light falls, across.
 */
const LIGHT = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uDay;
uniform float uSun;
uniform float uPan;
uniform vec4 uRoom;
float lean() { return mix(0.66, -0.66, uDay); }
vec3 between(vec3 a, vec3 b, vec3 c) {
  return mix(mix(a, b, smoothstep(0.0, 0.5, uDay)), c, smoothstep(0.5, 1.0, uDay));
}
vec3 skylight() { return between(vec3(0.83, 0.86, 0.91), vec3(0.94, 0.93, 0.9), vec3(0.95, 0.81, 0.64)); }
vec3 sunshine() { return between(vec3(0.4, 0.3, 0.13), vec3(0.3, 0.27, 0.19), vec3(0.32, 0.15, 0.01)); }
/* The lamp over the counter, switched on for dinner. */
vec3 lamp(vec2 p) {
  vec2 q = (p - vec2(uSun, uRoom.y + uRoom.w * 0.3)) / uRoom.w;
  return vec3(0.25, 0.15, 0.035) * smoothstep(0.62, 0.95, uDay) * exp(-dot(q * vec2(1.5, 1.2), q * vec2(1.5, 1.2)) * 2.2);
}`;

const SUN = `${LIGHT}
${SUNLIGHT}
${WINDOW_PANES}
/* How much sun reaches a point on the wall. */
float sunAt(vec2 p) {
  vec2 q = (p - vec2(uSun, uRoom.y + uRoom.w * 0.46)) / uRoom.w;
  vec2 w = vec2(q.x + q.y * lean(), q.y + q.x * lean() * 0.22);
  float tree = pastLeaves(vec2((p.x + uPan) / uRoom.w + q.y * lean(), q.y) * 0.95 + vec2(uDay * 0.35, 0.1), uTime);
  return panes(w, vec2(0.3, 0.37), 0.016 + 0.012 * abs(lean())) * tree;
}`;

export const ROOM_FRAGMENT = `${SUN}
uniform sampler2D uWall;
uniform vec4 uPacks[${PACKS}];
uniform vec4 uLift[2];
float inside(float d, float reach, float soft) { return smoothstep(reach + soft, reach - soft, abs(d)); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, 0.0) / uDpr;
  p.y = uRes.y - gl_FragCoord.y / uDpr;
  float H = uRoom.w;
  vec2 uv = (p + vec2(uPan, 0.0) - uRoom.xy) / uRoom.zw;
  uv.x = abs(mod(uv.x + 1.0, 2.0) - 1.0);
  vec3 stuff = texture2D(uWall, uv).rgb;

  float joint = uRoom.y + H * ${ROOM.joint};
  float depth = clamp((p.y - joint) / (H * ${(ROOM.edge - ROOM.joint).toFixed(3)}), 0.0, 1.0);
  float stand = ${((ROOM.stand - ROOM.joint) / (ROOM.edge - ROOM.joint)).toFixed(3)};
  bool wall = p.y < joint;

  /* The same beam carries on over the counter toward the room. */
  float sun = sunAt(wall ? p : vec2(p.x + depth * lean() * 0.2 * H, joint + depth * 0.13 * H));
  float slide = -lean() * 0.17 * H;
  float shadow = 0.0;
  float near = 0.0;
  for (int i = 0; i < ${PACKS}; i++) {
    vec4 k = uPacks[i];
    float lift = i < 4 ? uLift[0][i] : uLift[1][i - 4];
    float mid = k.x + k.z * 0.5;
    float reach = k.z * 0.475;
    float foot = k.y + k.w;
    if (wall) {
      vec2 c = vec2(mid + slide, k.y + k.w * 0.5 + 0.035 * H);
      shadow = max(shadow, inside(p.x - c.x, reach, 0.013 * H) * inside(p.y - c.y, k.w * 0.48, 0.013 * H));
      near = max(near, 0.2 * inside(p.x - mid, reach, 0.05 * H) * inside(p.y - k.y - k.w * 0.55, k.w * 0.48, 0.05 * H));
    } else {
      float back = clamp((stand - depth) / stand, 0.0, 1.0);
      shadow = max(shadow, inside(p.x - mid - slide * back, reach, (0.004 + 0.009 * back) * H) * smoothstep(-0.02, 0.05, stand - depth));
      float d = (p.y - ${ROOM.stand} * H - uRoom.y) / H;
      near = max(near, inside(p.x - mid, reach * 0.985, 0.006 * H) * (0.62 * exp(-pow(d / 0.0055, 2.0)) + 0.3 * exp(-pow(d / 0.02, 2.0))) * (1.0 - 0.6 * lift));
    }
  }
  sun *= 1.0 - shadow * 0.93;
  vec3 glow = sunshine() * 0.28 * exp(-pow((p.x - uSun) / (0.62 * H), 2.0));
  vec3 light = skylight() + glow + sunshine() * sun * (wall ? 1.0 : 1.12) + lamp(p) * (wall ? 1.0 : 0.8);
  light *= 1.0 - near;
  /* The room closes in a little at the front edge of the counter. */
  light *= 1.0 - 0.2 * smoothstep(${ROOM.edge.toFixed(3)}, 1.0, uv.y);
  gl_FragColor = vec4(min(stuff * light * 1.03, 1.0), 1.0);
}`;

export const PACK_VERTEX = `
attribute vec2 aCorner;
uniform vec2 uRes;
uniform vec4 uBox;
varying vec2 vUv;
varying vec2 vAt;
void main() {
  vUv = aCorner * 0.5 + 0.5;
  vAt = uBox.xy + vUv * uBox.zw;
  gl_Position = vec4(vAt.x / uRes.x * 2.0 - 1.0, 1.0 - vAt.y / uRes.y * 2.0, 0.0, 1.0);
}`;

/** A pack in the same light as the wall: shaded by the same leaves, warmed by the same sun. */
export const PACK_FRAGMENT = `${SUN}
uniform sampler2D uPicture;
varying vec2 vUv;
varying vec2 vAt;
void main() {
  vec4 print = texture2D(uPicture, vUv);
  if (print.a < 0.01) discard;
  float sun = sunAt(vAt + vec2(lean() * 0.12 * uRoom.w, 0.05 * uRoom.w));
  /* The pouch bulges: the side toward the window catches more. */
  float side = (vUv.x - 0.5) * lean();
  vec3 light = skylight() * 0.98 + sunshine() * (0.12 + 0.72 * sun) + lamp(vAt) * 0.55;
  light *= 1.0 + 0.16 * side - 0.1 * smoothstep(0.88, 1.0, vUv.y);
  gl_FragColor = vec4(min(print.rgb * light, print.a), print.a);
}`;

/** Dust that only shows where it crosses the sunbeam. */
export const MOTE_VERTEX = `${LIGHT}
${WINDOW_PANES}
attribute vec4 aRand;
varying float vAlpha;
void main() {
  float t = uTime * (0.012 + 0.018 * aRand.z);
  vec2 q = vec2((aRand.x - 0.5) * 1.1 + 0.03 * sin(uTime * 0.21 + aRand.w * 20.0), 0.5 - fract(aRand.y - t));
  vec2 pos = vec2(uSun, uRoom.y + uRoom.w * 0.42) + q * uRoom.w * vec2(1.0, 0.9);
  float lit = panes(vec2(q.x + q.y * lean(), q.y), vec2(0.32, 0.4), 0.06);
  vAlpha = lit * (0.25 + 0.75 * aRand.w) * (0.6 + 0.4 * sin(uTime * (0.6 + aRand.x) + aRand.y * 30.0));
  gl_PointSize = (1.2 + 2.6 * aRand.w * aRand.w) * uDpr;
  gl_Position = vec4(pos.x / uRes.x * 2.0 - 1.0, 1.0 - pos.y / uRes.y * 2.0, 0.0, 1.0);
}`;

export const MOTE_FRAGMENT = `
precision highp float;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float a = vAlpha * 0.85 * smoothstep(1.0, 0.2, length(p));
  gl_FragColor = vec4(vec3(1.0, 0.97, 0.88) * a, a);
}`;

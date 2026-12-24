import { SUNLIGHT, WINDOW_PANES } from "@/lib/sunlight";

/* Seconds from the moment the page can be seen. */
export const FALL = 0.5;
export const FILL_END = 1.75;
export const SHED = 1.95;
export const SHED_END = 3.05;
export const DONE = 4.2;

/**
 * Shared by every part of the scene, in CSS pixels from the top left.
 * uPack: left, top, width, height of the pack. It stands on the floor at its lower edge.
 */
const SCENE = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform vec4 uPack[1];
uniform vec3 uFlour;
/* How far out the heap may spread before it meets the words, in pack widths. */
uniform float uReach;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1130));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float ramp(float from, float to) { return clamp((uTime - from) / (to - from), 0.0, 1.0); }
float middle() { return uPack[0].x + uPack[0].z * 0.5; }
float ground() { return uPack[0].y + uPack[0].w; }

/* Height of the powder that hides the pack, as a fraction of the pack, at u across it. */
float filled(float u) {
  float f = ramp(${FALL.toFixed(2)}, ${FILL_END.toFixed(2)});
  f = f * f * (3.0 - 2.0 * f);
  return f * 1.16 + 0.16 * sin(f * 3.1416) * (exp(-pow((u - 0.5) * 3.4, 2.0)) - 0.35);
}
/* How far down the powder has slid off, from the top, at u across. Runs in little streams. */
float shedLine(float u) {
  float s = ramp(${SHED.toFixed(2)}, ${SHED_END.toFixed(2)});
  float streams = noise(vec2(u * 9.0, 3.0)) * 0.6 + noise(vec2(u * 31.0, 8.0)) * 0.4;
  return s * s * 0.35 + s * 1.05 - 0.34 * streams * (1.0 - s * 0.4) - 0.02;
}
/* How much of the heap has landed, from 0 to 1. */
float settle() {
  return ramp(${(FALL + 0.1).toFixed(2)}, ${FILL_END.toFixed(2)}) * 0.62 + ramp(${SHED.toFixed(2)}, ${(SHED_END + 0.3).toFixed(2)}) * 0.38;
}
/* Height in pixels of the heap that stays on the floor. */
float heap(float x) {
  float d = abs(x - middle()) / uPack[0].z;
  float h = (exp(-pow(d / 0.6, 2.2)) * 0.3 + 0.02 * noise(vec2(x * 0.02, 1.0)) * exp(-d)) * smoothstep(uReach, uReach * 0.55, d);
  return uPack[0].w * h * sqrt(settle());
}`;

/**
 * public/images/scenes/flour-heap.webp: the heap above, the drift before the pack below.
 * 1000 of its original dots are as wide as the pack; it was 2000 by 620 of them.
 */
const HEAP_PICTURE = `
uniform sampler2D uHeap;
const float HEAP_GROUND = 0.308;
const float HEAP_END = 0.6935;
const float DRIFT_GROUND = 0.438;
/* The picture at x on the page and \`down\` pack widths below the picture's upper edge.
   Towards both ends it thins out to nothing around the line \`rest\`. */
vec4 heapPicture(float x, float down, float rest, float from, float to) {
  float u = (x - middle()) / uPack[0].z / (uReach > 0.89 ? 2.0 : 2.0 * uReach) + 0.5;
  float end = min(u, 1.0 - u);
  float v = (rest + (down - rest) / max(0.02, sqrt(smoothstep(0.02, 0.3, end)))) / 0.62;
  if (end <= 0.02 || v <= from + 0.002 || v >= to - 0.002) return vec4(0.0);
  return texture2D(uHeap, vec2(u, v)) * smoothstep(0.024, 0.04, end);
}`;

/** Sunlight on the wall, the stream of flour, and the heap behind the pack. */
export const BACK_FRAGMENT = `${SCENE}
${HEAP_PICTURE}
${SUNLIGHT}
${WINDOW_PANES}
uniform vec3 uGlow;
/* Left, top, right and bottom of the words: the light is kept low there. */
uniform vec4 uWords[1];
void main() {
  vec2 p = vec2(gl_FragCoord.x, 0.0) / uDpr;
  p.y = uRes.y - gl_FragCoord.y / uDpr;
  float unit = uPack[0].w * 1.7;
  vec2 q = (p - vec2(middle(), ground() - uPack[0].w * 0.72)) / unit;

  /* The window's light leans across the wall; it only adds, so the colour beneath stays. */
  vec2 w = vec2(q.x + q.y * 0.55, q.y);
  float sun = panes(w, vec2(0.52, 0.5), 0.03) * pastLeaves(q * 0.9 + 0.2, uTime);
  float floorLine = smoothstep(-0.002, 0.002, (p.y - ground() + uPack[0].w * 0.1) / unit);
  float air = exp(-dot(q, q) * 1.3);
  vec3 light = uGlow * (0.34 * sun * (1.0 - floorLine * 0.35) + 0.3 * air);
  vec4 box = uWords[0];
  float soft = uPack[0].z * 0.16;
  float words = smoothstep(box.x - soft, box.x + soft * 0.15, p.x) * smoothstep(box.y - soft, box.y + soft * 0.15, p.y)
    * smoothstep(box.z + soft * 3.0, box.z, p.x) * smoothstep(box.w + soft * 2.0, box.w, p.y);
  light *= 1.0 - 0.84 * words;
  /* The floor catches a little more light than the wall and darkens under the pack. */
  light += uGlow * 0.1 * floorLine * (1.0 - words) * exp(-q.x * q.x * 1.6);
  float under = exp(-pow((p.x - middle()) / (uPack[0].z * 0.72), 2.0) - pow((p.y - ground() - 4.0) / (uPack[0].w * 0.055), 2.0));
  vec4 color = vec4(light, 0.0);
  color = color * (1.0 - under * 0.62) + vec4(0.0, 0.0, 0.0, under * 0.62);

  /* The stream: thin where it starts, streaked as it speeds up. */
  float on = ramp(0.0, 0.32) * (1.0 - ramp(${(FILL_END - 0.45).toFixed(2)}, ${(FILL_END - 0.05).toFixed(2)}));
  if (on > 0.0) {
    float top = ground() - max(filled(0.5) * uPack[0].w, 0.0);
    float front = pow(ramp(0.0, ${FALL.toFixed(2)}), 2.0) * top;
    float tail = pow(ramp(${(FILL_END - 0.5).toFixed(2)}, ${FILL_END.toFixed(2)}), 1.6) * top;
    float wide = uPack[0].z * (0.045 + 0.03 * p.y / uRes.y) * (1.0 + 0.16 * sin(p.y * 0.012 - uTime * 7.0));
    float dx = (p.x - middle() - sin(p.y * 0.006 + uTime * 3.0) * 5.0) / wide;
    float streak = 0.55 + 0.45 * noise(vec2(p.x * 0.42, p.y * 0.012 - uTime * 17.0));
    float a = exp(-dx * dx * 1.6) * streak * step(p.y, front) * step(tail, p.y);
    a *= smoothstep(0.0, 60.0, front - p.y + 20.0);
    color = color * (1.0 - a) + vec4(uFlour * (1.02 - 0.2 * dx), 1.0) * a;
  }

  /* The heap behind the pack, rising as the flour lands. */
  float grow = sqrt(settle());
  if (grow > 0.05) {
    float up = (ground() - p.y) / uPack[0].z / grow;
    vec4 flour = heapPicture(p.x, HEAP_GROUND - up, 0.35, 0.0, HEAP_END);
    flour.rgb = min(flour.rgb * uFlour * (1.1 + 0.14 * sun), vec3(flour.a));
    color = color * (1.0 - flour.a) + flour;
  }
  gl_FragColor = color;
}`;

export const PACK_VERTEX = `
attribute vec2 aCorner;
uniform vec2 uRes;
uniform vec4 uPack[1];
varying vec2 vUv;
void main() {
  vUv = aCorner * 0.5 + 0.5;
  vec2 p = uPack[0].xy + vUv * uPack[0].zw;
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;

/** The pack: first a figure of packed flour, then the flour slides off the print. */
export const PACK_FRAGMENT = `${SCENE}
${SUNLIGHT}
${WINDOW_PANES}
uniform sampler2D uPicture;
uniform vec2 uGloss;
varying vec2 vUv;
float bright(vec2 uv) { return dot(texture2D(uPicture, uv).rgb, vec3(0.33)); }
void main() {
  vec4 print = texture2D(uPicture, vUv);
  if (print.a < 0.004) discard;
  vec2 px = vUv * uPack[0].zw;
  float unit = uPack[0].w * 1.7;
  vec2 q = (uPack[0].xy + px - vec2(middle(), ground() - uPack[0].w * 0.72)) / unit;
  float sun = panes(vec2(q.x + q.y * 0.55, q.y), vec2(0.52, 0.5), 0.03) * pastLeaves(q * 0.9 + 0.2, uTime);

  float level = filled(vUv.x) - (1.0 - vUv.y) + (noise(px * 0.12) - 0.5) * 0.03;
  float there = smoothstep(0.0, 0.012, level);
  float gone = shedLine(vUv.x) - vUv.y + (noise(px * 0.2) - 0.5) * 0.03;
  float clean = smoothstep(0.0, 0.018, gone);

  /* Flour: the print shows through as a faint relief, like something buried in it. */
  vec2 e = vec2(2.6) / uPack[0].zw;
  float relief = bright(vUv - e) - bright(vUv + e);
  float lump = noise(px * 0.045) - noise((px + 5.0) * 0.045);
  float fine = noise(px * 0.5) - noise((px + 1.3) * 0.5);
  float rim = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.86, vUv.x) * smoothstep(0.0, 0.06, vUv.y);
  float lip = exp(-pow(gone * 26.0, 2.0)) + exp(-max(0.0, level) * 34.0);
  float shade = 0.7 + 0.18 * rim + 0.16 * sun - 0.16 * relief + 0.42 * lump + 0.2 * fine + 0.14 * lip;
  vec3 flour = uFlour * clamp(shade, 0.42, 1.14);

  /* The printed pouch, in the same light, with a gloss that follows the pointer. */
  vec3 pouch = print.rgb * (0.86 + 0.16 * sun);
  float g = vUv.x * 0.9 + vUv.y * 0.35 - uGloss.x;
  pouch += print.a * vec3(1.0, 0.96, 0.86) * (0.085 * exp(-g * g * 60.0) + 0.04 * exp(-pow(g - 0.22, 2.0) * 300.0)) * uGloss.y;
  /* A last film of powder, blown away. */
  float film = (1.0 - ramp(${SHED_END.toFixed(2)}, ${DONE.toFixed(2)})) * (0.12 + 0.3 * exp(-max(0.0, gone) * 9.0)) * noise(px * 0.3);
  pouch = mix(pouch, uFlour * print.a, film);

  vec3 color = mix(flour * print.a, pouch, clean);
  float a = print.a * max(there, clean);
  gl_FragColor = vec4(color * max(there, clean), a);
}`;

/** A low drift of flour across the foot of the pack, so it stands in the heap, not before it. */
export const FRONT_FRAGMENT = `${SCENE}
${HEAP_PICTURE}
void main() {
  vec2 p = vec2(gl_FragCoord.x, 0.0) / uDpr;
  p.y = uRes.y - gl_FragCoord.y / uDpr;
  float grow = ramp(${SHED.toFixed(2)}, ${(SHED_END + 0.2).toFixed(2)});
  if (grow < 0.04) discard;
  float up = (ground() - p.y) / uPack[0].z / grow;
  vec4 flour = heapPicture(p.x, DRIFT_GROUND - up, 0.52, HEAP_END, 1.0);
  float shadow = heapPicture(p.x - 0.008 * uPack[0].z, DRIFT_GROUND - up - 0.014, 0.52, HEAP_END, 1.0).a * 0.34;
  flour.rgb = min(flour.rgb * uFlour * 1.17, vec3(flour.a));
  gl_FragColor = flour + vec4(0.0, 0.0, 0.0, shadow * (1.0 - flour.a));
}`;

/**
 * Loose powder. aTarget.x picks the part each speck plays. Drawn once with uShadow at 1 for
 * the shadows of the whole grains, then with 0 for the specks themselves.
 */
export const SPECK_VERTEX = `${SCENE}
uniform float uShadow;
attribute vec2 aTarget;
attribute vec3 aColor;
attribute vec4 aRand;
varying vec4 vColor;
varying vec2 vRot;
varying float vGlow;
void main() {
  vec4 k = uPack[0];
  float fall = k.w * 4.6;
  vec2 pos = vec2(-99.0);
  float a = 0.0;
  float size = 1.6 + 2.2 * aRand.w * aRand.w;
  float rot = aRand.y * 6.2831 + uTime * 5.0 * (aRand.w - 0.5);
  vec3 color = uFlour * (0.86 + 0.2 * aRand.z);
  if (aTarget.x < 0.45) {
    /* Around the stream, on its way down. */
    float age = uTime - aRand.x * ${(FILL_END - 0.5).toFixed(2)};
    pos = vec2(middle() + (aRand.y - 0.5) * k.z * (0.1 + 0.34 * aRand.z * aRand.z), -12.0 + age * k.w * 0.5 + 0.5 * fall * age * age);
    float land = ground() - max(filled(pos.x / k.z - k.x / k.z) * k.w, heap(pos.x));
    a = age > 0.0 && pos.y < land ? 1.0 : 0.0;
  } else if (aTarget.x < 0.95) {
    /* Sliding off the print. */
    vec2 home = vec2(aRand.x, aTarget.y);
    float share = clamp((home.y + 0.3 * aRand.y) / 1.36, 0.0, 1.0);
    float age = uTime - mix(${SHED.toFixed(2)}, ${SHED_END.toFixed(2)}, share) - 0.05 * aRand.z;
    float side = home.x - 0.5;
    pos = k.xy + home * k.zw + vec2(side * 90.0 * age * (0.4 + aRand.w) + sin(aRand.y * 40.0 + age * 9.0) * 3.0, 0.5 * fall * 0.42 * age * age);
    a = age > 0.0 && pos.y < ground() - heap(pos.x) * 0.55 ? 0.95 : 0.0;
  } else if (aTarget.x < 0.98) {
    /* Whole grains that come to rest around the heap. */
    float spread = (aRand.x + aRand.y + aRand.z - 1.5) * min(0.86, uReach * 0.82);
    float x = middle() + spread * k.z;
    float near = aTarget.y * aTarget.y;
    float rest = ground() + k.w * (0.04 + 0.085 * near * (1.0 - spread * spread));
    float lands = ${(FALL + 0.35).toFixed(2)} + aRand.w * 1.2;
    float before = max(0.0, lands - uTime);
    float after = max(0.0, uTime - lands);
    pos = vec2(x, rest - 0.5 * fall * before * (before + 0.4) - abs(sin(after * 14.0)) * exp(-after * 7.0) * 16.0);
    a = pos.y > -20.0 ? 1.0 : 0.0;
    size = max(7.0, k.w * 0.024) * (0.75 + 0.5 * near + 0.2 * aRand.z);
    color = aColor * (0.8 + 0.24 * aRand.w) * (1.0 - uShadow);
    /* They come to rest on their side. */
    rot = 1.5708 + (aRand.y - 0.5) * 1.1 + before * 9.0 * (aRand.z - 0.5);
    float high = max(0.0, rest - pos.y);
    pos += uShadow * vec2(0.12 * size + high * 0.1, 0.17 * size + high);
    a *= 1.0 - uShadow * (0.58 + min(0.42, high / k.w));
  } else {
    /* Motes that keep turning in the sunlight afterwards. */
    float t = uTime * (0.02 + 0.03 * aRand.z) + aRand.y;
    pos = vec2(middle() + (aRand.x - 0.5) * k.z * 2.4 + sin(uTime * 0.3 + aRand.w * 9.0) * 22.0, ground() - fract(t) * k.w * 1.5);
    a = 0.6 * ramp(0.4, 1.6) * sin(fract(t) * 3.1416) * (0.55 + 0.45 * sin(uTime * 1.3 + aRand.x * 50.0));
    size = 1.5 + 1.6 * aRand.w;
    color = vec3(1.0, 0.94, 0.8);
  }
  if (uShadow > 0.5 && (aTarget.x < 0.95 || aTarget.x >= 0.98)) a = 0.0;
  gl_PointSize = size * uDpr;
  gl_Position = a > 0.0 ? vec4(pos.x / uRes.x * 2.0 - 1.0, 1.0 - pos.y / uRes.y * 2.0, 0.0, 1.0) : vec4(2.0, 2.0, 0.0, 1.0);
  vRot = vec2(cos(rot), sin(rot));
  vColor = vec4(color, a);
  vGlow = 0.0;
}`;

/** Clouds of dust that roll out where the flour lands. */
export const DUST_VERTEX = `${SCENE}
attribute vec2 aTarget;
attribute vec4 aRand;
varying float vAlpha;
void main() {
  vec4 k = uPack[0];
  bool late = aTarget.x > 0.5;
  float born = late ? mix(${(SHED + 0.35).toFixed(2)}, ${(SHED_END + 0.2).toFixed(2)}, aRand.x) : mix(${FALL.toFixed(2)}, ${FILL_END.toFixed(2)}, aRand.x);
  float life = 1.5 + 1.3 * aRand.y;
  float age = clamp((uTime - born) / life, 0.0, 1.0);
  float side = aTarget.y - 0.5;
  float out_ = 1.0 - pow(1.0 - age, 2.4);
  float high = late ? 0.0 : clamp(filled(0.5), 0.0, 1.0) * 0.5;
  vec2 pos = vec2(middle() + sign(side) * k.z * (0.12 + out_ * (0.3 + 0.55 * abs(side) * 2.0)), ground() - k.w * (0.05 + high + out_ * 0.26 * aRand.z));
  vAlpha = uTime > born ? 0.17 * smoothstep(0.0, 0.12, age) * pow(1.0 - age, 1.5) : 0.0;
  gl_PointSize = min(k.w * (0.3 + 0.62 * out_) * (0.6 + 0.7 * aRand.w) * uDpr, 900.0);
  gl_Position = vec4(pos.x / uRes.x * 2.0 - 1.0, 1.0 - pos.y / uRes.y * 2.0, 0.0, 1.0);
}`;

export const DUST_FRAGMENT = `
precision highp float;
uniform vec3 uFlour;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float a = vAlpha * pow(max(0.0, 1.0 - dot(p, p)), 1.6);
  gl_FragColor = vec4(uFlour * a, a);
}`;

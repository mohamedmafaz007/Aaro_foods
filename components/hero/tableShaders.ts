import { TABLE } from "@/lib/table";

export const PACKS = 5;

const n = (v: number) => (Number.isInteger(v) ? `${v}.0` : String(v));

/** The camera, in every shader. uPlate: left, top, width and height of the picture. */
const CAMERA = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform vec4 uPlate;
uniform float uCamera;
const float LENS = ${n(TABLE.lens)};
const float EYE = ${n(TABLE.eye)};
const float BACK = ${n(TABLE.back)};
const float CENTRE = ${n(TABLE.centre)};
const float HORIZON = ${n(TABLE.horizon)};
const float BOARD = ${n(TABLE.board.height)};`;

/** Field, table and board, with the shade of the packs worked out from where they stand. */
export const SCENE_FRAGMENT = `${CAMERA}
uniform sampler2D uField;
uniform sampler2D uTable;
uniform sampler2D uBoard;
uniform vec4 uCrop;
uniform float uPan;
uniform float uTurn;
/* Across, away, half the width and height in the air. */
uniform vec4 uPacks[${PACKS}];

float gusts(float x, float y) {
  return sin(x * 0.9 - uTime * 1.15 + y * 2.0) + 0.55 * sin(x * 2.3 - uTime * 1.9 + y * 5.0) + 0.3 * sin(x * 5.1 + uTime * 2.6);
}
/* How deep a point on the wood stands in the shade of the packs. The sun is behind them. */
float shade(vec2 at, float z) {
  float dark = 0.0;
  for (int i = 0; i < ${PACKS}; i++) {
    vec4 k = uPacks[i];
    float away = (k.y - at.y) / 0.966;
    float soft = 0.005 + 0.07 * max(away, 0.0);
    float across = abs(at.x + away * 0.259 - k.x);
    float up = z + away * 0.325 - BOARD - k.w;
    float hit = smoothstep(k.z + soft, k.z - soft, across)
      * smoothstep(${n(TABLE.pack.height)} + soft, ${n(TABLE.pack.height)} - soft, up)
      * smoothstep(-soft, soft, up + soft) * smoothstep(-0.012, 0.006, away);
    dark = max(dark, hit * 0.52);
    /* Dark line where the pack touches the board. */
    vec2 d = vec2(max(abs(at.x - k.x) - k.z * 0.86, 0.0), at.y - k.y);
    float touch = length(d * vec2(1.0, 0.8));
    dark = 1.0 - (1.0 - dark) * (1.0 - (0.62 * exp(-touch / 0.009) + 0.28 * exp(-touch / 0.034)) * exp(-k.w * 26.0));
  }
  return dark;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uRes.y - gl_FragCoord.y / uDpr);
  vec2 uv = (p - uPlate.xy) / uPlate.zw;
  float down = (p.y - uPlate.y) / uPlate.z - HORIZON;

  /* The wheat behind the table leans with the wind, most where it is nearest. */
  float near = clamp(down / 0.13, 0.0, 1.0);
  vec2 f = vec2(uv.x + uPan, uv.y);
  float wind = gusts(f.x * 13.0, uv.y * 3.0);
  f.x -= wind * 0.0042 * near;
  f.y += wind * wind * 0.0006 * near;
  vec3 color = texture2D(uField, vec2((f.x + 0.25) / 1.5, clamp(f.y, 0.002, 0.998))).rgb;
  color *= 1.0 + 0.07 * wind * near;
  color = mix(vec3(dot(color, vec3(0.3, 0.59, 0.11))), color, 1.0 + 0.3 * near);

  /* Morning light coming in from the top right, in slow broad beams. */
  vec2 sun = vec2(1.02, -0.12);
  vec2 ray = (uv - sun) * vec2(1.0, ${n(Number((1 / TABLE.aspect).toFixed(3)))});
  float angle = atan(ray.y, -ray.x);
  float beams = 0.5 + 0.5 * sin(angle * 17.0 + uTime * 0.11 + sin(angle * 31.0 - uTime * 0.07) * 1.3);
  float reach = exp(-length(ray) * 1.5);
  color *= mix(vec3(1.0), vec3(1.04, 0.985, 0.86), reach);
  color = 1.0 - (1.0 - clamp(color, 0.0, 1.0)) * (1.0 - vec3(1.0, 0.86, 0.6) * reach * (0.12 + 0.46 * beams * beams));

  if (uv.y >= uCrop.y) {
    float flatly = EYE * LENS / max(down, 0.02);
    vec2 on = vec2((uv.x - CENTRE) * flatly / LENS - uCamera, flatly - BACK);
    float raised = (EYE - BOARD) * LENS / max(down, 0.02);
    vec2 top = vec2((uv.x - CENTRE) * raised / LENS - uCamera, raised - BACK);
    float round_ = smoothstep(${n(TABLE.board.radius)} + 0.002, ${n(TABLE.board.radius)} - 0.001, length(top));
    float distance_ = mix(flatly, raised, round_);
    vec2 q = vec2(uv.x - LENS * uCamera / distance_, min(uv.y, 0.997));
    vec4 wood = texture2D(uTable, clamp((q - uCrop.xy) / uCrop.zw, 0.0, 1.0));
    float c = cos(uTurn);
    float s = sin(uTurn);
    vec2 grain = vec2(top.x * c - top.y * s, top.x * s + top.y * c) / 0.56 + 0.5;
    wood.rgb *= mix(vec3(1.0), pow(texture2D(uBoard, grain).rgb * 2.0, vec3(0.62)), round_);
    float dark = uv.y < 0.981 ? mix(shade(on, 0.0), shade(top, BOARD), round_) : 0.0;
    wood.rgb *= mix(vec3(1.0), vec3(0.42, 0.40, 0.44), dark);
    wood.rgb += vec3(1.0, 0.74, 0.4) * wood.a * reach * 0.07 * beams;
    color = color * (1.0 - wood.a) + wood.rgb * wood.a;
  }
  /* A trace of noise keeps the wide soft sky free of steps. */
  color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) - 0.5) / 110.0;
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

export const PACK_VERTEX = `
attribute vec2 aCorner;
uniform vec2 uRes;
uniform vec4 uBox;
varying vec2 vUv;
void main() {
  vUv = aCorner * 0.5 + 0.5;
  vec2 at = uBox.xy + vUv * uBox.zw;
  gl_Position = vec4(at.x / uRes.x * 2.0 - 1.0, 1.0 - at.y / uRes.y * 2.0, 0.0, 1.0);
}`;

/** A pack with the sun behind it: a bright rim on the right, softer light on its face. */
export const PACK_FRAGMENT = `
precision highp float;
uniform sampler2D uPicture;
/* 0 is the front of the ring, 1 the back. */
uniform float uFar;
uniform float uTime;
varying vec2 vUv;
void main() {
  vec4 print = texture2D(uPicture, vUv);
  if (print.a < 0.01) discard;
  float open = 1.0 - texture2D(uPicture, vUv + vec2(0.017, -0.014)).a;
  float wide = 1.0 - texture2D(uPicture, vUv + vec2(0.05, -0.03)).a;
  vec3 color = print.rgb * vec3(1.0, 0.965, 0.9);
  color *= 0.88 + 0.12 * vUv.x + 0.05 * (1.0 - vUv.y);
  color *= 1.0 - 0.2 * smoothstep(0.86, 1.0, vUv.y);
  color += print.a * vec3(1.0, 0.88, 0.68) * (open * 0.15 + wide * 0.07);
  /* A slow glint travels over the foil. */
  float glint = vUv.x + vUv.y * 0.35 - fract(uTime * 0.085) * 4.2 + 1.2;
  color += print.a * vec3(1.0, 0.95, 0.82) * 0.16 * exp(-glint * glint * 120.0) * (1.0 - uFar);
  /* Morning air between the back of the ring and the front. */
  color = mix(color, vec3(0.93, 0.83, 0.66) * print.a, uFar * 0.34);
  gl_FragColor = vec4(min(color, vec3(print.a)), print.a);
}`;

/** Grains, or their shadows on the wood. */
export const GRAIN_VERTEX = `
attribute vec3 aAt;
attribute vec4 aCell;
attribute float aAlpha;
uniform vec2 uRes;
uniform float uDpr;
varying vec4 vCell;
varying float vAlpha;
void main() {
  vCell = aCell;
  vAlpha = aAlpha;
  gl_PointSize = aAt.z * uDpr;
  gl_Position = vec4(aAt.x / uRes.x * 2.0 - 1.0, 1.0 - aAt.y / uRes.y * 2.0, 0.0, 1.0);
}`;

export const GRAIN_FRAGMENT = `
precision highp float;
uniform sampler2D uSheet;
uniform vec2 uGrid;
uniform float uShadow;
varying vec4 vCell;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  if (uShadow > 0.5) {
    float a = vAlpha * smoothstep(1.0, 0.1, length(p * vec2(1.0, 2.4)));
    gl_FragColor = vec4(0.05 * a, 0.03 * a, 0.02 * a, a);
    return;
  }
  p = vec2(p.x * vCell.z - p.y * vCell.w, p.x * vCell.w + p.y * vCell.z);
  if (max(abs(p.x), abs(p.y)) > 0.97) discard;
  gl_FragColor = texture2D(uSheet, (vCell.xy + p * 0.5 + 0.5) / uGrid) * vAlpha;
}`;

/** Puffs of flour and the dust that floats in the light. */
export const PUFF_FRAGMENT = `
precision highp float;
uniform float uTime;
varying vec4 vCell;
varying float vAlpha;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float a = smoothstep(1.0, 0.0, length(p));
  /* Large puffs are cloudy, small specks are plain. */
  float cloud = noise(p * 1.7 + vCell.xy) * 0.65 + noise(p * 4.0 + vCell.yx) * 0.35;
  a *= mix(1.0, smoothstep(0.18, 0.85, cloud) * 1.25, vCell.z) * vAlpha;
  gl_FragColor = vec4(mix(vec3(1.0, 0.93, 0.74), vec3(1.0, 0.97, 0.91), vCell.z) * a, a);
}`;

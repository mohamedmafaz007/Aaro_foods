/** The horizon lies this far down the 2:1 picture; the wheat starts at TOP. */
export const HORIZON = 0.62;
export const TOP = 0.36;

const SHARED = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uDawn;
/* Sun: x, y in CSS pixels. */
uniform vec2 uSun;
/* Top and horizon of the sky, and the sun's own colour, as linear light. */
vec3 skyTop() { return mix(mix(vec3(0.13, 0.155, 0.30), vec3(0.40, 0.42, 0.58), smoothstep(0.0, 0.5, uDawn)), vec3(0.34, 0.60, 0.88), smoothstep(0.45, 1.0, uDawn)); }
vec3 skyLow() { return mix(mix(vec3(0.66, 0.26, 0.20), vec3(1.10, 0.56, 0.32), smoothstep(0.0, 0.5, uDawn)), vec3(1.36, 0.90, 0.44), smoothstep(0.45, 1.0, uDawn)); }
vec3 tone(vec3 c) {
  c *= 0.95;
  c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14);
  return pow(clamp(c, 0.0, 1.0), vec3(0.4545));
}`;

/** Sky, sun, two depths of wheat, mist and light, all in linear light until the last line. */
export const FIELD_FRAGMENT = `${SHARED}
/* Width and height of the picture on screen, horizon in CSS pixels, shift of the near wheat. */
uniform vec4 uFrame;
uniform vec4 uPointer;
uniform sampler2D uClouds;
uniform sampler2D uDepth;
uniform sampler2D uFarSky;
uniform sampler2D uFarSun;
uniform sampler2D uNearSky;
uniform sampler2D uNearSun;

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
/* Gusts roll over the field from left to right. */
float wind(float x, float y) {
  float gust = 0.55 + 0.45 * sin(x * 3.1 - uTime * 0.62 + y * 1.7);
  return gust * (sin(x * 7.0 - uTime * 1.35 + y * 4.0) + 0.45 * sin(x * 17.0 - uTime * 2.3 + y * 9.0) + 0.2 * sin(x * 41.0 + uTime * 3.7));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uRes.y - gl_FragCoord.y / uDpr);
  vec2 uv = vec2((p.x - uRes.x * 0.5) / uFrame.x + 0.5, (p.y - uFrame.z) / uFrame.y + ${HORIZON});
  float size = max(min(uRes.x * 0.62, uRes.y), uRes.y * 0.5);
  float r = length(p - uSun) / size;

  /* Sky and drifting cloud */
  float e = pow(clamp((uFrame.z - p.y) / uFrame.z, 0.0, 1.0), 0.72);
  float cloudHigh = max(uFrame.z / 0.62, uRes.x * 0.56);
  vec2 cu = vec2((p.x - uRes.x * 0.5) / (cloudHigh * 2.0) + 0.5, (p.y - uFrame.z) / cloudHigh + 0.62);
  cu.x += 0.03 * sin(uTime * 0.018) - (uDawn - 0.5) * 0.03;
  float cloud = texture2D(uClouds, clamp(cu / vec2(1.0, 0.66), 0.002, 0.998)).r * 2.0;
  vec3 sky = mix(skyLow(), skyTop(), e);
  vec3 color = sky * mix(mix(vec3(0.62, 0.50, 0.52), vec3(0.98, 0.80, 0.68), uDawn), vec3(1.0), smoothstep(0.25, 1.05, cloud)) * (0.42 + 0.58 * pow(cloud, 1.35));
  vec3 warm = mix(vec3(1.0, 0.36, 0.16), vec3(1.0, 0.68, 0.30), uDawn);
  color += warm * exp(-r * 3.3) * (0.42 + 0.75 * uDawn) * mix(1.0, cloud, 0.7);
  float disc = smoothstep(0.084, 0.060, r);
  color += (mix(vec3(1.0, 0.45, 0.16), vec3(1.0, 0.80, 0.40), uDawn) * (disc * 3.6 + exp(-r * 9.0) * 1.5)) * smoothstep(0.0, 0.12, uDawn);

  if (uv.y > ${TOP}) {
    vec3 ambient = mix(vec3(0.26, 0.25, 0.38), vec3(0.88, 0.74, 0.56), uDawn);
    vec3 light = mix(vec3(1.0, 0.42, 0.14), vec3(1.0, 0.74, 0.40), uDawn);
    float v = (uv.y - ${TOP}) / ${(1 - TOP).toFixed(2)};

    /* Far field: small waves that run towards the horizon */
    float fs = texture2D(uDepth, vec2(uv.x, v)).g;
    vec2 at = vec2(uv.x - wind(uv.x * 1.6, uv.y * 6.0) * 0.0016 * fs, v);
    at.y = clamp(at.y, 0.002, 0.998);
    float al = texture2D(uFarSky, vec2(at.x, 0.5 + at.y * 0.5)).g;
    vec3 wheat = lin(texture2D(uFarSky, vec2(at.x, min(at.y * 0.5, 0.498))).rgb) * ambient;
    float shimmer = 0.75 + 0.5 * noise(vec2(uv.x * 9.0 - uTime * 0.35, uv.y * 40.0));
    wheat += lin(texture2D(uFarSun, at).rgb) * light * 1.7 * uDawn * shimmer;
    float g = max(fs * fs, 0.008);
    float air = 1.0 - exp(-max(2.4 / g - 5.0, 0.0) / 62.0);
    vec3 mist = skyLow() * 0.78 + warm * exp(-abs(p.x - uSun.x) / size * 2.2) * 0.55 * uDawn;
    color = mix(color, mix(wheat, mist, air), al);

    /* Near ears bend with the wind and out of the pointer's way */
    float nx = uv.x + uFrame.w;
    vec4 d = texture2D(uDepth, vec2(nx, v));
    vec2 off = p - uPointer.xy;
    float part = exp(-dot(off, off) / 19000.0);
    float bend = wind(uv.x, 0.0) * 0.0075 + (off.x / 90.0) * part * uPointer.w * 0.014 + uPointer.z * exp(-dot(off, off) / 60000.0);
    vec2 q = vec2(nx - bend * d.r, v + abs(bend) * d.r * 0.5);
    q.y = clamp(q.y, 0.002, 0.998);
    float na = texture2D(uNearSky, vec2(q.x, 0.5 + q.y * 0.5)).g;
    vec3 ears = lin(texture2D(uNearSky, vec2(q.x, min(q.y * 0.5, 0.498))).rgb) * ambient;
    /* Sunlight touches the tips first and works its way down the stalks */
    float lit = smoothstep(1.02 - uDawn * 1.25, 1.32 - uDawn * 1.1, texture2D(uDepth, q).b + 0.22);
    ears += lin(texture2D(uNearSun, q).rgb) * light * 1.85 * uDawn * (0.25 + 0.75 * lit);
    color = mix(color, ears, na);
  }

  /* Ground mist that burns off as the sun climbs */
  float band = (p.y - uFrame.z - uRes.y * 0.012) / (uRes.y * 0.05);
  float haze = exp(-band * band) * (0.35 + 0.65 * noise(vec2(p.x / size * 3.0 - uTime * 0.05, p.y / size * 9.0)));
  color = mix(color, skyLow() * 0.95 + warm * 0.2 * uDawn, haze * mix(0.62, 0.28, uDawn));

  /* Beams and the glow that spills over everything near the sun */
  float angle = atan(p.y - uSun.y, p.x - uSun.x);
  float beams = noise(vec2(angle * 5.0 + uTime * 0.05, 1.0)) * noise(vec2(angle * 13.0 - uTime * 0.08, 7.0));
  float over = 1.0 - 0.68 * smoothstep(0.0, 0.1, (p.y - uFrame.z) / uRes.y);
  color += warm * beams * over * exp(-r * 1.5) * 0.95 * smoothstep(0.1, 0.6, uDawn);
  color += warm * over * exp(-r * 4.2) * 0.4 * uDawn;

  color = tone(color * mix(1.0, 0.84, uDawn));
  color += (hash(gl_FragCoord.xy) - 0.5) / 120.0;
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

/** One point for each speck of chaff or bird. aAt: x, y, size. aLook: kind, phase, alpha. */
export const SPECK_VERTEX = `
attribute vec3 aAt;
attribute vec3 aLook;
uniform vec2 uRes;
uniform float uDpr;
varying vec3 vLook;
void main() {
  vLook = aLook;
  gl_PointSize = aAt.z * uDpr;
  gl_Position = vec4(aAt.x / uRes.x * 2.0 - 1.0, 1.0 - aAt.y / uRes.y * 2.0, 0.0, 1.0);
}`;

export const SPECK_FRAGMENT = `
precision highp float;
varying vec3 vLook;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  if (vLook.x < 0.5) {
    float a = smoothstep(1.0, 0.0, length(p)) * vLook.z;
    gl_FragColor = vec4(vec3(1.0, 0.88, 0.62) * a, a * 0.25);
    return;
  }
  /* A bird: two curved wings that beat, and a small body. */
  float x = abs(p.x);
  float beat = vLook.y;
  float wing = -beat * 0.75 * sin(min(x * 1.9, 1.57)) + x * x * beat * 0.95 + 0.12;
  float thick = 0.13 * (1.0 - x) + 0.02;
  float a = smoothstep(thick + 0.07, thick, abs(p.y - wing)) * step(x, 0.96);
  a = max(a, smoothstep(0.2, 0.12, length((p - vec2(0.06, 0.13)) * vec2(0.62, 1.0))));
  a *= vLook.z;
  gl_FragColor = vec4(vec3(0.13, 0.09, 0.08) * a, a);
}`;

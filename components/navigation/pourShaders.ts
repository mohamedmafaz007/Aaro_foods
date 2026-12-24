/**
 * Two moving edges shared by the curtain and the grains, in CSS pixels from the top left.
 * front: the lower edge of the falling grain, ahead under the link that was clicked.
 * surface: the top of the grain as it drains away through the middle, like a mill hopper.
 */
const EDGES = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uFill;
uniform float uDrain;
uniform vec2 uFrom;
uniform float uSeed;
float lumps(float x) {
  return sin(x * 0.011 + uSeed) * 0.5 + sin(x * 0.027 + uSeed * 2.0) * 0.32 + sin(x * 0.061 + uSeed * 5.0) * 0.18;
}
float front(float x) {
  float span = uRes.y * 0.5;
  return uFill * (uRes.y + span + 90.0) - 45.0 - span * pow(abs(x - uFrom.x) / uRes.x, 0.8) + lumps(x) * 30.0;
}
float surface(float x) {
  float dip = uRes.y * 0.42;
  return uDrain * (uRes.y + dip + 110.0) - 55.0 - dip * abs(x / uRes.x * 2.0 - 1.0) + lumps(x + 300.0) * 26.0;
}`;

export const CURTAIN_VERTEX = `
attribute vec2 aCorner;
void main() { gl_Position = vec4(aCorner, 0.0, 1.0); }`;

export const CURTAIN_FRAGMENT = `${EDGES}
uniform vec3 uWall;
uniform vec3 uFleck;
uniform float uFlow;
uniform float uWide;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1130));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
/*
 * A heap of grains. Each cell holds one, thrown well off centre so no grid shows;
 * the highest grain covering this pixel wins. Returns its brightness, 0 in the gaps.
 */
float heap(vec2 p) {
  vec2 cell = floor(p);
  float best = -1.0;
  float light = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = cell + vec2(float(i), float(j));
      float h = hash(c);
      float k = hash(c + 57.0);
      vec2 f = p - c - vec2(h, k);
      float a = (h + k) * 6.2831;
      f = vec2(f.x * cos(a) + f.y * sin(a), f.y * cos(a) - f.x * sin(a));
      f.x /= uWide;
      float d = dot(f, f) * 1.5;
      float high = fract(h * 7.0 + k * 3.0) + 0.001;
      if (d < 1.0 && high > best) {
        best = high;
        light = (0.45 + 0.55 * high) * (1.0 - 0.55 * d * d) * (1.0 - 0.45 * f.x);
      }
    }
  }
  return light;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, 0.0) / uDpr;
  p.y = uRes.y - gl_FragCoord.y / uDpr;
  vec2 q = vec2(p.x, p.y - uFlow);
  float rough = (hash(floor(q / 6.0)) - 0.5) * 16.0;
  float below = front(p.x) + rough - p.y;
  float under = p.y - surface(p.x) + rough;
  float a = smoothstep(-1.0, 1.0, below) * (uDrain > 0.0 ? smoothstep(-1.0, 1.0, under) : 1.0);
  if (a <= 0.0) { gl_FragColor = vec4(0.0); return; }

  float light = heap(q / 13.0);
  vec3 col = uWall * (0.8 + 0.24 * light);
  col = mix(col, uFleck, 0.46 * smoothstep(0.4, 1.15, light));

  // Calm and a little darker behind the name, brighter where grain is on the move.
  vec2 c = (p - uRes * 0.5) / (uRes * vec2(0.62, 0.42));
  col = mix(col, uWall * 0.93, 0.7 * exp(-dot(c, c) * 0.8));
  col += uFleck * 0.26 * exp(-max(0.0, below) / 46.0);
  if (uDrain > 0.0) col += uFleck * 0.3 * exp(-max(0.0, under) / 40.0);
  gl_FragColor = vec4(min(col, 1.0) * a, a);
}`;

/** The name: grains leave the clicked link, fall, and fill the letters from the bottom up. */
export const NAME_VERTEX = `${EDGES}
attribute vec2 aTarget;
attribute vec3 aColor;
attribute vec4 aRand;
uniform float uTime;
uniform vec3 uWord;
uniform float uTall;
uniform float uSize;
varying vec4 vColor;
varying vec2 vRot;
varying float vGlow;
void main() {
  vec2 home = uWord.xy + aTarget * uWord.z;
  float low = clamp(aTarget.y / uTall, 0.0, 1.0);
  float lands = 0.52 + (1.0 - low) * 0.42 + aRand.x * 0.1;
  float s = clamp((uTime - lands + 0.5) / 0.5, 0.0, 1.0);
  vec2 start = vec2(uFrom.x + (aRand.y - 0.5) * 90.0, uFrom.y - aRand.z * 60.0);
  vec2 pos = vec2(mix(start.x, home.x, smoothstep(0.0, 1.0, s)), mix(start.y, home.y, s * s));
  float after = max(0.0, uTime - lands);
  pos.y -= abs(sin(after * 17.0)) * exp(-after * 9.0) * (4.0 + aRand.w * 16.0);

  // When the grain drains, the letters slide down with it toward the middle.
  float line = surface(home.x) + (aRand.w - 0.35) * 90.0;
  float gone = uDrain > 0.0 ? max(0.0, line - home.y) : 0.0;
  pos.y += gone;
  pos.x += (uRes.x * 0.5 - pos.x) * clamp(gone / uRes.y, 0.0, 1.0) * 0.45;

  float loose = max(1.0 - s, clamp(gone / 60.0, 0.0, 1.0));
  gl_PointSize = uSize * mix(1.0, 1.35, loose * aRand.z) * uDpr;
  gl_Position = vec4(pos.x / uRes.x * 2.0 - 1.0, 1.0 - pos.y / uRes.y * 2.0, 0.0, 1.0);
  float rot = aRand.y * 6.2831 + loose * 6.0 * (aRand.w - 0.5);
  vRot = vec2(cos(rot), sin(rot));
  // Crosses once while the letters stand, and again if the page needs longer to load.
  float shine = exp(-pow((aTarget.x - mod(max(0.0, uTime - 0.95), 1.9) * 3.0 + aTarget.y * 0.4) * 8.0, 2.0));
  vColor = vec4(aColor * (0.86 + 0.2 * aRand.x) + shine * 0.22, smoothstep(0.0, 0.06, s));
  vGlow = 0.0;
}`;

/** Loose grains that race ahead of the curtain and trail behind it when it drains. */
export const SPRAY_VERTEX = `${EDGES}
attribute vec2 aTarget;
attribute vec3 aColor;
attribute vec4 aRand;
uniform float uSize;
varying vec4 vColor;
varying vec2 vRot;
varying float vGlow;
void main() {
  float x = aTarget.x * uRes.x;
  float far = aRand.x * aRand.x;
  float y = uDrain > 0.0
    ? surface(x) - far * 210.0 + 10.0
    : front(x) + far * (60.0 + 260.0 * uFill) - 10.0;
  x += (aRand.y - 0.5) * 50.0 * far;
  gl_PointSize = uSize * (0.7 + 0.8 * aRand.z) * uDpr;
  gl_Position = vec4(x / uRes.x * 2.0 - 1.0, 1.0 - y / uRes.y * 2.0, 0.0, 1.0);
  float rot = aRand.w * 6.2831 + (uFill + uDrain) * 9.0 * (aRand.y - 0.5);
  vRot = vec2(cos(rot), sin(rot));
  vColor = vec4(aColor, uDrain > 0.0 || uFill < 1.0 ? 1.0 - far * 0.35 : 0.0);
  vGlow = 0.0;
}`;

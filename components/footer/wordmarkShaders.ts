/** Positions are in CSS pixels from the top left of the scene. */

export const WORDMARK_VERTEX = `
precision highp float;
attribute vec2 aTarget;
attribute vec3 aColor;
attribute vec4 aRand;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform vec2 uLogo;
uniform float uSize;
uniform vec3 uPointer;
uniform vec3 uPulse;
varying vec4 vColor;
varying vec2 vRot;
varying float vGlow;

void main() {
  vec2 target = vec2((uRes.x - uLogo.x) * 0.5 + aTarget.x * uLogo.x, uLogo.y + aTarget.y * uLogo.x);

  // Lifted out of the field by the wind, first letter first.
  float u = clamp((uTime - 0.15 - aTarget.x * 0.95 - aRand.x * 0.45) / 1.5, 0.0, 1.0);
  float e = 1.0 - pow(1.0 - u, 4.0);
  vec2 from = vec2(target.x - uLogo.x * (0.12 + 0.3 * aRand.y), uRes.y - 12.0 - aRand.z * 40.0);
  vec2 pos = mix(from, target, e);
  float swirl = (1.0 - e) * u * 6.0;
  pos += vec2(cos(swirl * 2.0 + aRand.w * 6.28), sin(swirl * 2.6 + aRand.y * 6.28)) * swirl * (14.0 + 34.0 * aRand.z);

  // A gust crosses the name every few seconds.
  float gust = exp(-pow((aTarget.x + aTarget.y * 0.6 - (mod(uTime - 3.2, 6.5) * 0.62 - 0.25)) * 6.5, 2.0)) * step(3.2, uTime);
  pos += vec2(4.0 + 14.0 * aRand.x, -3.0 - 11.0 * aRand.z) * gust * uLogo.x / 1080.0;
  pos += vec2(sin(uTime * 1.3 + aRand.x * 6.28), cos(uTime * 1.1 + aRand.y * 6.28)) * 0.5;

  float reach = clamp(uLogo.x / 13.0, 34.0, 80.0);
  vec2 away = pos - uPointer.xy;
  float near = exp(-dot(away, away) / (reach * reach)) * uPointer.z;
  pos += normalize(away + 0.001) * near * reach * (0.45 + aRand.x * 0.65) + vec2(-away.y, away.x) * near * 0.35;

  // A click sends a ring outward.
  vec2 out2 = pos - uPulse.xy;
  float ring = exp(-pow((length(out2) - uPulse.z * 620.0) / 46.0, 2.0)) * exp(-uPulse.z * 1.7);
  pos += normalize(out2 + 0.001) * ring * (20.0 + aRand.y * 42.0);

  float loose = clamp((1.0 - e) + near + ring, 0.0, 1.0);
  gl_PointSize = uSize * mix(1.0, 1.7, loose * aRand.z) * uDpr;
  gl_Position = vec4(pos.x / uRes.x * 2.0 - 1.0, 1.0 - pos.y / uRes.y * 2.0, 0.0, 1.0);

  float rot = 0.5 + (aRand.y - 0.5) * 1.7 + loose * 5.0 * (aRand.w - 0.5) + gust * 1.2;
  vRot = vec2(cos(rot), sin(rot));
  vec3 gold = mix(vec3(0.80, 0.55, 0.19), vec3(0.98, 0.80, 0.42), aRand.w);
  vec3 col = aColor * vec3(0.98, 0.93, 0.83) * (0.85 + 0.16 * aRand.w);
  col = mix(col, gold, clamp(loose * 1.2 + gust * 0.85, 0.0, 1.0));
  vColor = vec4(col, smoothstep(0.0, 0.1, u));
  vGlow = 0.3 * loose;
}`;

export const FIELD_VERTEX = `
precision highp float;
attribute vec4 aStalk;
attribute vec4 aLook;
attribute vec3 aColor;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform vec3 uPointer;
varying vec4 vColor;
varying vec2 vRot;
varying float vGlow;

void main() {
  float at = aStalk.x / uRes.x;
  float phase = aLook.w;
  float grow = clamp((uTime - 0.1 - phase * 0.5 - abs(at - 0.5) * 0.5) / 1.5, 0.0, 1.0);
  grow = 1.0 - pow(1.0 - grow, 3.0);

  float up = aStalk.z / aStalk.w;
  float bend = up * up * aStalk.w;
  float gust = exp(-pow((at - (mod(uTime - 2.6, 6.5) * 0.62 - 0.25)) * 4.5, 2.0)) * step(2.6, uTime);
  float lean = 0.10 * sin(uTime * 1.15 + at * 9.0 + phase * 1.6) + 0.035 * sin(uTime * 2.7 + phase * 20.0) + 0.22 * gust;

  vec2 tip = vec2(aStalk.x, uRes.y - aStalk.y - aStalk.z);
  float dx = tip.x - uPointer.x;
  float dy = tip.y - uPointer.y;
  float near = exp(-(dx * dx) / 5200.0 - (dy * dy) / 16000.0) * uPointer.z;
  lean += sign(dx) * near * 0.6;

  float tilt = lean * up * 1.6;
  vec2 pos = vec2(aStalk.x + lean * bend, uRes.y - aStalk.y - aStalk.z * grow + abs(lean) * bend * 0.28);
  pos += vec2(cos(tilt), sin(tilt)) * aLook.x * grow;

  gl_PointSize = max(1.5, aLook.z * mix(0.3, 1.0, grow)) * uDpr;
  gl_Position = vec4(pos.x / uRes.x * 2.0 - 1.0, 1.0 - pos.y / uRes.y * 2.0, 0.0, 1.0);
  float rot = aLook.y + tilt;
  vRot = vec2(cos(rot), sin(rot));
  vColor = vec4(aColor * (0.72 + 0.35 * up + gust * 0.3), grow);
  vGlow = 0.0;
}`;

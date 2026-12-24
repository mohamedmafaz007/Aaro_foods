/** Full-screen quad: the dark room, the warm glow, and the sunrise that opens onto the page. */
export const SKY_VERTEX = `
attribute vec2 aCorner;
void main() { gl_Position = vec4(aCorner, 0.0, 1.0); }`;

export const SKY_FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uGlow;
uniform float uSun;
uniform float uHole;
void main() {
  vec2 p = gl_FragCoord.xy / uDpr - uRes * 0.5;
  float d = length(p);
  float span = length(uRes) * 0.5;

  vec3 col = mix(vec3(0.043, 0.216, 0.137), vec3(0.010, 0.090, 0.056), smoothstep(0.0, 1.0, d / span));
  float warm = exp(-dot(p, p) / (span * span * 0.16));
  // Mixed, not added: gold light added over green turns olive.
  col = mix(col, vec3(0.46, 0.27, 0.07), warm * warm * uGlow * 0.62);

  // Two rings of light run out from where the grain lands.
  if (uTime > 0.0) {
    float r1 = uTime * span * 0.95;
    float r2 = max(0.0, uTime - 0.16) * span * 0.8;
    float fade = exp(-uTime * 2.6);
    float rings = 0.62 * exp(-pow((d - r1) / 9.0, 2.0)) + 0.2 * exp(-pow((d - r1 + 16.0) / 34.0, 2.0)) + 0.34 * exp(-pow((d - r2) / 5.0, 2.0));
    col = mix(col, vec3(1.0, 0.78, 0.36), clamp(fade * rings, 0.0, 1.0));
    col += vec3(1.0, 0.80, 0.44) * exp(-uTime * 7.0) * exp(-d * d / 9000.0);
  }

  float ang = atan(p.y, p.x);
  float edge = d * (1.0 + 0.006 * sin(ang * 5.0 + uSun * 0.006) + 0.005 * sin(ang * 9.0 - uSun * 0.01));

  // Outside the sun: its light spilling into the dark. Inside: the sun itself.
  float spill = uSun > 0.5 ? exp(-max(0.0, edge - uSun) / 90.0) * 0.6 : 0.0;
  col = mix(col, vec3(0.93, 0.62, 0.22), spill);
  float q = clamp(edge / max(uSun, 1.0), 0.0, 1.0);
  vec3 sun = mix(vec3(0.992, 0.925, 0.735), vec3(0.935, 0.735, 0.340), q * q * q);
  col = mix(col, sun, uSun > 0.5 ? smoothstep(uSun + 1.5, uSun - 1.5, edge) : 0.0);

  float soft = 2.0 + uHole * 0.3;
  float a = uHole > 0.5 ? smoothstep(uHole - soft, uHole, edge) : 1.0;
  gl_FragColor = vec4(col * a, a);
}`;

/**
 * Every grain's whole journey, worked out on the graphics card:
 * burst from the centre, turn like a millstone, lock into the logo, ride out on the sunrise.
 */
export const MILL_VERTEX = `
precision highp float;
attribute vec2 aTarget;
attribute vec3 aColor;
attribute vec4 aRand;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uLogo;
uniform float uLogoHalf;
uniform float uDir;
uniform float uArms;
uniform float uTilt;
uniform float uSize;
uniform float uSun;
uniform float uFade;
uniform vec3 uPointer;
varying vec4 vColor;
varying vec2 vRot;
varying float vGlow;

void main() {
  vec2 target = vec2((aTarget.x - 0.5) * uLogo, aTarget.y * uLogo - uLogoHalf);

  float live = max(0.0, uTime - aRand.y * 0.3);
  float reach = 1.0 - exp(-live * 2.7);
  float lane = 0.16 + 0.84 * sqrt(aRand.z);
  float wide = min(uRes.x * 0.56, uRes.y * 0.95);
  float radius = wide * lane * reach;
  float arm = floor(aRand.x * uArms) / uArms * 6.2831;
  float ang = arm + (aRand.w - 0.5) * 1.5 - uDir * lane * 2.2 + uDir * live * (1.15 / (0.3 + lane));
  float depth = sin(ang);
  vec2 mill = vec2(cos(ang), depth * uTilt) * radius;
  mill.y += (aRand.w - 0.5) * 46.0 * reach - sin(min(live * 2.4, 3.1416)) * (30.0 + aRand.x * 150.0) * (1.0 - lane * 0.5);
  float roll = -0.16 * uDir;
  mill = vec2(mill.x * cos(roll) - mill.y * sin(roll), mill.x * sin(roll) + mill.y * cos(roll));

  // The name fills in from the first letter to the last.
  float u = clamp((uTime - 0.55 - aTarget.x * 0.6 - aRand.x * 0.22) / 0.85, 0.0, 1.0);
  float e = u < 0.5 ? 4.0 * u * u * u : 1.0 - pow(-2.0 * u + 2.0, 3.0) * 0.5;
  vec2 pos = mix(mill, target, e);
  pos += vec2(target.y - mill.y, mill.x - target.x) * sin(u * 3.1416) * 0.16 * uDir;

  // The cursor stirs the grains.
  vec2 away = pos - uPointer.xy;
  float near = exp(-dot(away, away) / 8500.0) * uPointer.z;
  pos += normalize(away + 0.001) * near * (34.0 + aRand.z * 50.0);

  // The sunrise sweeps them outward on its rim.
  float dist = length(pos);
  float swept = step(dist, uSun) * step(0.5, uSun);
  pos = mix(pos, pos / max(dist, 1.0) * uSun * (0.97 + aRand.w * aRand.w * 0.34), swept);

  float flying = 1.0 - e;
  float size = mix(uSize, 3.6 + (depth * 0.5 + 0.5) * 6.2 * (0.5 + aRand.x), max(flying, swept * 0.7));
  gl_PointSize = size * uDpr;
  gl_Position = vec4(pos.x / uRes.x * 2.0, -pos.y / uRes.y * 2.0, 0.0, 1.0);

  float rot = mix(ang * 1.4 + uTime * 3.0 * (aRand.y - 0.5), 0.5 + (aRand.y - 0.5) * 1.6, e);
  vRot = vec2(cos(rot), sin(rot));

  vec3 gold = mix(vec3(0.72, 0.47, 0.15), vec3(0.98, 0.82, 0.46), aRand.w * 0.6 + (depth * 0.5 + 0.5) * 0.4);
  vec3 col = mix(gold, aColor, e * (1.0 - swept));
  // A line of light passes through the finished name.
  float shine = exp(-pow((aTarget.x + aTarget.y * 0.5 - (uTime - 1.7) * 2.2) * 9.0, 2.0));
  col += vec3(0.7, 0.52, 0.22) * shine * e + near * 0.25;
  float alpha = smoothstep(0.0, 0.12, live) * mix(0.55 + 0.45 * (depth * 0.5 + 0.5), 1.0, e);
  vColor = vec4(col, alpha * uFade);
  vGlow = 0.55 * flying * (1.0 - swept);
}`;

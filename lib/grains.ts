/** Small WebGL helpers shared by the opening animation and the footer wordmark. */

/**
 * Draws one grain per point: a soft ellipse, lit from the upper left.
 * `width` is a GLSL expression from slim (0.3, rice) to round (1.0, millet).
 */
export const grainFragment = (width: string, uniforms = "") => `
precision mediump float;
${uniforms}
varying vec4 vColor;
varying vec2 vRot;
varying float vGlow;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  p = vec2(p.x * vRot.x + p.y * vRot.y, p.y * vRot.x - p.x * vRot.y);
  float d = length(vec2(p.x / ${width}, p.y));
  float a = smoothstep(1.0, 0.62, d) * vColor.a;
  vec3 c = vColor.rgb * (1.0 - 0.28 * p.x - 0.12 * p.y);
  gl_FragColor = vec4(c * a, a * (1.0 - vGlow));
}`;

export const GRAIN_FRAGMENT = grainFragment("0.56");

export function getGl(canvas: HTMLCanvasElement) {
  return canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
  });
}

export interface GrainProgram {
  use: () => void;
  set: (name: string, ...values: number[]) => void;
  /** Uploads interleaved floats; `layout` lists attribute names and sizes in order. */
  upload: (data: Float32Array, layout: [string, number][]) => void;
  draw: (mode: number) => void;
  dispose: () => void;
}

export function createProgram(
  gl: WebGLRenderingContext,
  vertex: string,
  fragment: string
): GrainProgram {
  const program = gl.createProgram();
  const shaders = ([
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const).map(([type, source]) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("WebGL shader unavailable");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(
      shaders.map((s) => gl.getShaderInfoLog(s)).join("\n") || "WebGL link failed"
    );
  }

  const buffer = gl.createBuffer();
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  let attributes: { at: number; size: number; offset: number }[] = [];
  let stride = 0;
  let count = 0;

  return {
    use: () => gl.useProgram(program),
    set: (name, ...v) => {
      if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name));
      const at = uniforms.get(name) ?? null;
      if (v.length === 1) gl.uniform1f(at, v[0]);
      else if (v.length === 2) gl.uniform2f(at, v[0], v[1]);
      else gl.uniform3f(at, v[0], v[1], v[2]);
    },
    upload: (data, layout) => {
      stride = layout.reduce((sum, [, size]) => sum + size, 0);
      count = data.length / stride;
      let offset = 0;
      attributes = layout.map(([name, size]) => {
        const entry = { at: gl.getAttribLocation(program, name), size, offset };
        offset += size;
        return entry;
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    },
    draw: (mode) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      attributes.forEach(({ at, size, offset }) => {
        if (at < 0) return;
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4);
      });
      gl.drawArrays(mode, 0, count);
      attributes.forEach(({ at }) => at >= 0 && gl.disableVertexAttribArray(at));
    },
    dispose: () => {
      gl.deleteBuffer(buffer);
      shaders.forEach((s) => gl.deleteShader(s));
      gl.deleteProgram(program);
    },
  };
}

/** The logo artwork is 1354 x 556; everything below this line is the small tagline. */
export const LOGO_ASPECT = 556 / 1354;
export const LOGO_NAME_ASPECT = 450 / 1354;

/** Shared by the opening and the menu bar so the browser downloads the logo once. */
export const LOGO_SIZES = "(min-width: 860px) 720px, 84vw";

export const LOGO_LAYOUT: [string, number][] = [
  ["aTarget", 2],
  ["aColor", 3],
  ["aRand", 4],
];

/**
 * Turns a drawing into about `count` evenly spread grains. Positions are fractions
 * of its width; each grain also gets its colour and four random numbers.
 * `aspect` is how much of the drawing's height to use, as a fraction of its width.
 */
function drawingToGrains(
  paint: (ctx: CanvasRenderingContext2D, width: number) => void,
  aspect: number,
  count: number
): Float32Array {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas unavailable");

  const read = (width: number) => {
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.floor(width * aspect));
    paint(ctx, canvas.width);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const found: number[] = [];
    for (let i = 3; i < data.length; i += 4) if (data[i] > 110) found.push(i - 3);
    return { data, found, width: canvas.width };
  };

  // One pixel becomes one grain, so pick the size that has the right number of pixels.
  const probe = read(300);
  const { data, found, width } = read(300 * Math.sqrt(count / Math.max(1, probe.found.length)));

  const out = new Float32Array(found.length * 9);
  found.forEach((i, n) => {
    const pixel = i / 4;
    const jitter = () => 0.5 + (Math.random() - 0.5) * 0.8;
    out.set(
      [
        ((pixel % width) + jitter()) / width,
        (Math.floor(pixel / width) + jitter()) / width,
        data[i] / 255,
        data[i + 1] / 255,
        data[i + 2] / 255,
        Math.random(),
        Math.random(),
        Math.random(),
        Math.random(),
      ],
      n * 9
    );
  });
  return out;
}

export function logoToGrains(image: HTMLImageElement, count: number): Float32Array {
  return drawingToGrains(
    (ctx, width) => {
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, 0, 0, width, width * LOGO_ASPECT);
    },
    LOGO_NAME_ASPECT,
    count
  );
}

/** Width and height of a word set in the heading font, per pixel of font size. */
export function measureWord(text: string) {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-cormorant");
  const font = (px: number) => `700 ${px}px ${family || "Georgia"}, serif`;
  ctx.font = font(200);
  const m = ctx.measureText(text);
  const pad = 6;
  return {
    font,
    left: (m.actualBoundingBoxLeft + pad) / 200,
    ascent: (m.actualBoundingBoxAscent + pad) / 200,
    width: (m.actualBoundingBoxLeft + m.actualBoundingBoxRight + pad * 2) / 200,
    height: (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + pad * 2) / 200,
  };
}

export function wordToGrains(
  text: string,
  size: ReturnType<typeof measureWord>,
  count: number
): Float32Array {
  return drawingToGrains(
    (ctx, width) => {
      const px = width / size.width;
      ctx.font = size.font(px);
      ctx.fillText(text, size.left * px, size.ascent * px);
    },
    size.height / size.width,
    count
  );
}

import { rgb } from "./looks";

/** How a grain is lit and shaped; lengths are measured against its half length. */
export interface GrainShape {
  color: string;
  wide: number;
  thick: number;
  /** The groove down one side: wheat has it, rice and millet do not. */
  crease: boolean;
}

export const TILTS = 6;
export const ROLLS = 8;
/** Pixels across one drawing of a grain. */
const CELL = 56;

/**
 * Draws a grain from every side: each row leans it further toward you, each column
 * turns it about its own length. Stepping through them makes a flat picture tumble.
 */
function drawRow(ctx: CanvasRenderingContext2D, shape: GrainShape, tilt: number) {
  const { color, wide, thick, crease } = shape;
  const image = ctx.createImageData(ROLLS * CELL, CELL);
  const [red, green, blue] = rgb(color);
  const [rx, ry, rz] = [1 / (wide * wide), 1, 1 / (wide * thick * (wide * thick))];
  const lean = (tilt / TILTS) * Math.PI * 0.5;
  const [cl, sl] = [Math.cos(lean), Math.sin(lean)];
  for (let roll = 0; roll < ROLLS; roll++) {
    const turn = (roll / ROLLS) * Math.PI * 2;
    const [ct, st] = [Math.cos(turn), Math.sin(turn)];
    /* Rows of the turn from screen space into the grain's own space. */
    const m = [
      [ct, st * sl, -st * cl],
      [0, cl, sl],
      [st, -ct * sl, ct * cl],
    ];
    for (let py = 0; py < CELL; py++) {
      for (let px = 0; px < CELL; px++) {
        const x = ((px + 0.5) / CELL) * 2.16 - 1.08;
        const y = ((py + 0.5) / CELL) * 2.16 - 1.08;
        // Where the line of sight through this pixel first meets the grain.
        const ox = m[0][0] * x + m[0][1] * y;
        const oy = m[1][0] * x + m[1][1] * y;
        const oz = m[2][0] * x + m[2][1] * y;
        const [dx, dy, dz] = [m[0][2], m[1][2], m[2][2]];
        const a = dx * dx * rx + dy * dy * ry + dz * dz * rz;
        const b = ox * dx * rx + oy * dy * ry + oz * dz * rz;
        const c = ox * ox * rx + oy * oy * ry + oz * oz * rz - 1;
        const inside = b * b - a * c;
        const edge = Math.min(1, Math.max(0, inside * 9 + 0.5));
        if (edge <= 0) continue;
        const depth = (-b + Math.sqrt(Math.max(0, inside))) / a;
        const [gx, gy, gz] = [ox + dx * depth, oy + dy * depth, oz + dz * depth];
        const [nx, ny, nz] = [gx * rx, gy * ry, gz * rz];
        const size = Math.hypot(nx, ny, nz) || 1;
        const sx = (m[0][0] * nx + m[1][0] * ny + m[2][0] * nz) / size;
        const sy = (m[0][1] * nx + m[1][1] * ny + m[2][1] * nz) / size;
        const sz = (m[0][2] * nx + m[1][2] * ny + m[2][2] * nz) / size;

        const lit = Math.max(0, -0.38 * sx - 0.52 * sy + 0.76 * sz);
        const shine = Math.max(0, -0.3 * sx - 0.42 * sy + 0.86 * sz) ** 22;
        let light = 0.5 + 0.62 * lit;
        if (crease) {
          const groove = Math.exp(-((gx / (wide * 0.13)) ** 2)) * (gz > 0 ? 1 : 0);
          light *= 1 - 0.42 * groove * (1 - gy * gy);
        }
        // The germ end is a touch darker, and fine lines run along the skin.
        light *= 1 - 0.16 * Math.max(0, gy - 0.55) * 2;
        light *= 1 + 0.035 * Math.sin((gx / wide) * 19 + gz * 9);

        const at = (py * ROLLS * CELL + roll * CELL + px) * 4;
        image.data[at] = Math.min(255, (red * light + shine * 0.24) * 255);
        image.data[at + 1] = Math.min(255, (green * light + shine * 0.22) * 255);
        image.data[at + 2] = Math.min(255, (blue * light + shine * 0.16) * 255);
        image.data[at + 3] = edge * 255;
      }
    }
  }
  ctx.putImageData(image, 0, tilt * CELL);
}

/** Out-of-focus copy for grains close to the eye: shrunk, then stretched back. */
function soften(sheet: HTMLCanvasElement) {
  const small = document.createElement("canvas");
  small.width = sheet.width / 8;
  small.height = sheet.height / 8;
  const soft = document.createElement("canvas");
  soft.width = sheet.width / 2;
  soft.height = sheet.height / 2;
  const [a, b] = [small.getContext("2d"), soft.getContext("2d")];
  if (!a || !b) return sheet;
  a.imageSmoothingQuality = "high";
  a.drawImage(sheet, 0, 0, small.width, small.height);
  b.imageSmoothingQuality = "high";
  b.drawImage(small, 0, 0, soft.width, soft.height);
  return soft;
}

export interface GrainSheet {
  sharp: HTMLCanvasElement;
  soft: HTMLCanvasElement;
}

const sheets = new Map<string, GrainSheet>();

/**
 * Yields after every row, so the drawing can be spread over many frames; the finished
 * sheet is the return value. A shape that was drawn before comes back at once.
 */
export function* drawGrainSheet(shape: GrainShape): Generator<void, GrainSheet> {
  const key = Object.values(shape).join();
  const known = sheets.get(key);
  if (known) return known;
  const sharp = document.createElement("canvas");
  sharp.width = ROLLS * CELL;
  sharp.height = TILTS * CELL;
  const ctx = sharp.getContext("2d");
  if (ctx) {
    for (let tilt = 0; tilt < TILTS; tilt++) {
      drawRow(ctx, shape, tilt);
      yield;
    }
  }
  const sheet = { sharp, soft: soften(sharp) };
  sheets.set(key, sheet);
  return sheet;
}

/** Paints one side of a grain, centred on the origin. */
export function paintGrain(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLCanvasElement,
  tilt: number,
  roll: number,
  size: number
) {
  // Leaning past upright shows the same sides again in reverse.
  const step = ((Math.floor(tilt) % (TILTS * 2)) + TILTS * 2) % (TILTS * 2);
  const row = step < TILTS ? step : TILTS * 2 - 1 - step;
  const column = ((Math.floor(roll) % ROLLS) + ROLLS) % ROLLS;
  const cell = sheet.width / ROLLS;
  ctx.drawImage(sheet, column * cell, row * cell, cell, cell, -size / 2, -size / 2, size, size);
}

/** A ripe ear of wheat, built from the same grains, with its long bristles. */
export function wheatEar(sheet: HTMLCanvasElement) {
  const canvas = document.createElement("canvas");
  canvas.width = 200;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  /* The stem bends a little; `at` runs from its foot (0) to the tip (1). */
  const stem = (at: number) => ({ x: 100 + 26 * at * at - 10, y: 410 - 300 * at });
  ctx.lineCap = "round";
  ctx.strokeStyle = "#C79A4A";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const p = stem(i / 20);
    ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();

  const PAIRS = 9;
  for (let i = PAIRS; i >= 0; i--) {
    const at = 0.38 + (i / PAIRS) * 0.62;
    const { x, y } = stem(at);
    const lean = 0.09 + at * 0.12;
    const size = 52 * (1 - 0.42 * Math.abs(i / PAIRS - 0.4) ** 1.3);
    for (const side of i === PAIRS ? [0] : [-1, 1]) {
      const angle = lean + side * 0.46;
      ctx.save();
      ctx.translate(x + side * 9, y);
      ctx.rotate(angle);
      ctx.strokeStyle = "rgba(222,184,104,0.8)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.6);
      ctx.quadraticCurveTo(side * -3, -size * 1.2, side * -12, -size * 0.6 - 74);
      ctx.stroke();
      ctx.translate(0, -size * 0.32);
      paintGrain(ctx, sheet, 0, side < 0 ? 1 : side > 0 ? 7 : 0, size);
      ctx.restore();
    }
  }
  return canvas;
}

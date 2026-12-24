import { ROLLS, TILTS } from "./grainSprites";
import { TABLE } from "./table";

/** A handful of one product's grain. */
export interface Handful {
  /** Which drawings of the sheet to use. */
  drawings: number[];
  /** Length of a grain, in metres. */
  length: number;
}

interface Grain {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  angle: number;
  spin: number;
  /** How far from level it lies once at rest. */
  lean: number;
  tilt: number;
  tumble: number;
  roll: number;
  turn: number;
  drawing: number;
  length: number;
  wait: number;
  alpha: number;
  leaving: boolean;
  still: boolean;
}

interface Puff {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  size: number;
  age: number;
  life: number;
  seed: number;
}

const GRAVITY = 3.4;
const MOST = 260;
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Height of whatever is under a point: the round board, the table, or nothing. */
const ground = (x: number, y: number) =>
  Math.hypot(x, y) < TABLE.board.radius + 0.008
    ? TABLE.board.height
    : y < TABLE.edge
      ? -1
      : 0;

/** Grain that falls onto the table, bounces, comes to rest and turns with the board. */
export class GrainToss {
  private grains: Grain[] = [];
  private puffs: Puff[] = [];

  /** Drops a handful in front of the packs; what lies there from before makes way. */
  toss(handful: Handful, count: number) {
    for (const g of this.grains) g.leaving = true;
    for (let i = 0; i < count; i++) {
      const across = (Math.random() + Math.random() - 1) * 0.3;
      this.grains.push({
        x: across,
        y: between(-0.33, -0.2),
        z: between(0.34, 0.5),
        vx: between(-0.05, 0.05),
        vy: between(-0.05, 0.05),
        vz: between(-0.4, 0),
        angle: between(0, Math.PI * 2),
        spin: between(-9, 9),
        lean: between(-0.42, 0.42),
        tilt: between(0, TILTS * 2),
        tumble: between(-26, 26),
        roll: between(0, ROLLS),
        turn: between(-20, 20),
        drawing: handful.drawings[i % handful.drawings.length],
        length: handful.length * between(0.88, 1.12),
        wait: Math.random() ** 1.4 * 0.75,
        alpha: 1,
        leaving: false,
        still: false,
      });
    }
    if (this.grains.length > MOST) this.grains.splice(0, this.grains.length - MOST);
  }

  /** Flour jumps up around the foot of a pack that has just landed. */
  puff(x: number, y: number, strength: number) {
    for (let i = 0; i < 9; i++) {
      const side = (i / 8) * 2 - 1;
      this.puffs.push({
        x: x + side * 0.095,
        y: y - 0.012,
        z: TABLE.board.height + 0.012,
        vx: side * between(0.1, 0.26) * strength,
        vz: between(0.04, 0.13) * strength,
        size: between(0.05, 0.09) * (0.6 + 0.4 * strength),
        age: 0,
        life: between(1, 1.9),
        seed: Math.random() * 40,
      });
    }
  }

  /** `turned` is how far the board has moved since the last step, in radians. */
  step(dt: number, turned: number) {
    const [c, s] = [Math.cos(turned), Math.sin(turned)];
    for (const g of this.grains) {
      if (g.wait > 0) {
        g.wait -= dt;
        if (g.leaving) g.alpha = 0;
        continue;
      }
      if (g.leaving) g.alpha -= dt * 1.7;
      const floor = ground(g.x, g.y);
      if (floor > 0 && g.z < floor + 0.012 && turned) {
        [g.x, g.y] = [g.x * c - g.y * s, g.x * s + g.y * c];
      }
      if (g.still) continue;
      g.vz -= GRAVITY * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      g.angle += g.spin * dt;
      g.tilt += g.tumble * dt;
      g.roll += g.turn * dt;
      const under = ground(g.x, g.y) + g.length * 0.22;
      if (g.z > under || under < -0.5) continue;
      g.z = under;
      if (g.vz < -0.22) {
        // Each bounce loses most of its height and sends the grain off a little.
        g.vz *= -between(0.22, 0.42);
        g.vx = g.vx * 0.6 + between(-0.13, 0.13);
        g.vy = g.vy * 0.6 + between(-0.1, 0.1);
        g.tumble *= 0.6;
        g.spin *= 0.7;
      } else {
        g.vz = 0;
        const drag = Math.exp(-dt * 7);
        g.vx *= drag;
        g.vy *= drag;
        g.spin *= drag;
        g.turn *= drag;
        // It ends up lying on its side, close to level because we look along the table.
        // The drawings stand upright, so level is a quarter turn away.
        const level = (Math.round(g.angle / Math.PI - 0.5) + 0.5) * Math.PI + g.lean;
        g.angle += (level - g.angle) * (1 - Math.exp(-dt * 12));
        const lying = Math.round(g.tilt / (TILTS * 2)) * TILTS * 2;
        g.tilt += (lying - g.tilt) * (1 - Math.exp(-dt * 12));
        g.tumble = 0;
        if (Math.hypot(g.vx, g.vy) < 0.003) g.still = true;
      }
    }
    this.grains = this.grains.filter((g) => g.alpha > 0 && g.z > -0.4);
    for (const p of this.puffs) {
      p.age += dt;
      const slow = Math.exp(-dt * 2.2);
      p.vx *= slow;
      p.vz *= slow;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
    }
    this.puffs = this.puffs.filter((p) => p.age < p.life);
  }

  /** Eight numbers for each grain: x, y, size, column, row, cosine, sine, alpha. */
  drawn(
    place: (x: number, y: number, z: number) => [number, number, number],
    part: "shadows" | "behind" | "front"
  ) {
    const out: number[] = [];
    for (const g of this.grains) {
      if (g.wait > 0 || g.alpha <= 0) continue;
      if (part !== "shadows" && g.y > -TABLE.pack.ring !== (part === "behind")) continue;
      if (part === "shadows") {
        const floor = ground(g.x, g.y);
        if (floor < 0) continue;
        const up = Math.max(0, g.z - floor);
        // The sun is behind and to the right, so a falling grain's shadow comes in from the front.
        const [x, y, unit] = place(g.x - up * 0.8, g.y - up * 2.2, floor);
        if (g.y - up * 2.2 < TABLE.edge) continue;
        out.push(x - g.length * unit * 0.22, y + 1, g.length * unit * (1.7 + up * 9), 0, 0, 1, 0,
          Math.min(1, g.alpha) * 0.62 * Math.exp(-up * 16));
        continue;
      }
      const [x, y, unit] = place(g.x, g.y, g.z);
      const step = ((Math.floor(g.tilt) % (TILTS * 2)) + TILTS * 2) % (TILTS * 2);
      const row = step < TILTS ? step : TILTS * 2 - 1 - step;
      const column = ((Math.floor(g.roll) % ROLLS) + ROLLS) % ROLLS;
      out.push(x, y, g.length * unit * 1.5, column, g.drawing * TILTS + row,
        Math.cos(g.angle), Math.sin(g.angle), Math.min(1, g.alpha));
    }
    return new Float32Array(out);
  }

  drawnPuffs(place: (x: number, y: number, z: number) => [number, number, number]) {
    const out: number[] = [];
    for (const p of this.puffs) {
      const t = p.age / p.life;
      const [x, y, unit] = place(p.x, p.y, p.z);
      out.push(x, y, p.size * unit * (0.5 + 1.5 * Math.sqrt(t)), p.seed, p.seed * 0.7, 1, 0,
        0.75 * Math.min(1, t * 14) * (1 - t) ** 1.6);
    }
    return out;
  }
}

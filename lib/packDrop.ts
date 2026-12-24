import { lerp, smoothstep } from "@/lib/math";

/**
 * How a pack gets from the shelf to its card. The whole fall is worked out before it
 * starts and handed to the browser as keyframes, so it stays smooth while the page is busy.
 */

export interface DropStart {
  /** Offset of the pack's foot from where it will stand, in pixels. */
  x: number;
  y: number;
  /** Its size against the size it ends at. */
  scale: number;
  /** It stands on the shelf and has to jump off; otherwise it is falling already. */
  standing: boolean;
}

/** Pixels per second squared. Slower than real, so the eye can follow the pack. */
const GRAVITY = 2700;
const STEP = 1 / 60;
const CROUCH = 0.24;
const SETTLE = 0.85;

export interface Drop {
  frames: Keyframe[];
  /** Milliseconds. */
  duration: number;
  leavesAt: number;
  landsAt: number;
  /** How hard it lands: 1 is a fall of about a screen. */
  force: number;
}

export function packDrop({ x, y, scale, standing }: DropStart, side: 1 | -1): Drop {
  const height = Math.max(0, -y);
  const up = standing ? Math.sqrt(2 * GRAVITY * (26 + Math.abs(x) * 0.05)) : -700;
  const air = (up + Math.sqrt(up * up + 2 * GRAVITY * height)) / GRAVITY;
  const crouch = standing ? CROUCH : 0;
  const force = Math.min(1, (GRAVITY * air - up) / 1900);
  const back = standing ? -8 : -15;

  const at = (t: number) => {
    if (t < crouch) {
      // Leans away and sinks a little before it jumps.
      const u = t / crouch;
      const squash = 0.075 * Math.sin(Math.PI * u);
      return { x, y, near: scale, lean: back * side * smoothstep(u), tip: 0, squash };
    }
    const flown = t - crouch;
    if (flown < air) {
      const u = flown / air;
      const arc = Math.sin(Math.PI * u);
      return {
        x: x * (1 - u),
        y: -height - up * flown + (GRAVITY * flown * flown) / 2,
        near: lerp(scale, 1, u) + 0.07 * arc,
        lean: side * (lerp(back, 4, smoothstep(u)) + 13 * arc),
        // The top comes towards the eye, as when something heavy topples off a ledge.
        tip: -24 * arc,
        squash: -0.03 * arc,
      };
    }
    // A bag of flour hardly bounces: it sags, stretches back and rocks to rest.
    const rest = flown - air;
    return {
      x: 0,
      y: 0,
      near: 1,
      lean: side * 4 * Math.exp(-6 * rest) * Math.cos(13 * rest),
      tip: 0,
      squash: 0.17 * force * Math.exp(-8.5 * rest) * Math.sin(25 * rest),
    };
  };

  const total = crouch + air + SETTLE;
  const count = Math.round(total / STEP);
  const frames = Array.from({ length: count + 1 }, (_, i): Keyframe => {
    if (i === count) return { transform: toTransform({ x: 0, y: 0, near: 1, lean: 0, tip: 0, squash: 0 }) };
    return { transform: toTransform(at((i / count) * total)) };
  });
  return {
    frames,
    duration: total * 1000,
    leavesAt: crouch * 1000,
    landsAt: (crouch + air) * 1000,
    force,
  };
}

const toTransform = (p: { x: number; y: number; near: number; lean: number; tip: number; squash: number }) =>
  `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) perspective(900px) ` +
  `rotateX(${p.tip.toFixed(2)}deg) rotate(${p.lean.toFixed(2)}deg) ` +
  `scale(${(p.near * (1 + p.squash * 0.6)).toFixed(4)}, ${(p.near * (1 - p.squash)).toFixed(4)})`;

const between = (a: number, b: number) => a + Math.random() * (b - a);

export interface DustLook {
  flour: string;
  seeds: string[];
  /** Grain width against its length. */
  wide: number;
}

/** One soft puff of a colour, drawn once and then only copied. */
const puffs = new Map<string, HTMLCanvasElement>();
function puffOf(colour: string) {
  let sprite = puffs.get(colour);
  if (!sprite) {
    sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const pen = sprite.getContext("2d");
    if (pen) {
      const soft = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
      soft.addColorStop(0, colour);
      soft.addColorStop(0.45, `${colour}B0`);
      soft.addColorStop(1, `${colour}00`);
      pen.fillStyle = soft;
      pen.fillRect(0, 0, 64, 64);
    }
    puffs.set(colour, sprite);
  }
  return sprite;
}

/**
 * Flour jumps out from under a pack that has landed, and a few grains hop with it.
 * It is one small drawing that exists for a second, so a whole row can land at once.
 * Returns a function that ends it early.
 */
export function raiseDust(box: HTMLElement, look: DustLook, force: number, widest: number) {
  const reach = box.offsetWidth;
  const width = Math.min(reach * 1.9, widest);
  const [above, below] = [reach * 0.42, reach * 0.16];
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d");
  if (!pen || !reach) return () => {};
  const dots = Math.min(window.devicePixelRatio, 2);
  canvas.width = Math.round(width * dots);
  canvas.height = Math.round((above + below) * dots);
  Object.assign(canvas.style, {
    position: "absolute",
    left: `${(reach - width) / 2}px`,
    bottom: `${-below}px`,
    width: `${width}px`,
    height: `${above + below}px`,
    maxWidth: "none",
  });
  box.append(canvas);

  const strength = 0.6 + 0.4 * force;
  const puff = puffOf(look.flour);
  const clouds = Array.from({ length: 8 }, (_, i) => {
    const way = (i / 7) * 2 - 1;
    return {
      from: way * reach * 0.3,
      to: way * reach * between(0.5, 0.66) * strength,
      lift: reach * between(0.03, 0.12) * force,
      size: reach * between(0.24, 0.36),
      life: between(0.7, 1),
    };
  });
  const pull = reach * 8;
  const grains = Array.from({ length: 12 }, (_, i) => {
    const way = i % 2 ? 1 : -1;
    const jump = reach * between(1, 2.3) * strength;
    return {
      x: way * reach * between(0.18, 0.4),
      speed: way * reach * between(0.25, 0.95) * strength,
      jump,
      down: (2 * jump) / pull,
      turn: way * between(6, 18),
      length: reach * between(0.036, 0.052),
      colour: look.seeds[i % look.seeds.length],
    };
  });

  let ticket = 0;
  let began = 0;
  const draw = (now: number) => {
    began ||= now;
    const t = (now - began) / 1000;
    if (t > 1) {
      canvas.remove();
      return;
    }
    pen.setTransform(dots, 0, 0, dots, 0, 0);
    pen.clearRect(0, 0, width, above + below);
    pen.translate(width / 2, above);
    for (const c of clouds) {
      const u = t / c.life;
      if (u >= 1) continue;
      const out = 1 - (1 - u) ** 3;
      const size = c.size * lerp(0.4, 1.5, out);
      pen.globalAlpha = Math.min(1, u * 9) * (1 - u) ** 1.4;
      pen.drawImage(puff, lerp(c.from, c.to, out) - size / 2, -c.lift * out - size * 0.36, size, size * 0.72);
    }
    for (const g of grains) {
      const flown = Math.min(t, g.down);
      pen.globalAlpha = Math.min(1, (1 - t) * 5);
      pen.fillStyle = g.colour;
      pen.beginPath();
      pen.ellipse(
        g.x + g.speed * flown,
        -g.jump * flown + (pull * flown * flown) / 2,
        g.length / 2,
        (g.length * look.wide) / 2,
        (g.turn * flown) / g.down / 3,
        0,
        Math.PI * 2
      );
      pen.fill();
      pen.globalAlpha *= 0.3;
      pen.strokeStyle = "#3C2208";
      pen.lineWidth = 0.6;
      pen.stroke();
    }
    ticket = requestAnimationFrame(draw);
  };
  ticket = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(ticket);
    canvas.remove();
  };
}

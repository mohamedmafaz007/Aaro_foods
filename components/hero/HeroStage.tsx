"use client";

import { RefObject, useEffect, useRef } from "react";
import { HERO_STAPLES } from "@/data/products";
import { createProgram, FULL_SCREEN, FULL_SCREEN_VERTEX, loadPicture, loadTexture } from "@/lib/grains";
import { drawGrainSheet, ROLLS, TILTS } from "@/lib/grainSprites";
import { GrainToss, Handful } from "@/lib/grainToss";
import { prefersReducedMotion } from "@/lib/gsap";
import { runScene } from "@/lib/liveScene";
import { grainOf } from "@/lib/looks";
import { wrapCentered } from "@/lib/math";
import { packPlace, PICTURE_PER_PACK, TABLE } from "@/lib/table";
import {
  GRAIN_FRAGMENT,
  GRAIN_VERTEX,
  PACK_FRAGMENT,
  PACK_VERTEX,
  PACKS,
  PUFF_FRAGMENT,
  SCENE_FRAGMENT,
} from "./tableShaders";

export const HERO_SCENE = {
  field: "/images/scenes/hero-field.webp",
  table: "/images/scenes/hero-table.webp",
  tableSmall: "/images/scenes/hero-table-small.webp",
  board: "/images/scenes/hero-board.webp",
  /** The part of the picture the table covers: left, top, width, height. */
  crop: [0, 0.66, 1, 0.34],
  cropSmall: [0.47, 0.66, 0.47, 0.34],
};

/** What the ring of packs is doing; written by scrolling and by the opening, read every frame. */
export interface RingState {
  /** Which pack faces front, as a float. */
  pos: number;
  /** Height of each pack above the board, in metres. */
  lifts: number[];
  /** Counts the packs that have landed, so each landing raises flour once. */
  landed: number[];
}

/** Grain lengths in metres: rice, ragi, oats, wheat, chickpeas. */
const LENGTHS = [0.0072, 0.0042, 0.0092, 0.0066, 0.0086];

/** The picture at the width it will be drawn; shrunk by the graphics card it would shimmer. */
function atWidth(picture: HTMLImageElement, width: number) {
  if (width >= picture.naturalWidth) return picture;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round((width * picture.naturalHeight) / picture.naturalWidth);
  const ctx = canvas.getContext("2d");
  if (!ctx) return picture;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Draws the table by the wheat field live: wind, light, turning board, shadows, falling grain. */
export function HeroStage({
  root,
  slot,
  packs,
  table,
  ring,
  active,
  ready,
  onLive,
}: {
  root: RefObject<HTMLDivElement | null>;
  /** The box the front pack stands in. */
  slot: RefObject<HTMLDivElement | null>;
  packs: RefObject<(HTMLAnchorElement | null)[]>;
  table: RefObject<HTMLImageElement | null>;
  ring: RefObject<RingState>;
  active: number;
  /** True once the opening is over. */
  ready: boolean;
  onLive: (live: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tossRef = useRef(new GrainToss());
  const handfuls = useRef<Handful[]>([]);
  const onLiveRef = useRef(onLive);

  useEffect(() => {
    onLiveRef.current = onLive;
  }, [onLive]);

  /* Each pack brings its own grain with it. */
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      const handful = handfuls.current[active];
      if (handful) tossRef.current.toss(handful, 120);
    }, 160);
    return () => window.clearTimeout(timer);
  }, [active, ready]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = root.current;
    if (!canvas || !stage || prefersReducedMotion()) return;
    const toss = tossRef.current;
    const pointer = { x: 0, camera: 0 };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const stop = runScene({
      canvas,
      root: stage,
      margin: "700px 0px",
      onLive: (live) => onLiveRef.current(live),
      build: async (gl, pause) => {
        const image = table.current;
        const links = packs.current;
        const pictures = links.map((link) => link?.querySelector("img"));
        if (!image) throw new Error("Table picture missing");
        const [field, board] = await Promise.all([
          loadPicture(HERO_SCENE.field),
          loadPicture(HERO_SCENE.board),
          image.decode(),
          ...pictures.map((picture) => {
            if (!picture) throw new Error("Pack picture missing");
            return picture.decode();
          }),
        ]);
        await pause();
        const scene = createProgram(gl, FULL_SCREEN_VERTEX, SCENE_FRAGMENT);
        const pack = createProgram(gl, PACK_VERTEX, PACK_FRAGMENT);
        const grain = createProgram(gl, GRAIN_VERTEX, GRAIN_FRAGMENT);
        const puff = createProgram(gl, GRAIN_VERTEX, PUFF_FRAGMENT);
        await pause();
        const textures = [loadTexture(gl, 0, field)];
        await pause();
        textures.push(loadTexture(gl, 1, image, false, false));
        await pause();
        textures.push(loadTexture(gl, 2, board));

        /* Every grain on the shelf, drawn from all sides onto one sheet. */
        const colors = HERO_STAPLES.map((product) => grainOf(product).seeds.slice(0, 2));
        const sheet = document.createElement("canvas");
        let rows = 0;
        const total = colors.flat().length;
        const kinds: Handful[] = [];
        for (const [i, product] of HERO_STAPLES.entries()) {
          const { wide, thick = 0.9 } = grainOf(product);
          const drawings: number[] = [];
          for (const color of colors[i]) {
            const drawing = drawGrainSheet({ color, wide, thick, crease: wide > 0.44 && wide < 0.6 });
            let done = drawing.next();
            while (!done.done) {
              await pause();
              done = drawing.next();
            }
            const { sharp } = done.value;
            if (!rows) {
              sheet.width = sharp.width;
              sheet.height = sharp.height * total;
            }
            sheet.getContext("2d")?.drawImage(sharp, 0, sharp.height * rows);
            drawings.push(rows++);
          }
          kinds.push({ drawings, length: LENGTHS[i] ?? 0.01 });
        }
        /* The packs, remade only when the window has grown or shrunk a good deal. */
        const prints: (WebGLTexture | null)[] = [];
        let printed = 0;
        const print = (i: number, width: number) => {
          const picture = pictures[i];
          if (!picture) return;
          gl.deleteTexture(prints[i] ?? null);
          prints[i] = loadTexture(gl, 3 + i, atWidth(picture, width));
        };
        const wanted = () =>
          (slot.current?.offsetWidth ?? 320) * Math.min(window.devicePixelRatio || 1, 2) * 1.1;
        printed = wanted();
        for (let i = 0; i < PACKS; i++) {
          await pause();
          print(i, printed);
        }
        await pause();
        textures.push(loadTexture(gl, 3 + PACKS, sheet));
        for (let i = 0; i < 6; i++) await pause();
        scene.upload(FULL_SCREEN, [["aCorner", 2]]);
        await pause();
        pack.upload(FULL_SCREEN, [["aCorner", 2]]);
        await pause();
        grain.use();
        puff.use();
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        handfuls.current = kinds;

        const LAYOUT: [string, number][] = [["aAt", 3], ["aCell", 4], ["aAlpha", 1]];
        const box = { w: 1, h: 1, dpr: 1, foot: 0, middle: 0, pack: 300 };
        const plate = new Float32Array(4);
        const spots = new Float32Array(PACKS * 4);
        const one = new Float32Array(4);
        const crop = new Float32Array(
          image.currentSrc.includes("small") ? HERO_SCENE.cropSmall : HERO_SCENE.crop
        );
        const shapes = pictures.map((p) => (p ? p.naturalWidth / p.naturalHeight : 1));
        const dust = Array.from({ length: 46 }, () => Array.from({ length: 4 }, Math.random));
        const landed = [...ring.current.landed];
        let turned = ring.current.pos;

        /* From metres on the table to CSS pixels, and pixels per metre at that distance. */
        const place = (x: number, y: number, z: number): [number, number, number] => {
          const unit = (plate[2] * TABLE.lens) / (TABLE.back + y);
          return [
            plate[0] + plate[2] * TABLE.centre + unit * (x + pointer.camera),
            plate[1] + plate[2] * TABLE.horizon + unit * (TABLE.eye - z),
            unit,
          ];
        };

        return {
          layout: (w, h, dpr) => {
            const from = stage.getBoundingClientRect();
            const at = slot.current?.getBoundingClientRect();
            if (!at) return;
            Object.assign(box, { w, h, dpr, pack: at.height });
            const width = wanted();
            if (width > printed * 1.25 || width < printed * 0.7) {
              printed = width;
              for (let i = 0; i < PACKS; i++) print(i, width);
            }
            box.middle = at.left + at.width / 2 - from.left;
            box.foot = at.bottom - from.top;
            const wide = box.pack * PICTURE_PER_PACK;
            const above = TABLE.eye - TABLE.board.height;
            const footLine =
              TABLE.horizon + (TABLE.lens * above) / (TABLE.back - TABLE.pack.ring);
            plate.set([
              box.middle - wide * TABLE.centre,
              box.foot - wide * footLine,
              wide,
              wide / TABLE.aspect,
            ]);
          },
          draw: (time, step) => {
            const { pos, lifts } = ring.current;
            pointer.camera += (pointer.x * -0.022 - pointer.camera) * (1 - Math.exp(-step * 3.2));
            const angle = (pos * Math.PI * 2) / PACKS;
            toss.step(step, ((pos - turned) * -Math.PI * 2) / PACKS);
            turned = pos;

            const stands: { i: number; far: number; depth: number }[] = [];
            for (let i = 0; i < PACKS; i++) {
              const turn = (wrapCentered(i - pos, PACKS) * Math.PI * 2) / PACKS;
              const at = packPlace(turn, lifts[i], pointer.camera);
              // A pack that has flown on to the next section leaves no shadow behind.
              const gone = links[i]?.style.visibility === "hidden";
              spots.set(
                [at.x, at.y, (TABLE.pack.height * shapes[i]) / 2, gone ? 9 : lifts[i]],
                i * 4
              );
              if (landed[i] !== ring.current.landed[i]) {
                landed[i] = ring.current.landed[i];
                toss.puff(at.x, at.y, 1);
              }
              if (!gone) stands.push({ i, far: (1 - Math.cos(turn)) / 2, depth: at.y });
            }

            for (const program of [scene, pack, grain, puff]) {
              program.use();
              program.set("uRes", box.w, box.h);
              program.set("uDpr", box.dpr);
              program.set("uTime", time);
            }
            scene.use();
            scene.setList("uPlate", plate);
            scene.setList("uCrop", crop);
            scene.setList("uPacks", spots);
            scene.set("uCamera", pointer.camera);
            scene.set("uPan", (pos / PACKS - 0.5) * 0.11 - pointer.camera * 0.12);
            scene.set("uTurn", angle);
            scene.sample("uField", 0);
            scene.sample("uTable", 1);
            scene.sample("uBoard", 2);
            scene.draw(gl.TRIANGLE_STRIP);

            const grains = (part: "shadows" | "behind" | "front") => {
              const data = toss.drawn(place, part);
              if (!data.length) return;
              grain.use();
              grain.sample("uSheet", 3 + PACKS);
              grain.set("uGrid", ROLLS, TILTS * total);
              grain.set("uShadow", part === "shadows" ? 1 : 0);
              grain.upload(data, LAYOUT);
              grain.draw(gl.POINTS);
            };
            grains("shadows");
            grains("behind");
            pack.use();
            stands.sort((a, b) => b.depth - a.depth);
            for (const { i, far } of stands) {
              const [x, y, unit] = place(spots[i * 4], spots[i * 4 + 1], TABLE.board.height + lifts[i]);
              const high = unit * TABLE.pack.height;
              one.set([x - (high * shapes[i]) / 2, y - high, high * shapes[i], high]);
              pack.setList("uBox", one);
              pack.set("uFar", far);
              pack.sample("uPicture", 3 + i);
              pack.draw(gl.TRIANGLE_STRIP);
            }
            grains("front");

            const specks = toss.drawnPuffs(place);
            for (const [a, b, c, d] of dust) {
              const rise = (b + time * (0.006 + 0.012 * c)) % 1;
              specks.push(
                box.w * ((a + 0.02 * Math.sin(time * 0.3 + d * 20) + time * 0.004) % 1),
                box.foot * (1.05 - rise),
                1.6 + 4.6 * d * d,
                0, 0, 0, 0,
                (0.25 + 0.55 * c) * (0.6 + 0.4 * Math.sin(time * (0.5 + a) + b * 30)) *
                  Math.min(1, rise * 6, (1 - rise) * 4)
              );
            }
            puff.use();
            puff.upload(new Float32Array(specks), LAYOUT);
            puff.draw(gl.POINTS);
          },
          dispose: () => {
            [scene, pack, grain, puff].forEach((program) => program.dispose());
            [...textures, ...prints].forEach((texture) => gl.deleteTexture(texture));
          },
        };
      },
    });
    return () => {
      window.removeEventListener("pointermove", onMove);
      stop();
    };
  }, [root, slot, packs, table, ring]);

  return (
    <canvas
      ref={canvasRef}
      width={1}
      height={1}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

import { Product } from "@/data/products";

export type Rgb = [number, number, number];

export const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const hex = (c: Rgb) =>
  `#${c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("")}`;

export const mix = (a: string, b: string, t: number) => {
  const [p, q] = [rgb(a), rgb(b)];
  return hex([0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * t) as Rgb);
};

export const luminance = (color: string) => {
  const [r, g, b] = rgb(color).map((v) =>
    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** The same colour, darkened until cream text reads easily on it. */
const deepen = (color: string, target: number) => {
  let out = color;
  for (let i = 0; i < 40 && luminance(out) > target; i++) out = mix(out, "#000000", 0.05);
  return out;
};

interface Grain {
  /** The milled flour, as it looks in the bowl on the pack. */
  flour: string;
  /** The whole grain it is milled from. */
  seeds: string[];
  /** Grain width against its length: 0.36 is slim rice, 1 is a round millet. */
  wide: number;
  /** Depth against width; oats are pressed flat. */
  thick?: number;
}

const WHEAT: Grain = { flour: "#F0DCC0", seeds: ["#D9A04A", "#C4852F", "#E8BC6C"], wide: 0.48 };

/** What each product really looks like, by product id. */
const GRAINS: Record<string, Grain> = {
  "rice-flour": { flour: "#FBF6EA", seeds: ["#FFFAEC", "#F0E2C2"], wide: 0.36 },
  "ragi-flour": { flour: "#C47C5B", seeds: ["#7C2A1C", "#9A3A24"], wide: 0.94 },
  oats: { flour: "#EBD3A6", seeds: ["#E8C88F", "#D9AE6A", "#F3DDB2"], wide: 0.78, thick: 0.3 },
  "high-protein-atta": WHEAT,
  "besan-flour": { flour: "#F8D266", seeds: ["#E3AE3F", "#EFC45E", "#CF9430"], wide: 0.96 },
  "red-rice-flour": { flour: "#F7EEE2", seeds: ["#8C3A26", "#A54C32"], wide: 0.38 },
  "black-rice-flour": { flour: "#E6D2CA", seeds: ["#3A1C28", "#54293A"], wide: 0.38 },
  "brown-rice-flour": { flour: "#F3E3C6", seeds: ["#B98746", "#A06F32"], wide: 0.38 },
  "seeraga-samba-rice-flour": { flour: "#F0DDB8", seeds: ["#D3AC62", "#E8CB8C"], wide: 0.42 },
  "mappillai-samba-rice-flour": { flour: "#F0DEC9", seeds: ["#7E3A2A", "#97503A"], wide: 0.42 },
  "karunguruvai-rice-flour": { flour: "#EEDCC2", seeds: ["#3A2A24", "#5A4032"], wide: 0.42 },
  "kattuyanam-rice-flour": { flour: "#F0DABC", seeds: ["#9A5B36", "#B5754A"], wide: 0.44 },
  "poongar-rice-flour": { flour: "#EBD3B4", seeds: ["#8E4630", "#A95D42"], wide: 0.44 },
  "thoyamalli-rice-flour": { flour: "#EFE4D2", seeds: ["#F3E7CC", "#E2CDA0"], wide: 0.38 },
  "foxtail-millet-flour": { flour: "#EFDCBA", seeds: ["#E3B64C", "#D09A30"], wide: 0.84 },
  "little-millet-flour": { flour: "#EEDCC6", seeds: ["#C9A77A", "#B68F5E"], wide: 0.8 },
  "kodo-millet-flour": { flour: "#F0DFC3", seeds: ["#9B6A42", "#B5835A"], wide: 0.86 },
  "barnyard-millet-flour": { flour: "#F3E6D4", seeds: ["#E6D5AE", "#CDB98A"], wide: 0.86 },
  "proso-millet-flour": { flour: "#F4E6CD", seeds: ["#E7C565", "#D4A93F"], wide: 0.9 },
  "browntop-millet-flour": { flour: "#F0E0C6", seeds: ["#A98142", "#8E6A31"], wide: 0.76 },
  "sorghum-jowar-flour": { flour: "#EEDAB6", seeds: ["#EAD7AE", "#D3B67C"], wide: 0.95 },
  "pearl-millet-bajra-flour": {
    flour: "#E4CEA8",
    seeds: ["#A9A47A", "#8D8A62", "#C2B98C"],
    wide: 0.82,
  },
  "finger-millet-ragi-flour": { flour: "#C99A80", seeds: ["#6B2A1C", "#87402A"], wide: 0.95 },
  "multigrain-atta": {
    flour: "#E8CDAE",
    seeds: ["#D9A04A", "#8B2F1E", "#F0C552", "#EFE1BC"],
    wide: 0.6,
  },
};

export const grainOf = (product: Product): Grain => GRAINS[product.id] ?? WHEAT;

/** Colours of a product's own page: its pack colour, dark enough to carry cream text. */
export const productTheme = (product: Product) => ({
  deep: deepen(product.accentHex, 0.03),
  darker: deepen(product.accentHex, 0.013),
  glow: mix(deepen(product.accentHex, 0.12), "#FFD9A0", 0.16),
  /** For large words and lines on the deep colour. */
  bright: mix(grainOf(product).flour, "#FFE9BE", 0.35),
});

export interface GrainLook {
  /** Colour of the grain that fills the screen, and its lighter flecks. */
  wall: string;
  fleck: string;
  letters: string[];
  spray: string[];
  /** Grain shape, from slim (0.3) to round (1). */
  wide: number;
}

/** A product falls as the grain it is milled from, and its name in its own flour. */
export const productLook = (product: Product): GrainLook => {
  const { flour, seeds, wide } = grainOf(product);
  const pale = luminance(seeds[0]) > 0.3;
  const ink = deepen(product.accentHex, 0.03);
  return {
    wall: seeds[0],
    fleck: mix(seeds[seeds.length > 2 ? 2 : 1], "#FFF3D6", pale ? 0.45 : 0.3),
    letters: pale ? [ink, mix(ink, "#FFFFFF", 0.07)] : ["#FFF8E8", mix(flour, "#FFF8E8", 0.55)],
    spray: [...seeds, flour],
    wide,
  };
};

/** Every section of the home page falls as a different grain. */
export const SECTION_LOOKS: Record<string, GrainLook> = {
  // Rice
  "#home": {
    wall: "#14492F",
    fleck: "#5E9168",
    letters: ["#FFFBF0", "#F6EBD0"],
    spray: ["#FFFBF0", "#F3E4C2", "#8FB58A"],
    wide: 0.4,
  },
  // Ragi
  "#about": {
    wall: "#6B2A1C",
    fleck: "#B9603F",
    letters: ["#FBE3BC", "#F4CB8C"],
    spray: ["#8E3B26", "#B9603F", "#E9B27A"],
    wide: 0.92,
  },
  // A mix from the whole shelf: ragi, millet, rice, wheat
  "#products": {
    wall: "#DDA63F",
    fleck: "#FBE0A0",
    letters: ["#0E3A26", "#174D31"],
    spray: ["#8B2F1E", "#C26A1E", "#FFF6E0", "#6A3F10", "#F0C552"],
    wide: 0.6,
  },
  // Millet
  "#categories": {
    wall: "#3B6B33",
    fleck: "#A9B95A",
    letters: ["#FFE9A8", "#F8CF62"],
    spray: ["#F0C552", "#D6A342", "#FBE7A9"],
    wide: 0.95,
  },
  // Wheat
  "#story-pin": {
    wall: "#EBD5A3",
    fleck: "#FFF7E0",
    letters: ["#6A3F10", "#7E4E17"],
    spray: ["#C08A2C", "#D6A342", "#9A6A20"],
    wide: 0.54,
  },
  // Toasted gold on night green
  "#contact": {
    wall: "#07351F",
    fleck: "#3E7A4E",
    letters: ["#F3CB74", "#E4B65A"],
    spray: ["#E4B65A", "#F3CB74", "#A97F2E"],
    wide: 0.54,
  },
};

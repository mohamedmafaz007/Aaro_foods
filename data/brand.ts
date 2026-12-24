/** One moment of the day in the About section, with the packs that suit it. */
export interface KitchenMoment {
  id: string;
  title: string;
  description: string;
  /** Front pack first, then the one standing behind it. */
  productIds: [string, string];
}

export interface StoryStage {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  productId: string;
  productName: string;
  productImage: string;
  accentHex: string;
  detailHighlight: string;
}

export interface TrustPillar {
  id: string;
  number: string;
  title: string;
  description: string;
  /** Headline figure shown above the pillar; keep it true to the catalogue. */
  stat: number;
  statUnit?: string;
}

export interface ShowcaseSpotlight {
  productId: string;
  eyebrow: string;
  headline: string;
  note: string;
}

export const BRAND_INFO = {
  name: "Aaro Foods",
  tagline: "Healthy Food Healthy Today",
  heroEyebrow: "Pure ingredients. Timeless tradition.",
  heroHeadlineTop: "Nature's Goodness.",
  heroHeadlineAccent: "Made for Your Everyday.",
  heroSubheadline:
    "Discover thoughtfully crafted flours, wholesome grains and traditional ingredients that bring goodness to your everyday kitchen.",
  /** Optional: a few lines in your own words. Shown in the About section once filled in. */
  ownerStory: "",
  contact: {
    /** Country code first, digits only: used for WhatsApp and tap-to-call links. */
    phoneDigits: "918300040407",
    phoneDisplay: "+91 83000 40407",
    addressLines: ["23, Thasildhar Pallivasal Street,", "Madurai, 625001"],
    hours: "9 am to 10 pm",
  },
};

export const KITCHEN_MOMENTS: KitchenMoment[] = [
  {
    id: "morning",
    title: "Early morning",
    description:
      "Soft idiyappam from Thooyamalli rice flour, and a warm bowl of ragi malt.",
    productIds: ["thoyamalli-rice-flour", "ragi-flour"],
  },
  {
    id: "festive",
    title: "Festive afternoon",
    description:
      "Murukku with Seeraga Samba flour, laddoo and mysore pak with besan.",
    productIds: ["seeraga-samba-rice-flour", "besan-flour"],
  },
  {
    id: "dinner",
    title: "Family dinner",
    description:
      "Bajra roti with ghee or lentils, and hand-patted jowar bhakri fresh off the pan.",
    productIds: ["pearl-millet-bajra-flour", "sorghum-jowar-flour"],
  },
];

export const PINNED_STORY_STAGES: StoryStage[] = [
  {
    id: "stage-1",
    number: "01",
    title: "Carefully Selected Ingredients",
    subtitle: "Whole-grain pantry foundations",
    description:
      "Every pack starts with thoughtful grain selection — from smooth white Rice Flour to hearty oats and whole-wheat staples suited to daily family cooking.",
    productId: "rice-flour",
    productName: "Rice Flour",
    productImage: "/images/products/rice-flour.png",
    accentHex: "#186F24",
    detailHighlight: "Clean 1 kg pantry staple",
  },
  {
    id: "stage-2",
    number: "02",
    title: "Traditional Goodness",
    subtitle: "Nine heirloom rice & ten millet varieties",
    description:
      "Celebrate regional culinary heritage with Red Rice, Black Rice, Seeraga Samba, Poongar, and ten versatile millet flours in clear everyday packs.",
    productId: "red-rice-flour",
    productName: "Red Rice Flour",
    productImage: "/images/products/red-rice-flour.png",
    accentHex: "#1D722D",
    detailHighlight: "Heirloom Red & Samba varieties",
  },
  {
    id: "stage-3",
    number: "03",
    title: "Everyday Versatility",
    subtitle: "Soft rotis, crisp dosas, warm porridges",
    description:
      "From morning idiyappam and warm ragi malt to puffed phulkas with High Protein Atta, every flour bridges weekday ease and festive kitchens.",
    productId: "high-protein-atta",
    productName: "High Protein Atta",
    productImage: "/images/products/high-protein-atta.png",
    accentHex: "#1250A1",
    detailHighlight: "Pack print: 27g Rich in Protein",
  },
  {
    id: "stage-4",
    number: "04",
    title: "Aaro Foods Experience",
    subtitle: "24 essentials for your kitchen shelf",
    description:
      "Consistent 1 kg packaging across all 24 staples keeps wholesome pantry diversity effortless — explore the complete collection right below.",
    productId: "oats",
    productName: "Oats",
    productImage: "/images/products/oats.png",
    accentHex: "#D69823",
    detailHighlight: "24 cohesive 1 kg packs",
  },
];

export const SHOWCASE_SPOTLIGHTS: ShowcaseSpotlight[] = [
  {
    productId: "high-protein-atta",
    eyebrow: "SIGNATURE DAILY STAPLE",
    headline: "Soft everyday rotis & rich whole-grain warmth.",
    note: "Printed on the pack: 27g Rich in Protein • 15g High in Fibre • Net Wt. 1 kg.",
  },
  {
    productId: "black-rice-flour",
    eyebrow: "HEIRLOOM TRADITIONAL RICE",
    headline: "Deep roasted notes for puttu, halwa & signature batters.",
    note: "Part of the 9-variety Traditional Rice Collection • Net Wt. 1 kg • Vegetarian.",
  },
  {
    productId: "foxtail-millet-flour",
    eyebrow: "ANCIENT MILLET PANTRY",
    headline: "Light nutty balance crafted for everyday dosas and flatbreads.",
    note: "Part of the 10-variety Millet & Speciality Collection • Net Wt. 1 kg.",
  },
  {
    productId: "multigrain-atta",
    eyebrow: "BALANCED BLENDED FLOUR",
    headline: "Wholesome multi-flour comfort for family chapatis & parathas.",
    note: "Printed on the pack: 22g Protein • 15g Fibre • Net Wt. 1 kg.",
  },
];

export const WHY_AARO_PILLARS: TrustPillar[] = [
  {
    id: "pantry-essentials",
    number: "01",
    title: "Pantry Essentials",
    description:
      "From everyday Rice Flour, Oats, Besan, and Atta to rare regional rice and millet staples.",
    stat: 24,
  },
  {
    id: "traditional-rice",
    number: "02",
    title: "Traditional Rice Choices",
    description:
      "Nine distinct heritage rice flours including Red, Black, Seeraga Samba, Karunguruvai & Poongar.",
    stat: 9,
  },
  {
    id: "millet-diversity",
    number: "03",
    title: "Rich Millet Diversity",
    description:
      "Ten millet & speciality flours tailored for modern recipes and timeless household cooking.",
    stat: 10,
  },
  {
    id: "honest-packaging",
    number: "04",
    title: "Honest Packaging",
    description:
      "Uniform 1 kg packs with clear Vegetarian marking and straightforward pantry labelling across every range.",
    stat: 1,
    statUnit: "kg",
  },
];

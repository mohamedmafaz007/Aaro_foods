export type CollectionGroup =
  | "Main Products"
  | "Traditional Rice Flours"
  | "Millet & Speciality Flours";

export type CategorySlug =
  | "all"
  | "rice-flour"
  | "traditional-rice"
  | "millet-flours"
  | "everyday-essentials"
  | "atta-multigrain"
  | "speciality-products";

export interface Product {
  id: string;
  slug: string;
  name: string;
  collection: CollectionGroup;
  categories: Exclude<CategorySlug, "all">[];
  image: string;
  netWeight: string;
  isVegetarian: true;
  isHeroStaple?: boolean;
  heroOrder?: number;
  accentHex: string;
  tintBg: string;
  packLabelPrint: string;
  shortDescription: string;
  culinaryUses: string[];
  searchAliases?: string[];
}

export const PRODUCTS: Product[] = [
  // ==========================================
  // MAIN PRODUCTS (5)
  // ==========================================
  {
    id: "rice-flour",
    slug: "rice-flour",
    name: "Rice Flour",
    collection: "Main Products",
    categories: ["rice-flour", "everyday-essentials"],
    image: "/images/products/rice-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    isHeroStaple: true,
    heroOrder: 1,
    accentHex: "#186F24",
    tintBg: "#EDF4EC",
    packLabelPrint: "Printed on the pack: 22g Rich in Protein • 15g High in Fibre",
    shortDescription:
      "Smooth everyday milled rice flour for crisp dosas and delicate idiyappam.",
    culinaryUses: [
      "Idiyappam, kozhukattai, and steamed rice dumplings",
      "Crispy dosas, appams, and savory snack coatings",
      "Traditional festive sweets and light pan-roasted flatbreads",
    ],
    searchAliases: ["arisi maavu", "white rice flour", "daily rice flour"],
  },
  {
    id: "ragi-flour",
    slug: "ragi-flour",
    name: "Ragi Flour",
    collection: "Main Products",
    categories: ["millet-flours", "everyday-essentials"],
    image: "/images/products/ragi-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    isHeroStaple: true,
    heroOrder: 2,
    accentHex: "#8D1214",
    tintBg: "#F7ECEC",
    packLabelPrint: "Printed on the pack: 22g Rich in Protein • 15g High in Fibre",
    shortDescription:
      "Rich russet finger millet flour for wholesome morning porridges and rotis.",
    culinaryUses: [
      "Warm ragi malt, kanji, and breakfast porridge bowls",
      "Ragi mudde, soft flatbreads, and crisp millet dosas",
      "Baked loaves, cookies, and steamed puttu",
    ],
    searchAliases: ["finger millet", "nachni", "kelvaragu"],
  },
  {
    id: "oats",
    slug: "oats",
    name: "Oats",
    collection: "Main Products",
    categories: ["everyday-essentials", "speciality-products"],
    image: "/images/products/oats.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    isHeroStaple: true,
    heroOrder: 3,
    accentHex: "#D69823",
    tintBg: "#FBF4E3",
    packLabelPrint: "Printed on the pack: 22g Rich in Protein • 15g High in Fibre",
    shortDescription:
      "Golden rolled oats for creamy morning bowls, savoury khichdi, and crisp bakes.",
    culinaryUses: [
      "Creamy stovetop porridge topped with seasonal fruits and nuts",
      "Savoury masala oats, idli blends, and dosa batters",
      "Homemade granola, cookies, and snack bars",
    ],
    searchAliases: ["rolled oats", "breakfast oats"],
  },
  {
    id: "high-protein-atta",
    slug: "high-protein-atta",
    name: "High Protein Atta",
    collection: "Main Products",
    categories: ["everyday-essentials", "atta-multigrain", "speciality-products"],
    image: "/images/products/high-protein-atta.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    isHeroStaple: true,
    heroOrder: 4,
    accentHex: "#1250A1",
    tintBg: "#EBF1F8",
    packLabelPrint: "Printed on the pack: 27g Rich in Protein • 15g High in Fibre",
    shortDescription:
      "Hearty everyday wheat atta formulated for soft puffed phulkas and parathas.",
    culinaryUses: [
      "Soft everyday phulkas, chapatis, and tawa rotis",
      "Stuffed parathas and layered whole-wheat flatbreads",
      "Home-baked whole-grain puris and rustic breads",
    ],
    searchAliases: ["wheat flour", "chapati atta", "protein atta"],
  },
  {
    id: "besan-flour",
    slug: "besan-flour",
    name: "Besan Flour",
    collection: "Main Products",
    categories: ["everyday-essentials", "speciality-products"],
    image: "/images/products/besan-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    isHeroStaple: true,
    heroOrder: 5,
    accentHex: "#DB6314",
    tintBg: "#FAF0E6",
    packLabelPrint: "Printed on the pack: 22g Rich in Protein • 15g High in Fibre",
    shortDescription:
      "Vibrant golden gram flour prized for savoury chillas and festive confections.",
    culinaryUses: [
      "Savoury besan chillas, kadhi, and spiced vegetable batters",
      "Traditional laddoo, mysore pak, and festive sweets",
      "Crisp snacks, sev, and light pantry thickening",
    ],
    searchAliases: ["gram flour", "chickpea flour", "kadalai maavu"],
  },

  // ==========================================
  // TRADITIONAL RICE FLOUR COLLECTION (9)
  // ==========================================
  {
    id: "red-rice-flour",
    slug: "red-rice-flour",
    name: "Red Rice Flour",
    collection: "Traditional Rice Flours",
    categories: ["rice-flour", "traditional-rice"],
    image: "/images/products/red-rice-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#1D722D",
    tintBg: "#ECF4EE",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Nutty traditional red rice flour suited for steamed puttu and rustic adai.",
    culinaryUses: [
      "Traditional red rice puttu with grated coconut",
      "Hearty morning idiyappam and kozhukattai",
      "Crisp fermented dosas and savory paniyarams",
    ],
    searchAliases: ["sigappu arisi", "matta rice flour", "red rice"],
  },
  {
    id: "black-rice-flour",
    slug: "black-rice-flour",
    name: "Black Rice Flour",
    collection: "Traditional Rice Flours",
    categories: ["rice-flour", "traditional-rice", "speciality-products"],
    image: "/images/products/black-rice-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#8B1E28",
    tintBg: "#F7ECEE",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Aromatic heirloom black rice flour valued for deep hue and artisan sweets.",
    culinaryUses: [
      "Traditional black rice halwa, payasam, and steamed cakes",
      "Signature dark-hued puttu and specialty flatbreads",
      "Blended artisan batters for crepes and dosas",
    ],
    searchAliases: ["kavuni arisi", "karuppu kavuni", "forbidden rice"],
  },
  {
    id: "brown-rice-flour",
    slug: "brown-rice-flour",
    name: "Brown Rice Flour",
    collection: "Traditional Rice Flours",
    categories: ["rice-flour", "traditional-rice"],
    image: "/images/products/brown-rice-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#DE9C21",
    tintBg: "#FBF4E4",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Unpolished whole brown rice flour for daily batters, gravies, and baking.",
    culinaryUses: [
      "Wholesome everyday dosas, uttapams, and steamed cakes",
      "Gluten-conscious baking, flatbreads, and crisp coatings",
      "Silky soup and gravy thickening",
    ],
    searchAliases: ["whole rice flour", "brown rice"],
  },
  {
    id: "seeraga-samba-rice-flour",
    slug: "seeraga-samba-rice-flour",
    name: "Seeraga Samba Rice Flour",
    collection: "Traditional Rice Flours",
    categories: ["rice-flour", "traditional-rice", "speciality-products"],
    image: "/images/products/seeraga-samba-rice-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#164212",
    tintBg: "#EBF2EA",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Fragrant South Indian heritage rice milled fine for festive snacks and appam.",
    culinaryUses: [
      "Aromatic murukku, seedai, and traditional festive snacks",
      "Soft steamed kozhukattai and delicate appams",
      "Fine porridge and light savoury crepes",
    ],
    searchAliases: ["jeera samba", "seeraga samba", "aromatic rice"],
  },
  {
    id: "mappillai-samba-rice-flour",
    slug: "mappillai-samba-rice-flour",
    name: "Mappillai Samba Rice Flour",
    collection: "Traditional Rice Flours",
    categories: ["rice-flour", "traditional-rice", "speciality-products"],
    image: "/images/products/mappillai-samba-rice-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#721D6C",
    tintBg: "#F5ECF5",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Heritage red Mappillai Samba variety milled for porridge, puttu, and dosas.",
    culinaryUses: [
      "Traditional warm kanji and rustic breakfast bowls",
      "Steamed red rice puttu and soft idiyappam",
      "Earthy fermented dosa and adai batters",
    ],
    searchAliases: ["bridegroom rice", "mapillai samba", "mappillai samba"],
  },
  {
    id: "karunguruvai-rice-flour",
    slug: "karunguruvai-rice-flour",
    name: "Karunguruvai Rice Flour",
    collection: "Traditional Rice Flours",
    categories: ["rice-flour", "traditional-rice", "speciality-products"],
    image: "/images/products/karunguruvai-rice-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#1B7B85",
    tintBg: "#EBF4F5",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Time-honoured Karunguruvai flour crafted for kanji and steamed dumplings.",
    culinaryUses: [
      "Slow-simmered traditional rice kanji and porridge",
      "Steamed kozhukattai and festive rice dumplings",
      "Blended dosa and paniyaram batters",
    ],
    searchAliases: ["karunguruvai", "heritage rice flour"],
  },
  {
    id: "kattuyanam-rice-flour",
    slug: "kattuyanam-rice-flour",
    name: "Kattuyanam Rice Flour",
    collection: "Traditional Rice Flours",
    categories: ["rice-flour", "traditional-rice", "speciality-products"],
    image: "/images/products/kattuyanam-rice-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#D45F1A",
    tintBg: "#FAF0E9",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Hearty Kattuyanam rice flour prized for rich flavour in rotis and puttu.",
    culinaryUses: [
      "Hearty puttu and rustic spiced rice rotis",
      "Warm traditional porridge with roasted spices",
      "Blended crisp adai and paniyaram",
    ],
    searchAliases: ["kattu yanam", "kattuyanam"],
  },
  {
    id: "poongar-rice-flour",
    slug: "poongar-rice-flour",
    name: "Poongar Rice Flour",
    collection: "Traditional Rice Flours",
    categories: ["rice-flour", "traditional-rice", "speciality-products"],
    image: "/images/products/poongar-rice-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#748421",
    tintBg: "#F3F5E9",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Beloved heirloom Poongar rice flour bringing rosy warmth to classic puttu.",
    culinaryUses: [
      "Soft steamed puttu and palm-jaggery sweet dumplings",
      "Smooth morning kanji and soothing rice gruels",
      "Light fermented appams and dosas",
    ],
    searchAliases: ["poongar", "traditional poongar rice"],
  },
  {
    id: "thoyamalli-rice-flour",
    slug: "thooyamalli-rice-flour",
    name: "Thooyamalli Rice Flour",
    collection: "Traditional Rice Flours",
    categories: ["rice-flour", "traditional-rice", "speciality-products"],
    image: "/images/products/thooyamalli-rice-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#1E436E",
    tintBg: "#ECF0F6",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Delicate ivory heirloom rice milled silky fine for light idiyappam and appam.",
    culinaryUses: [
      "Silky string hoppers (idiyappam) and crisp appams",
      "Delicate festive murukku and sweet kozhukattai",
      "Everyday velvety rice batters",
    ],
    searchAliases: ["thoyamalli", "thooyamalli", "thooyamalli rice flour", "pure jasmine rice"],
  },

  // ==========================================
  // MILLET & SPECIALITY FLOUR COLLECTION (10)
  // ==========================================
  {
    id: "foxtail-millet-flour",
    slug: "foxtail-millet-flour",
    name: "Foxtail Millet Flour",
    collection: "Millet & Speciality Flours",
    categories: ["millet-flours"],
    image: "/images/products/foxtail-millet-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#8B8025",
    tintBg: "#F5F3E8",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Golden foxtail millet flour with mild nutty sweetness for daily rotis and dosas.",
    culinaryUses: [
      "Light foxtail millet dosas and crispy chillas",
      "Soft millet rotis and blended chapati dough",
      "Steamed idli mixes and savoury bakes",
    ],
    searchAliases: ["thinai", "kangni", "korra"],
  },
  {
    id: "little-millet-flour",
    slug: "little-millet-flour",
    name: "Little Millet Flour",
    collection: "Millet & Speciality Flours",
    categories: ["millet-flours"],
    image: "/images/products/little-millet-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#BA1D55",
    tintBg: "#F9ECF1",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Versatile fine little millet flour crafted for everyday regional dishes.",
    culinaryUses: [
      "Soft steamed idiyappam and paniyaram",
      "Blended dosa, adai, and uttapam batters",
      "Gentle porridge and baked muffins",
    ],
    searchAliases: ["samai", "kutki", "moraiyo"],
  },
  {
    id: "kodo-millet-flour",
    slug: "kodo-millet-flour",
    name: "Kodo Millet Flour",
    collection: "Millet & Speciality Flours",
    categories: ["millet-flours"],
    image: "/images/products/kodo-millet-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#116F5E",
    tintBg: "#EAF4F2",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Earthy kodo millet flour bringing pleasant grain depth to pancakes and rotis.",
    culinaryUses: [
      "Crisp kodo millet dosas and spiced rotis",
      "Traditional sweet laddoos and baked biscuits",
      "Blended khichdi and porridge thickener",
    ],
    searchAliases: ["varagu", "kodra", "arikelu"],
  },
  {
    id: "barnyard-millet-flour",
    slug: "barnyard-millet-flour",
    name: "Barnyard Millet Flour",
    collection: "Millet & Speciality Flours",
    categories: ["millet-flours"],
    image: "/images/products/barnyard-millet-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#6D2F6C",
    tintBg: "#F4EEF4",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Light, clean-tasting barnyard millet flour for airy batters and porridge.",
    culinaryUses: [
      "Light barnyard millet dosas and fasting rotis",
      "Smooth creamy kheer and traditional porridge",
      "Steamed savoury cakes and dumplings",
    ],
    searchAliases: ["kuthiraivali", "sanwa", "sama"],
  },
  {
    id: "proso-millet-flour",
    slug: "proso-millet-flour",
    name: "Proso Millet Flour",
    collection: "Millet & Speciality Flours",
    categories: ["millet-flours"],
    image: "/images/products/proso-millet-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#145E55",
    tintBg: "#EAF3F2",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Delicate pale-gold proso millet flour lending clean flavour to flatbreads.",
    culinaryUses: [
      "Blended flatbreads, wraps, and breakfast pancakes",
      "Crisp millet waffles and home-baked breads",
      "Savoury pan-roasted thalipeeth",
    ],
    searchAliases: ["panivaragu", "chena", "barri"],
  },
  {
    id: "browntop-millet-flour",
    slug: "browntop-millet-flour",
    name: "Browntop Millet Flour",
    collection: "Millet & Speciality Flours",
    categories: ["millet-flours"],
    image: "/images/products/browntop-millet-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#DE7116",
    tintBg: "#FAF1E8",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Rare heritage browntop millet flour with warm toasted grain character.",
    culinaryUses: [
      "Traditional millet rotis and pan-cooked flatbreads",
      "Wholesome dosa batters blended with lentils",
      "Rustic cookies and warm porridge",
    ],
    searchAliases: ["korle", "andukorralu", "browntop"],
  },
  {
    id: "sorghum-jowar-flour",
    slug: "sorghum-jowar-flour",
    name: "Sorghum (Jowar) Flour",
    collection: "Millet & Speciality Flours",
    categories: ["millet-flours"],
    image: "/images/products/sorghum-jowar-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#145BB0",
    tintBg: "#ECF1F8",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Classic ivory sorghum flour trusted for pliable jowar bhakris and crisps.",
    culinaryUses: [
      "Traditional hand-patted jowar bhakri and flatbreads",
      "Spiced multigrain thalipeeth and cheela",
      "Light gluten-conscious baked goods",
    ],
    searchAliases: ["jowar", "cholam", "jonna"],
  },
  {
    id: "pearl-millet-bajra-flour",
    slug: "pearl-millet-bajra-flour",
    name: "Pearl Millet (Bajra) Flour",
    collection: "Millet & Speciality Flours",
    categories: ["millet-flours"],
    image: "/images/products/pearl-millet-bajra-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#7EA420",
    tintBg: "#F3F6EA",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Rich earthy pearl millet flour crafted for classic bajra rotis and snacks.",
    culinaryUses: [
      "Warm bajra roti served with ghee or lentils",
      "Crisp bajra thepla, bhakri, and savoury crackers",
      "Traditional porridge and laddoo mixes",
    ],
    searchAliases: ["bajra", "kambu", "sajjalu"],
  },
  {
    id: "finger-millet-ragi-flour",
    slug: "finger-millet-ragi-flour",
    name: "Finger Millet (Ragi) Flour",
    collection: "Millet & Speciality Flours",
    categories: ["millet-flours"],
    image: "/images/products/finger-millet-ragi-flour.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#733916",
    tintBg: "#F5EEEA",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Speciality finger millet flour bringing wholesome warmth to puttu and bakes.",
    culinaryUses: [
      "Silky ragi porridge, kanji, and ragi mudde",
      "Crisp finger millet dosa and steamed puttu",
      "Rich chocolate or spiced millet cakes",
    ],
    searchAliases: ["finger millet", "ragi", "mandua"],
  },
  {
    id: "multigrain-atta",
    slug: "multigrain-atta",
    name: "Multigrain Atta",
    collection: "Millet & Speciality Flours",
    categories: ["atta-multigrain", "speciality-products"],
    image: "/images/products/multigrain-atta.png",
    netWeight: "Net Wt. 1 kg",
    isVegetarian: true,
    accentHex: "#177B72",
    tintBg: "#EAF4F3",
    packLabelPrint: "Printed on the pack: 22g Protein • 15g Fibre",
    shortDescription:
      "Balanced everyday multigrain blend crafted for flavourful rotis and parathas.",
    culinaryUses: [
      "Soft everyday multigrain rotis and chapatis",
      "Flaky parathas and spiced flatbreads",
      "Wholesome wraps and homemade baked flatbreads",
    ],
    searchAliases: ["multi grain", "atta", "blended flour"],
  },
];

export const HERO_STAPLES = PRODUCTS.filter((p) => p.isHeroStaple).sort(
  (a, b) => (a.heroOrder ?? 99) - (b.heroOrder ?? 99)
);

export function getProductsByCategory(category: CategorySlug): Product[] {
  if (category === "all") return PRODUCTS;
  return PRODUCTS.filter((product) => product.categories.includes(category));
}

export function getProductById(id: string): Product | undefined {
  return PRODUCTS.find((product) => product.id === id);
}

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}

export const productHref = (product: Product) => `/products/${product.slug}`;

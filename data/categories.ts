import { CategorySlug, getProductsByCategory } from "./products";

export interface CategoryCardItem {
  id: Exclude<CategorySlug, "all">;
  name: string;
  eyebrow: string;
  description: string;
  image: string;
  accentColor: string;
  count: number;
}

export const CATEGORIES: CategoryCardItem[] = [
  {
    id: "rice-flour",
    name: "Rice Flour",
    eyebrow: "Daily & Heirloom Rice",
    description:
      "From silky white rice flour for idiyappam and crisp dosas to nine aromatic regional varieties.",
    image: "/images/products/rice-flour.png",
    accentColor: "#186F24",
    count: getProductsByCategory("rice-flour").length,
  },
  {
    id: "traditional-rice",
    name: "Traditional Rice Flours",
    eyebrow: "Heirloom Cultivars",
    description:
      "Red, Black, Brown, Seeraga Samba, Mappillai Samba, Karunguruvai, Kattuyanam, Poongar, and Thooyamalli.",
    image: "/images/products/red-rice-flour.png",
    accentColor: "#8B1E28",
    count: getProductsByCategory("traditional-rice").length,
  },
  {
    id: "millet-flours",
    name: "Millet Flours",
    eyebrow: "Ancient Pantry Grains",
    description:
      "Ten versatile millet flours including Foxtail, Little, Kodo, Barnyard, Proso, Browntop, Jowar, Bajra & Ragi.",
    image: "/images/products/foxtail-millet-flour.png",
    accentColor: "#8B8025",
    count: getProductsByCategory("millet-flours").length,
  },
  {
    id: "everyday-essentials",
    name: "Everyday Essentials",
    eyebrow: "Signature Five",
    description:
      "Our five foundational kitchen staples: Rice Flour, Ragi Flour, Oats, High Protein Atta & Besan Flour.",
    image: "/images/products/ragi-flour.png",
    accentColor: "#397A3D",
    count: getProductsByCategory("everyday-essentials").length,
  },
  {
    id: "atta-multigrain",
    name: "Atta & Multigrain",
    eyebrow: "Daily Flatbreads",
    description:
      "Hearty High Protein Atta and balanced Multigrain Atta made for soft everyday phulkas and parathas.",
    image: "/images/products/high-protein-atta.png",
    accentColor: "#1250A1",
    count: getProductsByCategory("atta-multigrain").length,
  },
  {
    id: "speciality-products",
    name: "Speciality Products",
    eyebrow: "Curated Variety",
    description:
      "Golden rolled oats, besan flour, heritage Samba varieties, and multigrain pantry favourites.",
    image: "/images/products/oats.png",
    accentColor: "#D69823",
    count: getProductsByCategory("speciality-products").length,
  },
];

export const FILTER_TABS: { id: CategorySlug; label: string; count: number }[] = [
  { id: "all", label: "All", count: getProductsByCategory("all").length },
  {
    id: "everyday-essentials",
    label: "Everyday Essentials",
    count: getProductsByCategory("everyday-essentials").length,
  },
  {
    id: "rice-flour",
    label: "Rice Flour",
    count: getProductsByCategory("rice-flour").length,
  },
  {
    id: "traditional-rice",
    label: "Traditional Rice",
    count: getProductsByCategory("traditional-rice").length,
  },
  {
    id: "millet-flours",
    label: "Millet Flours",
    count: getProductsByCategory("millet-flours").length,
  },
  {
    id: "atta-multigrain",
    label: "Atta & Multigrain",
    count: getProductsByCategory("atta-multigrain").length,
  },
  {
    id: "speciality-products",
    label: "Speciality Products",
    count: getProductsByCategory("speciality-products").length,
  },
];

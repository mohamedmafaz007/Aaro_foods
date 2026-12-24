"use client";

import { RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { RotateCcw, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { RevealHeading, Words } from "@/components/animations/Reveal";
import { SectionLabel } from "@/components/ui/Kernel";
import { FILTER_TABS } from "@/data/categories";
import {
  CategorySlug,
  HERO_STAPLES,
  PRODUCTS,
  getProductsByCategory,
} from "@/data/products";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { useSite } from "@/components/layout/SiteShell";
import { setCategory, useCategory } from "@/hooks/useCategory";
import { DropScene } from "@/hooks/usePackDrop";
import { PACK_QUALITY } from "@/lib/pictures";
import { ProductCard } from "./ProductCard";
import { ProductLink } from "./ProductLink";

/* Full rows only: eight packs two-up on phones, nine packs three-up on tablets. */
const SMALL_SCREEN_COUNT = 9;
const trimClass = (index: number) =>
  index >= SMALL_SCREEN_COUNT ? "max-lg:hidden" : index === 8 ? "max-md:hidden" : "";

export function FeaturedProductsSection() {
  const { openEnquiry } = useSite();
  const activeCategory = useCategory();
  const [searchQuery, setSearchQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const filterBarRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const dropScene = useRef<DropScene>({ shelf: null, live: false });

  useEffect(() => {
    const scene = dropScene.current;
    scene.live = true;
    return () => {
      scene.live = false;
    };
  }, []);

  /* The green pill slides to the chosen filter. */
  useLayoutEffect(() => {
    const pill = pillRef.current;
    const list = pill?.parentElement;
    if (!pill || !list) return;
    const place = () => {
      const tab = list.querySelector<HTMLElement>("[aria-selected=true]");
      if (!tab) return;
      pill.style.width = `${tab.offsetWidth}px`;
      pill.style.height = `${tab.offsetHeight}px`;
      pill.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`;
    };
    place();
    // From the second placing on it moves instead of jumping.
    const glide = requestAnimationFrame(() => {
      pill.style.transition =
        "transform 420ms cubic-bezier(0.3, 1.2, 0.4, 1), width 420ms cubic-bezier(0.3, 1.2, 0.4, 1)";
    });
    const sizes = new ResizeObserver(place);
    sizes.observe(list);
    return () => {
      cancelAnimationFrame(glide);
      sizes.disconnect();
    };
  }, [activeCategory]);

  /* The filter bar follows you down the shelf; choosing a filter returns to its top. */
  const chooseCategory = (category: CategorySlug) => {
    setCategory(category);
    const anchor = filterBarRef.current?.parentElement;
    if (anchor && anchor.getBoundingClientRect().top < 0) scrollToTarget(anchor, -76);
  };

  const filteredProducts = useMemo(() => {
    const byCategory = getProductsByCategory(activeCategory);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byCategory;
    return byCategory.filter((product) => {
      const searchable = [
        product.name,
        product.collection,
        product.shortDescription,
        ...(product.searchAliases ?? []),
        ...product.culinaryUses,
      ]
        .join(" ")
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [activeCategory, searchQuery]);

  /* Phones and tablets start with a short shelf; one tap opens the rest. */
  const isTrimmed =
    !showAll && !searchQuery.trim() && filteredProducts.length > SMALL_SCREEN_COUNT + 3;

  const resetFilters = () => {
    setCategory("all");
    setSearchQuery("");
  };

  return (
    <section
      id="products"
      className="aaro-paper-grain relative pt-16 pb-20 sm:pt-20 sm:pb-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Intro beside the five everyday staples, standing on their shelf */}
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
          <div>
            <SectionLabel>Complete 24-product pantry</SectionLabel>
            <RevealHeading className="mt-2 font-serif text-4xl leading-[1.02] font-semibold tracking-tight text-[#123D28] sm:text-6xl">
              <Words>Our Signature Collection</Words>
            </RevealHeading>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4E5B50]">
              Explore the goodness of carefully selected food essentials — from our
              five flagship daily staples to nine traditional rice flours and ten
              millet varieties.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <div className="relative w-full sm:w-80">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#4E5B50]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Filter products by name"
                  placeholder="Filter by grain, rice, or millet..."
                  className="w-full rounded-full border border-[#123D28]/25 bg-white py-3 pr-4 pl-10 text-sm text-[#1E2A20] placeholder:text-[#4E5B50]/80 focus:border-[#397A3D] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                />
              </div>
              <p aria-live="polite" className="text-sm font-medium text-[#123D28]">
                Showing {filteredProducts.length} of {PRODUCTS.length}
              </p>
            </div>
          </div>

          <StapleShelf scene={dropScene} />
        </div>

        {/* Filters and grid share a parent so the bar can stick for the whole shelf */}
        <div className="mt-8">
        <div
          ref={filterBarRef}
          className="z-20 -mx-4 bg-[#FAF5E9] px-4 py-3 sm:-mx-6 sm:px-6 lg:sticky lg:top-[76px] lg:-mx-8 lg:px-8"
        >
          <div
            role="tablist"
            aria-label="Filter products by category"
            className="aaro-scroll-none relative flex items-center gap-2 overflow-x-auto lg:flex-wrap"
          >
            <span
              ref={pillRef}
              aria-hidden="true"
              className="absolute top-0 left-0 rounded-full bg-[#123D28]"
            />
            {FILTER_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => chooseCategory(tab.id)}
                  className={`relative shrink-0 whitespace-nowrap rounded-full px-4 py-2.5 text-[13px] lg:py-2 font-semibold transition-colors ${
                    isActive
                      ? "border border-transparent text-[#FAF5E9]"
                      : "border border-[#123D28]/15 bg-white/75 text-[#1E2A20]/85 hover:border-[#123D28]/40 hover:bg-white"
                  }`}
                >
                  <span className="relative z-10 flex items-center gap-1.5">
                    <span>{tab.label}</span>
                    <span
                      className={`text-[13px] ${
                        isActive ? "text-[#FAF5E9]/85" : "text-[#4E5B50]"
                      }`}
                    >
                      ({tab.count})
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Complete Product Grid or Empty Fallback */}
        {filteredProducts.length === 0 ? (
          <div className="mt-12 rounded-[28px] border border-[#123D28]/12 bg-[#F0E6D3]/60 px-6 py-16 text-center">
            <h3 className="font-serif text-3xl font-semibold text-[#123D28]">
              No matching pantry items found
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#4E5B50]">
              We could not find products matching &ldquo;{searchQuery}&rdquo; in
              this category. Reset filters to explore all 24 Aaro Foods staples.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#123D28] px-6 py-3 text-sm font-semibold text-[#FAF5E9] transition-colors hover:bg-[#073B27]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              View All 24 Products
            </button>
          </div>
        ) : (
          <div className="relative mt-5 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout" initial={false}>
            {filteredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                scene={dropScene}
                className={isTrimmed ? trimClass(index) : ""}
                onEnquireProduct={openEnquiry}
              />
            ))}
            </AnimatePresence>
          </div>
        )}
        {isTrimmed && (
          <div className="mt-8 flex justify-center lg:hidden">
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-[#123D28] px-8 text-sm font-semibold text-[#123D28] transition-colors duration-300 hover:bg-[#123D28] hover:text-[#FAF5E9] sm:w-auto"
            >
              Show all {filteredProducts.length} packs
            </button>
          </div>
        )}
        </div>
      </div>
    </section>
  );
}

/** The oak board, and how far below its back edge the packs stand, in percent of the shelf's width. */
const SHELF = { width: 1700, height: 280, foot: 3.6 };

/** The five everyday staples drop onto a wooden shelf, and from there into their cards. */
function StapleShelf({ scene }: { scene: RefObject<DropScene> }) {
  return (
    <motion.div
      ref={(shelf: HTMLDivElement | null) => {
        scene.current.shelf = shelf;
      }}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.3 }}
    >
      <ul className="relative z-[1] flex items-end justify-center px-[3%]">
        {HERO_STAPLES.map((staple, i) => (
          <motion.li
            key={staple.id}
            variants={{
              hidden: { opacity: 0, y: -90, rotate: i % 2 ? 10 : -10 },
              shown: {
                opacity: 1,
                y: 0,
                rotate: 0,
                transition: { type: "spring", stiffness: 190, damping: 17, delay: i * 0.07 },
              },
            }}
            className="relative -mx-[1.2%] min-w-0 flex-1 hover:z-10 focus-within:z-10"
          >
            <ProductLink
              product={staple}
              aria-label={`View ${staple.name}`}
              className="group block w-full origin-bottom transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-3 hover:scale-[1.12] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123D28]"
            >
              <Image
                data-shelf-pack={staple.slug}
                src={staple.image}
                quality={PACK_QUALITY}
                alt=""
                width={400}
                height={437}
                // The shape of the tallest pack, so the shelf keeps its height while pictures load.
                className="block aspect-[400/437] w-full object-contain object-bottom"
              />
            </ProductLink>
          </motion.li>
        ))}
      </ul>
      {/* The packs stand on the top of the board, a little behind its front edge */}
      <Image
        src="/images/scenes/oak-shelf.webp"
        alt=""
        width={SHELF.width}
        height={SHELF.height}
        sizes="(min-width: 1280px) 700px, (min-width: 1024px) 54vw, 100vw"
        className="relative left-1/2 w-[108%] max-w-none -translate-x-1/2"
        style={{ marginTop: `-${SHELF.foot}%` }}
      />
      <p className="mt-1 text-center font-serif text-xl text-[#123D28] italic">
        The Everyday Five, our main pantry staples
      </p>
    </motion.div>
  );
}

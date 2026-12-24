"use client";

import { useRef } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { SectionLabel } from "@/components/ui/Kernel";
import { CATEGORIES, CategoryCardItem } from "@/data/categories";
import { CategorySlug, getProductsByCategory } from "@/data/products";
import { setCategory } from "@/hooks/useCategory";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { smoothstep } from "@/lib/math";
import { PACK_QUALITY } from "@/lib/pictures";

export function CategoryDiscoverySection() {
  const handleChoose = (category: CategorySlug) => {
    setCategory(category);
    scrollToTarget("#products", -74);
  };

  return (
    <section
      id="categories"
      className="ground relative overflow-x-clip py-16 before:bg-[#F8F1E1] sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end lg:gap-5">
          <div>
            <SectionLabel>Curated pantry collections</SectionLabel>
            <RevealHeading className="mt-2 font-serif text-4xl font-semibold tracking-tight text-[#123D28] sm:text-6xl">
              <Words>Explore Our Goodness</Words>
            </RevealHeading>
          </div>
          <Reveal className="max-w-md">
            <p className="text-base leading-relaxed text-[#4E5B50]">
              Discover a collection of wholesome essentials for your everyday
              kitchen. Select any category to filter our 24-product catalogue.
            </p>
          </Reveal>
        </div>

        <div className="mt-9 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-5 lg:grid-cols-12">
          {CATEGORIES.map((category, index) => (
            <CategoryCard
              key={category.id}
              category={category}
              isFeature={index < 2}
              column={index < 2 ? index : index - 2}
              onChoose={() => handleChoose(category.id)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoryCard({
  category,
  isFeature,
  column,
  onChoose,
}: {
  category: CategoryCardItem;
  isFeature: boolean;
  column: number;
  onChoose: () => void;
}) {
  const slotRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const packRef = useRef<HTMLDivElement>(null);
  /* Two more packs from the same range peek out from behind the first. */
  const backPacks = getProductsByCategory(category.id)
    .filter((p) => p.image !== category.image)
    .slice(0, 2);

  /* Card tips up off the shelf, then its pack keeps drifting at its own speed. */
  useScrollProgress(slotRef, (p) => {
    const rise = 1 - smoothstep((p - column * 0.035) / 0.34);
    if (cardRef.current) {
      cardRef.current.style.transform = rise
        ? `perspective(1400px) translateY(${rise * 90}px) rotateX(${rise * -22}deg)`
        : "";
    }
    if (packRef.current) {
      packRef.current.style.transform = `translateY(${(0.5 - p) * 46}px) rotate(${(0.5 - p) * 9}deg)`;
    }
  });

  return (
    <div ref={slotRef} className={isFeature ? "lg:col-span-6" : "lg:col-span-3"}>
      <div ref={cardRef} className="h-full origin-bottom">
        <button
          type="button"
          onClick={onChoose}
          style={{
            backgroundColor: `color-mix(in oklab, ${category.accentColor} 17%, #FBF4E4)`,
          }}
          className="group relative isolate flex h-full w-full flex-col overflow-hidden rounded-[22px] p-4 text-left sm:rounded-[28px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123D28] sm:p-7"
        >
          <div
            className={`flex w-full flex-1 justify-between gap-4 ${
              isFeature ? "flex-col lg:flex-row lg:items-center" : "flex-col"
            }`}
          >
            <div
              className={`relative z-10 flex flex-col justify-between ${
                isFeature ? "flex-1 lg:self-stretch lg:pr-3 xl:pr-7" : ""
              }`}
            >
              <div>
                <p className="text-[13px] font-semibold text-[#123D28]/75">
                  {category.count} {category.count === 1 ? "pack" : "packs"}
                </p>
                <h3
                  className={`mt-1 font-serif leading-[1.05] font-semibold text-[#123D28] ${
                    isFeature
                      ? "text-[1.55rem] sm:text-3xl lg:text-[2.1rem] xl:text-[2.6rem]"
                      : "text-[1.55rem] sm:text-3xl"
                  }`}
                >
                  {category.name}
                </h3>
                <p className="mt-2.5 hidden text-sm leading-relaxed text-[#1E2A20]/85 sm:block">
                  {category.description}
                </p>
              </div>
              <span className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#123D28] sm:mt-5 sm:text-sm">
                Browse range
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
              </span>
            </div>

            <div
              className={`relative shrink-0 self-center ${
                isFeature
                  ? "mt-auto h-32 w-32 sm:h-52 sm:w-52 lg:mt-0 lg:h-48 lg:w-48 xl:h-64 xl:w-64"
                  : "mt-auto h-32 w-32 sm:h-48 sm:w-48"
              }`}
            >
              {/* Accent disc floods the card on hover */}
              <div
                aria-hidden="true"
                style={{ backgroundColor: category.accentColor }}
                className="absolute inset-1 -z-10 rounded-full opacity-[0.2] transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[4.5]"
              />
              <div ref={packRef} className="relative h-full w-full">
                {backPacks.map((pack, i) => (
                  <Image
                    key={pack.id}
                    src={pack.image}
                    quality={PACK_QUALITY}
                    alt=""
                    width={400}
                    height={400}
                    className={`absolute inset-[9%] h-[82%] w-[82%] origin-bottom object-contain transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      i === 0
                        ? `-translate-x-[11%] -rotate-[8deg] ${isFeature ? "group-hover:-translate-x-[16%] group-hover:-rotate-[11deg]" : "group-hover:-translate-x-[27%] group-hover:-rotate-[16deg]"}`
                        : `translate-x-[11%] rotate-[8deg] ${isFeature ? "group-hover:translate-x-[16%] group-hover:rotate-[11deg]" : "group-hover:translate-x-[27%] group-hover:rotate-[16deg]"}`
                    }`}
                  />
                ))}
                <Image
                  src={category.image}
                  quality={PACK_QUALITY}
                  alt={`${category.name} pack`}
                  width={520}
                  height={520}
                  className="pouch-drop-shadow relative h-full w-full object-contain transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
                />
              </div>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}

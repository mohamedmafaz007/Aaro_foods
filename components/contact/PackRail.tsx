"use client";

import { memo, useRef } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { CollectionGroup, PRODUCTS, Product } from "@/data/products";
import { PACK_QUALITY } from "@/lib/pictures";

/** How many of each pack are wanted, by product id. */
export type Order = Record<string, number>;

const GROUPS: { label: string; collection: CollectionGroup }[] = [
  { label: "Everyday", collection: "Main Products" },
  { label: "Traditional rice", collection: "Traditional Rice Flours" },
  { label: "Millets and more", collection: "Millet & Speciality Flours" },
];

/** All 24 packs in one row: tap to take one, then set how many. Typing in the form leaves it alone. */
export const PackRail = memo(function PackRail({
  order,
  onChange,
}: {
  order: Order;
  /** `from` is the pack that was tapped. */
  onChange: (product: Product, count: number, from: HTMLElement) => void;
}) {
  const railRef = useRef<HTMLUListElement>(null);

  const slide = (left: number) => railRef.current?.scrollTo({ left, behavior: "smooth" });
  const page = (way: number) => {
    const rail = railRef.current;
    if (rail) slide(rail.scrollLeft + way * rail.clientWidth * 0.8);
  };
  const showGroup = (collection: CollectionGroup) => {
    const first = railRef.current?.querySelector<HTMLElement>(`[data-group="${collection}"]`);
    if (first) slide(first.offsetLeft - 4);
  };

  const arrow =
    "hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#123D28]/25 text-[#123D28] transition-colors hover:bg-[#123D28] hover:text-[#FAF5E9] sm:flex";

  return (
    <div>
      <div className="flex items-center gap-2">
        <div className="flex flex-1 flex-wrap gap-x-5 gap-y-1">
          {GROUPS.map(({ label, collection }) => (
            <button
              key={label}
              type="button"
              onClick={() => showGroup(collection)}
              className="py-1.5 text-[13px] font-semibold text-[#123D28] underline decoration-[#C98A2B]/60 decoration-2 underline-offset-[6px] transition-colors hover:decoration-[#123D28]"
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => page(-1)} aria-label="Earlier packs" className={arrow}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => page(1)} aria-label="More packs" className={arrow}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <ul
        ref={railRef}
        className="aaro-scroll-none relative -mx-5 mt-2 flex snap-x gap-1.5 overflow-x-auto overscroll-x-contain scroll-px-5 px-5 pt-1 pb-1 [mask-image:linear-gradient(90deg,transparent,black_1.25rem,black_calc(100%-2.5rem),transparent)] sm:-mx-8 sm:scroll-px-8 sm:px-8"
      >
        {PRODUCTS.map((product) => {
          const count = order[product.id] ?? 0;
          return (
            <li
              key={product.id}
              data-group={product.collection}
              style={{ backgroundColor: count ? product.tintBg : undefined }}
              className={`flex w-[7.1rem] shrink-0 snap-start flex-col rounded-2xl p-1.5 transition-[background-color,box-shadow] duration-300 ${
                count ? "shadow-[inset_0_0_0_1.5px_rgba(18,61,40,0.45)]" : ""
              }`}
            >
              <button
                type="button"
                onClick={(e) => onChange(product, count + 1, e.currentTarget)}
                aria-label={
                  count
                    ? `Add one more ${product.name}, ${count} chosen`
                    : `Add ${product.name} to the enquiry`
                }
                className="group/pack flex flex-1 flex-col items-center rounded-xl text-center focus-visible:outline-2 focus-visible:outline-[#123D28]"
              >
                <Image
                  src={product.image}
                  quality={PACK_QUALITY}
                  alt=""
                  width={160}
                  height={170}
                  sizes="96px"
                  className="h-[5.6rem] w-[5.6rem] object-contain drop-shadow-[0_6px_5px_rgba(60,40,10,0.28)] transition-transform duration-300 group-hover/pack:-translate-y-1 group-hover/pack:-rotate-2 group-active/pack:scale-95"
                />
                <span className="mt-1.5 flex flex-1 items-center text-[13px] leading-[1.2] font-semibold text-[#1E2A20]">
                  {product.name}
                </span>
              </button>
              <div className="mt-1.5 flex h-9 items-center justify-center">
                {count ? (
                  <div className="flex w-full items-center justify-between rounded-full bg-[#123D28] text-[#FAF5E9]">
                    <button
                      type="button"
                      onClick={(e) => onChange(product, count - 1, e.currentTarget)}
                      aria-label={`One fewer ${product.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FAF5E9]/15"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <output
                      aria-label={`${product.name} packs`}
                      className="text-[15px] font-bold tabular-nums"
                    >
                      {count}
                    </output>
                    <button
                      type="button"
                      onClick={(e) => onChange(product, count + 1, e.currentTarget)}
                      aria-label={`One more ${product.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FAF5E9]/15"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={(e) => onChange(product, 1, e.currentTarget)}
                    className="flex h-9 w-full items-center justify-center gap-1 rounded-full border border-[#123D28]/30 text-[13px] font-semibold text-[#123D28] transition-colors hover:border-[#123D28] hover:bg-[#123D28] hover:text-[#FAF5E9]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
});

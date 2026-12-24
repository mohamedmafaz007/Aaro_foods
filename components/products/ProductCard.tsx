"use client";

import { forwardRef, RefObject, useRef } from "react";
import Image from "next/image";
import { Eye, MessageSquare } from "lucide-react";
import { motion } from "motion/react";
import { PouchSheen } from "@/components/ui/PouchSheen";
import { Product } from "@/data/products";
import { DropScene, usePackDrop } from "@/hooks/usePackDrop";
import { PACK_QUALITY } from "@/lib/pictures";
import { ProductLink } from "./ProductLink";

interface ProductCardProps {
  product: Product;
  /** Position in the grid, used to stagger a row as it arrives. */
  index: number;
  /** Where the packs fall from. */
  scene: RefObject<DropScene>;
  className?: string;
  onEnquireProduct: (productName: string) => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export const ProductCard = forwardRef<HTMLDivElement, ProductCardProps>(
  function ProductCard({ product, index, scene, className = "", onEnquireProduct }, ref) {
    const delay = (index % 4) * 0.05;
    const cardRef = useRef<HTMLElement>(null);
    usePackDrop(cardRef, product, index, scene);
    return (
      <motion.div
        ref={ref}
        layout="position"
        exit={{ opacity: 0, scale: 0.94 }}
        transition={{ duration: 0.5, ease: EASE }}
        className={`h-full ${className}`}
      >
        <motion.article
          ref={cardRef}
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, amount: 0.05 }}
          variants={{
            hidden: { opacity: 0, y: 44 },
            shown: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, delay } },
          }}
          className="group flex h-full flex-col rounded-[22px] bg-[#FFFCF4] ring-1 ring-[#123D28]/10 transition-shadow duration-500 hover:shadow-[0_26px_54px_rgba(18,61,40,0.13)] hover:ring-[#D6A342]/70 sm:rounded-[26px]"
        >
          <ProductLink
            product={product}
            tabIndex={-1}
            aria-label={`Open ${product.name}`}
            style={{ backgroundColor: product.tintBg }}
            className="relative flex w-full cursor-pointer flex-col items-center rounded-t-[22px] px-3 pt-3 pb-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#123D28] sm:rounded-t-[26px] sm:px-6 sm:pt-5 sm:pb-6"
          >
            <span className="flex w-full items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-[13px] font-semibold text-[#123D28]">
                <span
                  aria-hidden="true"
                  className="inline-flex h-3 w-3 items-center justify-center border border-[#186F24]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#186F24]" />
                </span>
                {product.netWeight}
              </span>
              {product.isHeroStaple && (
                <span className="hidden rounded-full bg-[#123D28] px-2.5 py-1 text-[13px] font-semibold text-[#E4B65A] sm:inline-flex md:hidden xl:inline-flex">
                  Signature
                </span>
              )}
            </span>

            <span data-pack-slot className="relative my-2 block h-32 w-32 sm:my-3 sm:h-52 sm:w-52 lg:h-56 lg:w-56">
              <span
                aria-hidden="true"
                style={{ backgroundColor: product.accentHex }}
                className="absolute inset-3 rounded-full opacity-[0.12] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.22]"
              />
              <span
                data-pack-shadow
                aria-hidden="true"
                className="pouch-drop-shadow absolute inset-0"
              />
              <span data-pack-drop className="relative block h-full w-full origin-bottom">
                <span className="relative block h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-2 group-hover:scale-[1.06]">
                  <Image
                    src={product.image}
                    quality={PACK_QUALITY}
                    alt={`${product.name}, ${product.netWeight}`}
                    width={320}
                    height={320}
                    className="relative z-10 h-full w-full object-contain"
                  />
                  <PouchSheen src={product.image} size={320} />
                </span>
              </span>
              {/* Contained, so that raising dust never re-measures the grid */}
              <span
                data-pack-dust
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 contain-layout contain-size"
              />
            </span>
          </ProductLink>

          <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-5">
            <div>
              <h3 className="font-serif text-xl leading-tight font-semibold text-[#123D28] sm:text-[1.65rem]">
                {product.name}
              </h3>
              <p className="mt-1.5 hidden text-sm leading-relaxed text-[#4E5B50] sm:block">
                {product.shortDescription}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-[2.75rem_1fr] gap-2 sm:mt-5 xl:grid-cols-2">
              <ProductLink
                product={product}
                aria-label={`View ${product.name}`}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[#123D28]/25 px-2 xl:min-h-10 xl:px-3 text-[13px] font-semibold whitespace-nowrap text-[#123D28] transition-colors duration-300 hover:border-[#123D28] hover:bg-[#F0E6D3]"
              >
                <Eye className="h-4 w-4 shrink-0 xl:h-3.5 xl:w-3.5" />
                <span className="hidden xl:inline">View</span>
              </ProductLink>
              <button
                type="button"
                onClick={() => onEnquireProduct(product.name)}
                className="btn-fill inline-flex min-h-11 xl:min-h-10 items-center justify-center gap-1.5 rounded-full bg-[#123D28] px-3 text-[13px] font-semibold whitespace-nowrap text-[#FAF5E9]"
              >
                <MessageSquare className="hidden h-3.5 w-3.5 shrink-0 sm:block" />
                Enquire
              </button>
            </div>
          </div>
        </motion.article>
      </motion.div>
    );
  }
);

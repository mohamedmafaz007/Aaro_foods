"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight, Eye } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { GrainField } from "@/components/animations/GrainField";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { SectionLabel } from "@/components/ui/Kernel";
import { PouchSheen } from "@/components/ui/PouchSheen";
import { SHOWCASE_SPOTLIGHTS } from "@/data/brand";
import { PRODUCTS, Product } from "@/data/products";
import { usePointerTilt } from "@/hooks/usePointerTilt";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { smoothstep } from "@/lib/math";

interface InteractiveShowcaseSectionProps {
  onViewProduct: (product: Product) => void;
  onEnquireProduct: (productName: string) => void;
}

const packVariants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 130, rotateY: dir * 65, scale: 0.86 }),
  center: { opacity: 1, x: 0, rotateY: 0, scale: 1 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -130, rotateY: dir * -65, scale: 0.86 }),
};

export function InteractiveShowcaseSection({
  onViewProduct,
  onEnquireProduct,
}: InteractiveShowcaseSectionProps) {
  const [[activeIdx, direction], setActive] = useState<[number, number]>([0, 1]);
  const sectionRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const watermarkRef = useRef<HTMLDivElement>(null);
  const raysRef = useRef<HTMLDivElement>(null);
  const packAreaRef = useRef<HTMLDivElement>(null);
  const packRef = useRef<HTMLDivElement>(null);

  const items = useMemo(
    () =>
      SHOWCASE_SPOTLIGHTS.map((spotlight) => ({
        spotlight,
        product: PRODUCTS.find((p) => p.id === spotlight.productId) ?? PRODUCTS[0],
      })),
    []
  );
  const current = items[activeIdx];

  /* The dark room opens from a rounded card to full bleed, and closes again on the way out. */
  useScrollProgress(sectionRef, (p) => {
    const panel = panelRef.current;
    const section = sectionRef.current;
    if (!panel || !section) return;
    const travel = section.offsetHeight + window.innerHeight;
    const span = (window.innerHeight * 0.75) / travel;
    const closed = Math.max(1 - smoothstep(p / span), 1 - smoothstep((1 - p) / span));
    panel.style.clipPath = closed
      ? `inset(${closed * 3}% ${closed * 9}% round ${closed * 64}px)`
      : "none";
    if (watermarkRef.current) {
      watermarkRef.current.style.transform = `translate(${-50 + (0.5 - p) * 34}%, -50%)`;
    }
    if (raysRef.current) raysRef.current.style.transform = `rotate(${p * 95}deg)`;
  });

  usePointerTilt(packAreaRef, packRef, 12);

  return (
    <section ref={sectionRef} className="relative bg-[#FAF5E9] text-[#FAF5E9]">
      <div
        ref={panelRef}
        className="relative overflow-hidden bg-gradient-to-b from-[#123D28] via-[#0B3B25] to-[#073B27] py-20 sm:py-24 lg:py-28"
      >
        <div
          ref={watermarkRef}
          aria-hidden="true"
          style={{ transform: "translate(-50%, -50%)" }}
          className="pointer-events-none absolute top-1/2 left-1/2 font-serif will-change-transform text-[clamp(8rem,26vw,26rem)] leading-none font-bold whitespace-nowrap text-[#FAF5E9]/[0.04] select-none"
        >
          Aaro Foods
        </div>

        <GrainField tone="dark" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="order-2 lg:order-1 lg:col-span-6">
              <SectionLabel tone="dark">Flagship pantry spotlight</SectionLabel>
              <RevealHeading className="mt-3 font-serif text-4xl leading-[1.04] font-semibold tracking-tight text-[#FAF5E9] sm:text-6xl">
                <Words>Goodness That Belongs in</Words>{" "}
                <span className="block font-normal text-[#E4B65A] italic">
                  <Words>Every Kitchen.</Words>
                </span>
              </RevealHeading>

              <Reveal>
                <div
                  role="tablist"
                  aria-label="Spotlighted pantry staples"
                  className="mt-8 grid grid-cols-1 border-t border-[#FAF5E9]/15 sm:grid-cols-2 sm:gap-x-8"
                >
                  {items.map((item, idx) => {
                    const isSelected = idx === activeIdx;
                    return (
                      <button
                        key={item.product.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActive([idx, idx >= activeIdx ? 1 : -1])}
                        className={`group/tab relative border-b border-[#FAF5E9]/15 py-3.5 text-left transition-colors duration-300 ${
                          isSelected ? "text-[#FAF5E9]" : "text-[#FAF5E9]/75 hover:text-[#FAF5E9]"
                        }`}
                      >
                        <span
                          className={`block font-serif text-2xl leading-tight font-semibold transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isSelected ? "translate-x-5" : "group-hover/tab:translate-x-2"
                          }`}
                        >
                          {item.product.name}
                        </span>
                        {isSelected && (
                          <motion.span
                            layoutId="spotlightMarker"
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className="absolute inset-y-3.5 left-0 w-1 rounded-full bg-[#D6A342]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <motion.div
                  key={current.product.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-7 lg:min-h-[6.75rem]"
                >
                  <h3 className="max-w-xl font-serif text-[1.65rem] leading-tight font-medium text-[#FAF5E9]">
                    {current.spotlight.headline}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#FAF5E9]/80 sm:text-[15px]">
                    {current.spotlight.note}
                  </p>
                </motion.div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onViewProduct(current.product)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D6A342] px-6 py-3 text-sm font-semibold text-[#073B27] transition-colors duration-300 hover:bg-[#F0D49A]"
                  >
                    <Eye className="h-4 w-4" />
                    Inspect this pack
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnquireProduct(current.product.name)}
                    className="group inline-flex items-center gap-2 rounded-full border border-[#FAF5E9]/35 px-6 py-3 text-sm font-semibold text-[#FAF5E9] transition-colors duration-300 hover:border-[#D6A342] hover:text-[#E4B65A]"
                  >
                    Request enquiry
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                </div>
              </Reveal>
            </div>

            <div
              ref={packAreaRef}
              className="group relative order-1 flex items-center justify-center py-6 lg:order-2 lg:col-span-6 lg:min-h-[520px]"
            >
              <div
                ref={raysRef}
                aria-hidden="true"
                className="sun-rays will-change-transform pointer-events-none absolute top-1/2 left-1/2 -mt-[340px] -ml-[340px] h-[680px] w-[680px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute aspect-square w-[300px] rounded-full bg-[radial-gradient(circle_at_50%_35%,#E9BE66,#C98F2B)] sm:w-[400px]"
              />
              <div
                ref={packRef}
                className="relative z-10 aspect-[1140/1200] h-[300px] [transform-style:preserve-3d] sm:h-[420px]"
              >
                <AnimatePresence initial={false} custom={direction}>
                  <motion.div
                    key={current.product.id}
                    custom={direction}
                    variants={packVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0"
                  >
                    <Image
                      src={current.product.image}
                      alt={`${current.product.name} pack, ${current.product.netWeight}`}
                      width={640}
                      height={674}
                      className="pouch-drop-shadow-dark h-full w-full object-contain"
                    />
                    <PouchSheen src={current.product.image} size={640} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

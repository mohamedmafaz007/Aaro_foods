"use client";

import { ReactNode, useEffect, useRef } from "react";
import Image from "next/image";
import { motion, useInView } from "motion/react";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { SectionLabel } from "@/components/ui/Kernel";
import { TrustPillar, WHY_AARO_PILLARS } from "@/data/brand";
import { PRODUCTS, Product } from "@/data/products";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { smoothstep } from "@/lib/math";
import { PACK_QUALITY } from "@/lib/pictures";

const EASE = [0.16, 1, 0.3, 1] as const;

const [ALL, RICE, MILLET, PACKAGING] = WHY_AARO_PILLARS;
const byId = (ids: string[]) =>
  ids.map((id) => PRODUCTS.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));

const RICE_FAN = byId([
  "mappillai-samba-rice-flour",
  "black-rice-flour",
  "seeraga-samba-rice-flour",
  "karunguruvai-rice-flour",
  "kattuyanam-rice-flour",
]);
const MILLET_FAN = byId([
  "little-millet-flour",
  "kodo-millet-flour",
  "foxtail-millet-flour",
  "barnyard-millet-flour",
  "sorghum-jowar-flour",
]);
const LABEL_PACK = PRODUCTS[0];

/* What is printed on the front of the pack, in percent of the pack image. */
const CALLOUTS = [
  { label: "Vegetarian mark", x: 90.5, y: 15.5, side: "right" },
  { label: "Protein and fibre", x: 9.5, y: 60, side: "left" },
  { label: "Net weight", x: 68.5, y: 97, side: "right" },
] as const;

/** The four reasons, each shown with the packs that prove it. */
export function WhyAaroSection() {
  return (
    <section className="ground relative overflow-x-clip py-20 before:bg-[#F3EAD8] sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <SectionLabel>Why choose Aaro Foods</SectionLabel>
            <RevealHeading className="mt-2 max-w-3xl text-balance font-serif text-4xl leading-[1.05] font-semibold tracking-tight text-[#123D28] sm:text-6xl">
              <Words>{"Breadth, Authenticity & Honest Clarity."}</Words>
            </RevealHeading>
          </div>
          <Reveal className="max-w-sm">
            <p className="text-base leading-relaxed text-[#4E5B50]">
              Consistent packaging and wide grain diversity designed for modern
              everyday kitchens and retail pantries.
            </p>
          </Reveal>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
          <div className="grid gap-4 sm:gap-5 lg:col-span-7">
            <ShelfTile />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              <FanTile pillar={RICE} packs={RICE_FAN} className="bg-[#E3AE4C] text-[#0E3221]" />
              <FanTile
                pillar={MILLET}
                packs={MILLET_FAN}
                className="bg-[#2F6B38] text-[#FAF5E9]"
                delay={0.1}
              />
            </div>
          </div>
          <LabelTile />
        </div>
      </div>
    </section>
  );
}

function Tile({
  className,
  delay = 0,
  children,
}: {
  className: string;
  delay?: number;
  children: ReactNode;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 56, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.95, ease: EASE, delay }}
      className={`group relative overflow-hidden rounded-[28px] ${className}`}
    >
      {children}
    </motion.article>
  );
}

function Figure({ pillar, className = "" }: { pillar: TrustPillar; className?: string }) {
  return (
    <p
      className={`font-serif leading-[0.8] font-semibold lining-nums tracking-tight ${className}`}
    >
      <CountUp value={pillar.stat} />
      {pillar.statUnit && (
        <span className="ml-1.5 text-[0.45em] font-normal italic">{pillar.statUnit}</span>
      )}
    </p>
  );
}

/** All 24 packs pass along a shelf as the page scrolls. */
function ShelfTile() {
  const slotRef = useRef<HTMLDivElement>(null);
  const shelfRef = useRef<HTMLDivElement>(null);

  const travel = useRef(0);

  /* Measured only when the size changes, so scrolling never waits for layout. */
  useEffect(() => {
    const slot = slotRef.current;
    const shelf = shelfRef.current;
    if (!slot || !shelf) return;
    const observer = new ResizeObserver(() => {
      travel.current = Math.max(0, shelf.offsetWidth - slot.clientWidth);
    });
    observer.observe(slot);
    observer.observe(shelf);
    return () => observer.disconnect();
  }, []);

  useScrollProgress(slotRef, (p) => {
    if (shelfRef.current) {
      shelfRef.current.style.transform = `translate3d(${-travel.current * p}px, 0, 0)`;
    }
  });

  return (
    <Tile className="bg-[#123D28] text-[#FAF5E9]">
      <div className="flex flex-col gap-4 px-6 pt-8 sm:flex-row sm:items-end sm:gap-8 sm:px-8">
        <Figure pillar={ALL} className="text-[7.5rem] text-[#E4B65A] sm:text-[9rem]" />
        <div className="max-w-sm">
          <h3 className="font-serif text-3xl leading-tight font-semibold">{ALL.title}</h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[#FAF5E9]/85">
            {ALL.description}
          </p>
        </div>
      </div>
      <div ref={slotRef} className="mt-7 overflow-hidden border-b-[14px] border-[#B07A35]">
        <div ref={shelfRef} className="flex w-max items-end gap-3 will-change-transform px-6 pt-2 sm:px-8">
          {PRODUCTS.map((product) => (
            <Image
              key={product.id}
              src={product.image}
              quality={PACK_QUALITY}
              alt=""
              width={200}
              height={200}
              className="h-[6.5rem] w-auto object-contain sm:h-32"
            />
          ))}
        </div>
      </div>
    </Tile>
  );
}

/** Five packs open like a hand of cards; pointing at the tile spreads them wider. */
function FanTile({
  pillar,
  packs,
  className,
  delay,
}: {
  pillar: TrustPillar;
  packs: Product[];
  className: string;
  delay?: number;
}) {
  const fanRef = useRef<HTMLDivElement>(null);

  useScrollProgress(
    fanRef,
    (p) => fanRef.current?.style.setProperty("--open", String(smoothstep(p))),
    { start: "top 96%", end: "top 72%" }
  );

  return (
    <Tile className={className} delay={delay}>
      <div className="flex items-end gap-4 px-6 pt-7">
        <Figure pillar={pillar} className="text-[6rem]" />
        <h3 className="font-serif text-[1.7rem] leading-[1.05] font-semibold">
          {pillar.title}
        </h3>
      </div>
      <p className="px-6 pt-4 text-[15px] leading-relaxed opacity-90">{pillar.description}</p>
      <div
        ref={fanRef}
        aria-hidden="true"
        className="relative mt-5 h-40 [--open:1] [--wide:1] group-hover:[--wide:1.22]"
      >
        {packs.map((pack, i) => {
          const offset = i - (packs.length - 1) / 2;
          return (
            <div
              key={pack.id}
              style={{
                zIndex: 5 - Math.abs(offset),
                transform: `translateX(calc(-50% + ${offset * 3.35}rem * var(--open) * var(--wide))) translateY(calc(${Math.abs(offset) * 0.7}rem * var(--open))) rotate(calc(${offset * 9}deg * var(--open)))`,
              }}
              className="absolute top-1 left-1/2 w-36 origin-bottom transition-transform duration-500 ease-out"
            >
              <Image
                src={pack.image}
                quality={PACK_QUALITY}
                alt=""
                width={288}
                height={288}
                className="h-auto w-full shadow-[0_10px_18px_-8px_rgba(5,42,27,0.4)]"
              />
            </div>
          );
        })}
      </div>
    </Tile>
  );
}

/** One real pack with pointers to what its front tells you. */
function LabelTile() {
  return (
    <Tile className="flex flex-col bg-[#FFFCF4] text-[#123D28] lg:col-span-5" delay={0.12}>
      <div className="flex items-end gap-5 px-6 pt-8 sm:px-8">
        <Figure pillar={PACKAGING} className="text-[7.5rem] sm:text-[9rem]" />
        <h3 className="font-serif text-3xl leading-[1.05] font-semibold">{PACKAGING.title}</h3>
      </div>
      <p className="px-6 pt-5 text-[15px] leading-relaxed text-[#4E5B50] sm:px-8">
        {PACKAGING.description}
      </p>

      <div className="flex flex-1 items-center justify-center px-4 pt-12 pb-12 sm:max-lg:pt-20 sm:max-lg:pb-20 lg:pt-8 lg:pb-9">
        <div className="relative w-1/2 max-w-[18.5rem] [--reach:-52%] xl:w-[58%] xl:[--reach:-34%]">
          <div
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 aspect-square w-[136%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F4E2B8]"
          />
          <Image
            src={LABEL_PACK.image}
            quality={PACK_QUALITY}
            alt={`Front of the ${LABEL_PACK.name} pack`}
            width={640}
            height={674}
            className="pouch-drop-shadow relative h-auto w-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
          />
          {CALLOUTS.map((callout, i) => {
            const right = callout.side === "right";
            return (
              <motion.div
                key={callout.label}
                initial="hidden"
                whileInView="shown"
                viewport={{ once: true, amount: 1 }}
                transition={{ delayChildren: 0.35 + i * 0.22, staggerChildren: 0.14 }}
                style={{
                  top: `${callout.y}%`,
                  ...(right
                    ? { left: `${callout.x}%`, right: "var(--reach)" }
                    : { right: `${100 - callout.x}%`, left: "var(--reach)" }),
                }}
                className={`absolute flex h-0 items-center ${right ? "" : "flex-row-reverse"}`}
              >
                <motion.span
                  aria-hidden="true"
                  variants={{ hidden: { scale: 0 }, shown: { scale: 1 } }}
                  className="h-3 w-3 shrink-0 rounded-full border-[3px] border-[#FFFCF4] bg-[#123D28] shadow-[0_0_0_1.5px_#123D28]"
                />
                <motion.span
                  aria-hidden="true"
                  variants={{ hidden: { scaleX: 0 }, shown: { scaleX: 1 } }}
                  transition={{ duration: 0.6, ease: EASE }}
                  className={`h-[1.5px] min-w-3 flex-1 bg-[#123D28] ${right ? "origin-left" : "origin-right"}`}
                />
                <motion.span
                  variants={{ hidden: { opacity: 0 }, shown: { opacity: 1 } }}
                  className="w-[5.25rem] shrink-0 rounded-lg bg-[#123D28] px-1.5 py-1 text-center text-[13px] leading-tight font-semibold text-[#FAF5E9]"
                >
                  {callout.label}
                </motion.span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </Tile>
  );
}

function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    if (!inView) {
      el.textContent = "0";
      return;
    }
    const counter = { n: 0 };
    const tween = gsap.to(counter, {
      n: value,
      duration: 1.1,
      ease: "power3.out",
      onUpdate: () => {
        el.textContent = String(Math.round(counter.n));
      },
    });
    return () => {
      tween.kill();
    };
  }, [inView, value]);

  return (
    <>
      <span className="sr-only">{value}</span>
      <span ref={ref} aria-hidden="true">
        {value}
      </span>
    </>
  );
}

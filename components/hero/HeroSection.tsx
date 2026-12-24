"use client";

import { CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { ProductLink } from "@/components/products/ProductLink";
import { BRAND_INFO } from "@/data/brand";
import { HERO_STAPLES } from "@/data/products";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { backdrop } from "@/lib/backdrop";
import { gsap, prefersReducedMotion, STAGE_QUERY } from "@/lib/gsap";
import { clamp01, lerp, smoothstep, wrapCentered } from "@/lib/math";
import { packPlace, PICTURE_PER_PACK, TABLE } from "@/lib/table";
import { PACK_QUALITY } from "@/lib/pictures";
import { HERO_SCENE, HeroStage, RingState } from "./HeroStage";

interface HeroSectionProps {
  /** True once the splash curtain starts lifting. */
  introReady: boolean;
}

const TOTAL = HERO_STAPLES.length;

/** Pack pictures are this much wider than they are high. */
const PACK_SHAPE = 1140 / 1200;

/** The ring slows as each pack reaches the front, but never stops while you scroll. */
const withDwell = (v: number) => {
  const base = Math.floor(v);
  return lerp(v, base + smoothstep(v - base), 0.75);
};

/** Style of a pack on the ring, in fractions of its own size, so it needs no measuring. */
function packStyle(i: number, pos: number, lift: number): CSSProperties {
  const turn = (wrapCentered(i - pos, TOTAL) * Math.PI * 2) / TOTAL;
  const { right, down, scale } = packPlace(turn, lift);
  return {
    transform: `translate(${((right / PACK_SHAPE) * 100).toFixed(2)}%, ${(down * 100).toFixed(2)}%) scale(${scale.toFixed(4)})`,
    zIndex: Math.round(scale * 100),
  };
}

/** The part of the picture between its top and the foot of the front pack. */
const FOOT_LINE =
  (TABLE.horizon +
    (TABLE.lens * (TABLE.eye - TABLE.board.height)) / (TABLE.back - TABLE.pack.ring)) *
  TABLE.aspect;

const percent = (v: number) => `${(v * 100).toFixed(3)}%`;
const cropStyle = ([left, top, width, height]: number[]) => ({
  left: percent(left),
  top: percent(top),
  width: percent(width),
  height: percent(height),
});

export function HeroSection({ introReady }: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  /** True while the scene is drawn live, false while the plain pictures stand in for it. */
  const [live, setLive] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLImageElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const pouchRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const tickRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const touchX = useRef<number | null>(null);
  const activeRef = useRef(0);
  const ring = useRef<RingState>({
    pos: 0,
    lifts: HERO_STAPLES.map(() => 0),
    landed: HERO_STAPLES.map(() => 0),
  });

  const render = useCallback(() => {
    const { pos, lifts } = ring.current;
    pouchRefs.current.forEach((el, i) => {
      if (el) Object.assign(el.style, packStyle(i, pos, lifts[i]));
    });
    const next = ((Math.round(pos) % TOTAL) + TOTAL) % TOTAL;
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActiveIndex(next);
    }
  }, []);

  /* Scroll turns the board once around: five packs, ending back on the first. */
  useScrollProgress(
    sectionRef,
    (p) => {
      const v = p * TOTAL;
      gsap.killTweensOf(ring.current, "pos");
      ring.current.pos = withDwell(v);
      render();
      tickRefs.current.forEach((el, i) => {
        if (el) el.style.transform = `scaleX(${clamp01(v - i)})`;
      });
      if (hintRef.current) hintRef.current.style.opacity = String(1 - clamp01(p * 9));
    },
    { start: "top top", end: "bottom bottom", media: STAGE_QUERY }
  );

  /* The picture covers the whole screen, so the wheat falling behind it can rest. */
  useScrollProgress(sectionRef, (p) => backdrop.cover("hero", p < 1), {
    start: "top top",
    end: "bottom bottom",
  });
  useEffect(
    () => () => {
      backdrop.cover("hero", false);
    },
    []
  );

  const turnTo = useCallback(
    (index: number) => {
      const section = sectionRef.current;
      if (section && window.matchMedia(STAGE_QUERY).matches) {
        const range = section.offsetHeight - window.innerHeight;
        // The first pack sits at both ends of the scroll; go to the nearer one.
        const step =
          index === 0 && window.scrollY - section.offsetTop > range / 2 ? TOTAL : index;
        scrollToTarget(section.offsetTop + (range * step) / TOTAL, 0);
        return;
      }
      const { pos } = ring.current;
      gsap.to(ring.current, {
        pos: pos + wrapCentered(index - pos, TOTAL),
        duration: prefersReducedMotion() ? 0 : 1.1,
        ease: "power3.inOut",
        overwrite: "auto",
        onUpdate: render,
      });
    },
    [render]
  );

  const step = (delta: number) => {
    setAutoplay(false);
    turnTo((activeRef.current + delta + TOTAL) % TOTAL);
  };

  /* Phones and tablets have no scroll scene, so the board turns by itself. */
  useEffect(() => {
    if (!introReady || !autoplay || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      if (document.hidden || window.matchMedia(STAGE_QUERY).matches) return;
      turnTo((activeRef.current + 1) % TOTAL);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [autoplay, introReady, turnTo]);

  /* The packs come down onto the board one after another as the opening lifts. */
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const { lifts, landed } = ring.current;
    if (!introReady) {
      lifts.fill(0.75);
      render();
      return;
    }
    const drop = gsap.timeline({ onUpdate: render });
    // From the back of the ring to the front, so each one is seen landing.
    [2, 3, 1, 4, 0].forEach((i, order) => {
      const at = 0.1 + order * 0.13;
      drop
        .fromTo(lifts, { [i]: 0.75 }, { [i]: 0, duration: 0.5, ease: "power2.in" }, at)
        .call(() => landed[i]++, undefined, at + 0.5)
        .to(lifts, { [i]: 0.014, duration: 0.1, ease: "power2.out" }, at + 0.5)
        .to(lifts, { [i]: 0, duration: 0.11, ease: "power2.in" }, at + 0.6);
    });
    return () => {
      drop.kill();
      lifts.fill(0);
      render();
    };
  }, [introReady, render]);

  const activeProduct = HERO_STAPLES[activeIndex];
  const roundButton =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#FAF5E9]/40 bg-[#1E140A]/45 text-[#FAF5E9] transition-colors duration-300 hover:bg-[#FAF5E9] hover:text-[#123D28] lg:h-10 lg:w-10";

  return (
    <section
      id="home"
      data-scroll-scene
      ref={sectionRef}
      className="relative bg-[#EDEAE2] stage:h-[250vh]"
    >
      <div
        ref={stageRef}
        data-flight-stage="from"
        className="relative overflow-clip pt-24 [--foot:3.5rem] [--middle:50%] [--pack:min(66vw,17rem)] sm:[--pack:21rem] lg:flex lg:h-[max(100svh,37rem)] lg:flex-col lg:pt-20 lg:[--copy:calc(100vw-var(--pack)*2.3-max(2rem,50vw-38rem))] lg:[--foot:clamp(8.5rem,20svh,13rem)] lg:[--middle:calc(100%-var(--pack)*1.12)] lg:[--pack:max(min(49svh,25vw,36rem),22.5vw)] stage:sticky stage:top-0"
      >
        {/* Words, in the mist over the field */}
        <div className="pointer-events-none relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:flex lg:flex-1 lg:items-center lg:px-8 lg:pb-[calc(var(--foot)+1.1rem)]">
          <div className="pointer-events-auto lg:w-[var(--copy)]">
            {/* As large as fits the space beside the packs, on three lines or on four */}
            <RevealHeading
              as="h1"
              play={introReady}
              className="font-serif text-5xl leading-[0.94] sm:text-7xl lg:text-[clamp(2.75rem,max(min(var(--copy)/7.35,(80svh-19.5rem)/2.9),min(var(--copy)/5.3,19.6svh-5.6rem)),7rem)] font-semibold tracking-[-0.03em] text-[#0E3221]"
            >
              <Words>{BRAND_INFO.heroHeadlineTop}</Words>
              <span className="mt-1 block font-medium text-balance text-[#1C5534] italic">
                {/* The last two words stay together on one line */}
                <Words>{BRAND_INFO.heroHeadlineAccent.replace("Your ", "Your\u00a0")}</Words>
              </span>
            </RevealHeading>

            <Reveal play={introReady} delay={0.3}>
              <p className="mt-5 max-w-[36rem] text-base leading-relaxed font-medium text-[#132019] sm:text-[17px] short:mt-4">
                {BRAND_INFO.heroSubheadline}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-2.5 sm:gap-3.5 short:mt-5">
                <button
                  type="button"
                  onClick={() => scrollToTarget("#products", -76)}
                  className="btn-fill group inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#123D28] px-4 py-3.5 text-[13px] font-semibold whitespace-nowrap text-[#FAF5E9] shadow-[0_14px_30px_rgba(18,61,40,0.28)] sm:flex-none sm:gap-2.5 sm:px-7 sm:text-sm lg:px-5 xl:px-7"
                >
                  Explore our products
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToTarget("#story-pin", 0)}
                  className="flex-1 rounded-full bg-[#FFFBF0] px-4 py-3.5 text-[13px] font-semibold whitespace-nowrap text-[#123D28] shadow-[0_10px_26px_rgba(94,60,20,0.18)] ring-1 ring-[#123D28]/15 transition-colors duration-300 hover:bg-white sm:flex-none sm:px-6 sm:text-sm lg:px-4.5 xl:px-6"
                >
                  Discover our story
                </button>
              </div>
            </Reveal>
          </div>
        </div>

        {/* The table. Everything on it is placed from the foot of the front pack. */}
        <div
          onPointerDown={() => setAutoplay(false)}
          onTouchStart={(e) => {
            touchX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
          }}
          className="relative mt-12 h-[calc(var(--pack)+var(--foot))] touch-pan-y lg:pointer-events-none lg:absolute lg:inset-0 lg:mt-0 lg:h-auto"
        >
          <div className="absolute bottom-[var(--foot)] left-[var(--middle)]">
            <div
              aria-hidden="true"
              style={{
                width: `calc(var(--pack) * ${PICTURE_PER_PACK.toFixed(4)})`,
                left: `calc(var(--pack) * ${(-PICTURE_PER_PACK * TABLE.centre).toFixed(4)})`,
                top: `calc(var(--pack) * ${((-PICTURE_PER_PACK / TABLE.aspect) * FOOT_LINE).toFixed(4)})`,
                aspectRatio: TABLE.aspect,
              }}
              className="absolute max-w-none"
            >
              {/* These two are also what the live scene is painted with. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO_SCENE.field}
                alt=""
                fetchPriority="high"
                className="absolute top-0 left-[-25%] h-full w-[150%] max-w-none [mask-image:linear-gradient(transparent,black_16%)]"
              />
              <picture>
                <source media="(max-width: 639px)" srcSet={HERO_SCENE.tableSmall} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={tableRef}
                  src={HERO_SCENE.table}
                  alt=""
                  fetchPriority="high"
                  className="absolute top-[66%] left-0 h-[34%] w-full max-w-none max-sm:left-[47%] max-sm:w-[47%]"
                />
              </picture>
              <div className="absolute top-[99.5%] left-[-50%] h-[60%] w-[200%] bg-[#1B120A]" />
            </div>
          </div>

          <div className="absolute bottom-[var(--foot)] left-[var(--middle)] z-[3]">
            {/* The box the front pack fills; the flying pack is measured from it */}
            <div
              ref={slotRef}
              data-flight-slot="from"
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-[calc(var(--pack)*-0.475)] h-[var(--pack)] w-[calc(var(--pack)*0.95)]"
            />
            {HERO_STAPLES.map((staple, i) => {
              const isActive = i === activeIndex;
              return (
                <ProductLink
                  key={staple.id}
                  product={staple}
                  ref={(el) => {
                    pouchRefs.current[i] = el;
                  }}
                  data-flight-pack={i === 0 ? "from" : undefined}
                  onClick={(e) => {
                    if (isActive) return;
                    e.preventDefault();
                    turnTo(i);
                  }}
                  aria-label={
                    isActive ? `View ${staple.name} details` : `Bring ${staple.name} to front`
                  }
                  style={packStyle(i, 0, 0)}
                  className="pointer-events-auto absolute bottom-0 left-[calc(var(--pack)*-0.475)] h-[var(--pack)] w-[calc(var(--pack)*0.95)] origin-bottom cursor-pointer will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123D28]"
                >
                  <Image
                    src={staple.image}
                    quality={PACK_QUALITY}
                    alt={`${staple.name} pack`}
                    width={640}
                    height={674}
                    priority={i === 0}
                    loading={i === 0 ? undefined : "eager"}
                    className={`h-full w-full object-contain object-bottom ${live ? "opacity-0" : ""}`}
                  />
                </ProductLink>
              );
            })}
          </div>
        </div>

        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1]">
          <HeroStage
            root={stageRef}
            slot={slotRef}
            packs={pouchRefs}
            table={tableRef}
            ring={ring}
            active={activeIndex}
            ready={introReady && live}
            onLive={setLive}
          />
        </div>

        {/* Mist behind the words, and shade along the front of the table */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] hidden bg-[linear-gradient(90deg,rgba(251,243,224,0.78),rgba(251,243,224,0.64)_calc(var(--middle)-var(--pack)*1.28),rgba(251,243,224,0.32)_calc(var(--middle)-var(--pack)*0.94),rgba(251,243,224,0.1)_calc(var(--middle)-var(--pack)*0.66),rgba(251,243,224,0)_calc(var(--middle)-var(--pack)*0.34))] [mask-image:linear-gradient(black_calc(100%-var(--foot)-var(--pack)*0.42),transparent_calc(100%-var(--foot)-var(--pack)*0.22))] lg:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[calc(var(--foot)*0.9)] bg-[linear-gradient(transparent,rgba(27,18,10,0.8)_42%,rgba(27,18,10,0.95))] max-lg:hidden"
        />

        {/* What is in front right now, and the way to the others */}
        <div className="relative z-20 bg-[linear-gradient(transparent,rgba(27,18,10,0.86)_4.5rem,#1B120A)] px-4 pt-3 pb-9 text-[#FAF5E9] sm:px-6 lg:absolute lg:inset-x-0 lg:bottom-0 lg:bg-none lg:p-0">
          <Reveal
            play={introReady}
            delay={0.5}
            className="mx-auto flex max-w-7xl flex-col gap-5 lg:h-[calc(var(--foot)*0.72)] lg:flex-row lg:items-center lg:justify-between lg:gap-10 lg:px-8"
          >
            <motion.div
              key={activeProduct.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-between gap-6 max-lg:pt-3 lg:justify-start"
            >
              <div className="max-w-[24rem]">
                <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 font-serif text-[1.7rem] leading-none font-semibold text-[#FFF6E0]">
                  {activeProduct.name}
                  <span className="font-sans text-[13px] font-medium text-[#FAF5E9]/85">
                    {activeProduct.netWeight}
                  </span>
                </p>
                <p className="mt-1.5 text-[13px] leading-snug text-[#FAF5E9]/90 lg:max-xl:hidden">
                  {activeProduct.shortDescription}
                </p>
              </div>
              <ProductLink
                product={activeProduct}
                className="shrink-0 rounded-full bg-[#F0C66B] px-5 py-2.5 text-[13px] font-semibold text-[#1B120A] transition-colors duration-300 hover:bg-[#FFE09A]"
              >
                See this pack
              </ProductLink>
            </motion.div>

            <div className="flex flex-col gap-2.5 lg:items-end">
              <div className="flex items-center gap-2 max-lg:justify-center">
                <button type="button" onClick={() => step(-1)} aria-label="Previous pack" className={roundButton}>
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex flex-wrap items-center justify-center gap-1.5 lg:flex-nowrap">
                  {HERO_STAPLES.map((staple, index) => (
                    <button
                      key={staple.id}
                      type="button"
                      aria-pressed={index === activeIndex}
                      onClick={() => {
                        setAutoplay(false);
                        turnTo(index);
                      }}
                      className={`relative overflow-hidden rounded-full border px-3.5 py-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors duration-300 lg:py-2 ${
                        index === activeIndex
                          ? "border-[#FAF5E9] bg-[#FAF5E9] text-[#123D28]"
                          : "border-[#FAF5E9]/35 bg-[#1E140A]/45 text-[#FAF5E9] hover:border-[#FAF5E9]/80"
                      }`}
                    >
                      {staple.name}
                      {/* Fills as you scroll past this pack */}
                      <span
                        ref={(el) => {
                          tickRefs.current[index] = el;
                        }}
                        aria-hidden="true"
                        style={{ backgroundColor: staple.accentHex, transform: "scaleX(0)" }}
                        className="absolute inset-x-0 bottom-0 hidden h-[3px] origin-left stage:block"
                      />
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => step(1)} aria-label="Next pack" className={roundButton}>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <p
                ref={hintRef}
                className="hidden items-center gap-2 text-[13px] font-medium text-[#FAF5E9]/85 stage:flex"
              >
                Scroll to turn the board
                <ArrowDown className="scroll-hint h-3.5 w-3.5" />
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

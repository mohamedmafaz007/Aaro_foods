"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { GrainField } from "@/components/animations/GrainField";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { BRAND_INFO } from "@/data/brand";
import { HERO_STAPLES, Product } from "@/data/products";
import { usePointerTilt } from "@/hooks/usePointerTilt";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { gsap, prefersReducedMotion, STAGE_QUERY } from "@/lib/gsap";
import { clamp01, lerp, smoothstep, wrapCentered } from "@/lib/math";

interface HeroSectionProps {
  /** True once the splash curtain starts lifting. */
  introReady: boolean;
  onSelectProduct: (product: Product) => void;
}

const TOTAL = HERO_STAPLES.length;

/** The ring slows as each pack reaches the front, but never stops while you scroll. */
const withDwell = (v: number) => {
  const base = Math.floor(v);
  return lerp(v, base + smoothstep(v - base), 0.75);
};

export function HeroSection({ introReady, onSelectProduct }: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(true);

  const sectionRef = useRef<HTMLElement>(null);
  const showcaseRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const pouchRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tickRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const touchX = useRef<number | null>(null);

  /** pos: which pack faces front, as a float. spread: 0 = stacked, 1 = full ring. */
  const ring = useRef({ pos: 0, spread: 1 });
  const activeRef = useRef(0);
  const size = useRef({ width: 520, height: 400 });

  const render = useCallback(() => {
    const { pos, spread } = ring.current;
    const { width, height } = size.current;
    // Side packs may lean slightly past the column, never far enough to cover the copy.
    const radius = Math.min(width * 0.56 - height * 0.28, height * 0.72);

    pouchRefs.current.forEach((el, i) => {
      if (!el) return;
      const d = wrapCentered(i - pos, TOTAL);
      const theta = d * ((Math.PI * 2) / TOTAL);
      const depth = (Math.cos(theta) + 1) / 2;
      const scale = lerp(0.4, 1, Math.pow(depth, 1.6));
      const x = Math.sin(theta) * radius * spread;
      const y = -(1 - depth) * height * 0.2 * spread;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      el.style.zIndex = String(Math.round(depth * 100));
    });

    const from = ((Math.floor(pos) % TOTAL) + TOTAL) % TOTAL;
    discRef.current?.style.setProperty(
      "--tone",
      gsap.utils.interpolate(
        HERO_STAPLES[from].accentHex,
        HERO_STAPLES[(from + 1) % TOTAL].accentHex,
        pos - Math.floor(pos)
      )
    );

    const next = ((Math.round(pos) % TOTAL) + TOTAL) % TOTAL;
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActiveIndex(next);
    }
  }, []);

  useEffect(() => {
    const measure = () => {
      size.current = {
        width: showcaseRef.current?.clientWidth ?? 520,
        height: ringRef.current?.clientHeight ?? 400,
      };
      render();
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (showcaseRef.current) observer.observe(showcaseRef.current);
    return () => observer.disconnect();
  }, [render]);

  /* Scroll turns the ring once around: five packs, ending back on the first. */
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
      if (discRef.current) {
        discRef.current.style.transform = `scale(${1 + p * 0.1}) rotate(${p * 160}deg)`;
      }
    },
    { start: "top top", end: "bottom bottom", media: STAGE_QUERY }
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
        duration: prefersReducedMotion() ? 0 : 0.9,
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

  /* Phones and tablets have no scroll scene, so the ring turns by itself. */
  useEffect(() => {
    if (!introReady || !autoplay || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      if (document.hidden || window.matchMedia(STAGE_QUERY).matches) return;
      turnTo((activeRef.current + 1) % TOTAL);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [autoplay, introReady, turnTo]);

  /* Intro: packs fan out from a single stack as the splash lifts. */
  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (!introReady) {
      ring.current.spread = 0;
      render();
      return;
    }
    const tween = gsap.to(ring.current, {
      spread: 1,
      duration: 1.5,
      delay: 0.15,
      ease: "expo.out",
      onUpdate: render,
    });
    return () => {
      tween.kill();
    };
  }, [introReady, render]);

  usePointerTilt(showcaseRef, ringRef, 5);

  const activeProduct = HERO_STAPLES[activeIndex];

  return (
    <section
      id="home"
      data-scroll-scene
      ref={sectionRef}
      className="relative bg-gradient-to-b from-[#F6EBD3] via-[#F9F1E0] to-[#FAF5E9] stage:h-[250vh]"
    >
      <div
        data-flight-stage="from"
        className="relative flex min-h-[92vh] flex-col overflow-x-clip pt-24 pb-10 stage:sticky stage:top-0 stage:h-screen stage:min-h-0 stage:pt-20 stage:pb-0"
      >
        <GrainField tone="light" />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-6 lg:px-8">
          {/* Copy */}
          <div className="lg:col-span-6">
            <Reveal play={introReady} y={14}>
              <p className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-[#D6A342]/50 bg-[#FAF5E9]/85 px-4 py-1.5 text-[13px] font-semibold text-[#123D28]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#397A3D]" />
                {BRAND_INFO.heroEyebrow}
              </p>
            </Reveal>

            <RevealHeading
              as="h1"
              play={introReady}
              className="mt-5 font-serif text-[clamp(2.9rem,min(5.2vw,11.4vh),5rem)] leading-[0.98] font-semibold tracking-[-0.025em] text-[#123D28]"
            >
              <Words>{BRAND_INFO.heroHeadlineTop}</Words>
              <span className="mt-1 block font-normal text-balance text-[#397A3D] italic">
                <Words>{BRAND_INFO.heroHeadlineAccent}</Words>
              </span>
            </RevealHeading>

            <Reveal play={introReady} delay={0.3}>
              <p className="mt-5 max-w-[34rem] text-base leading-relaxed text-[#1E2A20]/85 sm:text-[17px]">
                {BRAND_INFO.heroSubheadline}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-2.5 sm:gap-3.5 short:mt-5">
                <button
                  type="button"
                  onClick={() => scrollToTarget("#products", -76)}
                  className="btn-fill group inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#123D28] px-4 py-3.5 text-[13px] font-semibold whitespace-nowrap sm:flex-none sm:gap-2.5 sm:px-7 sm:text-sm text-[#FAF5E9] shadow-[0_14px_30px_rgba(18,61,40,0.22)]"
                >
                  Explore our products
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToTarget("#story-pin", 0)}
                  className="flex-1 rounded-full border border-[#123D28]/30 px-4 py-3.5 text-[13px] font-semibold whitespace-nowrap sm:flex-none sm:px-6 sm:text-sm text-[#123D28] transition-colors duration-300 hover:border-[#123D28] hover:bg-white/60"
                >
                  Discover our story
                </button>
              </div>
            </Reveal>

            {/* What is in front right now */}
            <Reveal play={introReady} delay={0.45} className="mt-8 hidden lg:block short:mt-5">
              <div aria-hidden="true" className="flex gap-1.5">
                {HERO_STAPLES.map((staple, i) => (
                  <span
                    key={staple.id}
                    className="h-[3px] flex-1 overflow-hidden rounded-full bg-[#123D28]/12"
                  >
                    <span
                      ref={(el) => {
                        tickRefs.current[i] = el;
                      }}
                      style={{ backgroundColor: staple.accentHex, transform: "scaleX(0)" }}
                      className="block h-full origin-left rounded-full"
                    />
                  </span>
                ))}
              </div>
              <div className="mt-3.5 flex items-center justify-between gap-6">
                <motion.div
                  key={activeProduct.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                >
                  <p className="font-serif text-2xl leading-tight font-semibold text-[#123D28]">
                    {activeProduct.name}
                    <span className="ml-2.5 font-sans text-[13px] font-medium text-[#4E5B50]">
                      {activeProduct.netWeight}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-[#4E5B50] short:hidden">
                    {activeProduct.shortDescription}
                  </p>
                </motion.div>
                <button
                  type="button"
                  onClick={() => onSelectProduct(activeProduct)}
                  className="shrink-0 rounded-full border border-[#123D28]/25 bg-white/70 px-4 py-2 text-[13px] font-semibold text-[#123D28] transition-colors duration-300 hover:bg-[#123D28] hover:text-[#FAF5E9]"
                >
                  Inspect pack
                </button>
              </div>
            </Reveal>
          </div>

          {/* Pack ring */}
          <div
            ref={showcaseRef}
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
            className="relative flex touch-pan-y flex-col items-center lg:col-span-6"
          >
            <div className="relative flex h-[300px] w-full items-end justify-center sm:h-[400px] lg:h-[min(58vh,36vw,540px)]">
              {/* Sun disc, tinted by whichever pack is in front */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  ref={discRef}
                  aria-hidden="true"
                  className="hero-disc aspect-square h-[104%] rounded-full will-change-transform"
                />
              </div>

              <div ref={ringRef} className="relative flex h-full w-full items-end justify-center">
                {/* Untransformed slot the flying pack is measured from */}
                <div
                  data-flight-slot="from"
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-[5%] aspect-[1140/1200] h-[84%]"
                />
                {HERO_STAPLES.map((staple, i) => {
                  const isActive = i === activeIndex;
                  return (
                    <button
                      key={staple.id}
                      ref={(el) => {
                        pouchRefs.current[i] = el;
                      }}
                      data-flight-pack={i === 0 ? "from" : undefined}
                      type="button"
                      onClick={() => (isActive ? onSelectProduct(staple) : turnTo(i))}
                      aria-label={
                        isActive ? `View ${staple.name} details` : `Bring ${staple.name} to front`
                      }
                      className="group absolute bottom-[5%] aspect-[1140/1200] h-[84%] origin-bottom cursor-pointer will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123D28]"
                    >
                      <Image
                        src={staple.image}
                        alt={`${staple.name} pack`}
                        width={640}
                        height={674}
                        priority={i === 0}
                        loading={i === 0 ? undefined : "eager"}
                        className="pouch-drop-shadow h-full w-full object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative z-20 mt-5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous pack"
                className="flex h-11 w-11 shrink-0 lg:h-9 lg:w-9 items-center justify-center rounded-full border border-[#123D28]/20 bg-[#FAF5E9]/85 text-[#123D28] transition-colors duration-300 hover:bg-[#123D28] hover:text-[#FAF5E9]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {HERO_STAPLES.map((staple, index) => (
                  <button
                    key={staple.id}
                    type="button"
                    aria-pressed={index === activeIndex}
                    onClick={() => {
                      setAutoplay(false);
                      turnTo(index);
                    }}
                    className={`rounded-full border px-3 py-2.5 text-[13px] lg:py-1.5 font-semibold whitespace-nowrap transition-colors duration-300 ${
                      index === activeIndex
                        ? "border-[#123D28] bg-[#123D28] text-[#FAF5E9]"
                        : "border-[#123D28]/15 bg-[#FAF5E9]/80 text-[#1E2A20]/85 hover:border-[#123D28]/45"
                    }`}
                  >
                    {staple.name}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next pack"
                className="flex h-11 w-11 shrink-0 lg:h-9 lg:w-9 items-center justify-center rounded-full border border-[#123D28]/20 bg-[#FAF5E9]/85 text-[#123D28] transition-colors duration-300 hover:bg-[#123D28] hover:text-[#FAF5E9]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div
              ref={hintRef}
              className="mt-4 hidden items-center gap-2 text-[13px] font-medium text-[#123D28]/80 stage:flex"
            >
              Scroll to turn the shelf
              <ArrowDown className="scroll-hint h-3.5 w-3.5" />
            </div>

            <div className="mt-6 flex w-full items-center justify-between gap-4 border-t border-[#123D28]/15 pt-4 lg:hidden">
              <div>
                <p className="font-serif text-xl font-semibold text-[#123D28]">
                  {activeProduct.name}
                </p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-[#4E5B50]">
                  {activeProduct.shortDescription}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectProduct(activeProduct)}
                className="shrink-0 rounded-full border border-[#123D28]/25 bg-white/70 px-5 py-2.5 text-[13px] font-semibold text-[#123D28]"
              >
                Inspect
              </button>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

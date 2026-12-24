"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, MapPin } from "lucide-react";
import { RevealHeading, Words } from "@/components/animations/Reveal";
import { ProductLink } from "@/components/products/ProductLink";
import { SectionLabel } from "@/components/ui/Kernel";
import { BRAND_INFO, KITCHEN_MOMENTS } from "@/data/brand";
import { PRODUCTS, Product } from "@/data/products";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { backdrop } from "@/lib/backdrop";
import { gsap, prefersReducedMotion, STAGE_QUERY } from "@/lib/gsap";
import { clamp01, lerp } from "@/lib/math";
import { PACK_QUALITY } from "@/lib/pictures";
import { COUNTER_PHOTO, Daylight, KitchenLight } from "./KitchenLight";

const LEAD =
  "At Aaro Foods, we believe nourishing meals begin with reliable everyday pantry essentials.";

const MOMENTS = KITCHEN_MOMENTS.map((moment) => ({
  ...moment,
  packs: moment.productIds
    .map((id) => PRODUCTS.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p)),
}));
const COUNT = MOMENTS.length;
/** Scrolling spends this much of the scene resting on the first and the last light. */
const REST = 0.1;

/**
 * One day at a kitchen counter. Nothing on it moves: the sun crosses the wall and
 * reaches each pair of packs at the time of day they are cooked.
 */
export function BrandStorySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const leadRef = useRef<HTMLParagraphElement>(null);
  const daylight = useRef<Daylight>({ day: 0, pan: 0 });
  const touched = useRef(false);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  /** The scene draws the packs itself, so the plain pictures step back. */
  const [live, setLive] = useState(false);

  /** at runs from 0, the first moment, to COUNT - 1, the last. */
  const render = useCallback((at: number) => {
    daylight.current.day = at / (COUNT - 1);
    daylight.current.pan = at;
    if (trackRef.current) trackRef.current.style.setProperty("--at", String(at));
    barRefs.current.forEach((el, i) => {
      if (el) el.style.transform = `scaleX(${clamp01(1 - Math.abs(at - i) * 1.25)})`;
    });
    const next = Math.round(at);
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActive(next);
    }
  }, []);

  const playTo = useCallback(
    (index: number) => {
      gsap.killTweensOf(daylight.current);
      if (prefersReducedMotion()) {
        render(index);
        return;
      }
      gsap.to(daylight.current, {
        pan: index,
        duration: 1.7,
        ease: "sine.inOut",
        onUpdate: () => render(daylight.current.pan),
      });
    },
    [render]
  );

  /* Large screens: the day follows the scroll. */
  useScrollProgress(
    sectionRef,
    (p) => {
      backdrop.cover("story", p > 0 && p < 1);
      render(clamp01((p - REST) / (1 - REST * 2)) * (COUNT - 1));
    },
    { start: "top top", end: "bottom bottom", media: STAGE_QUERY }
  );
  useEffect(
    () => () => {
      backdrop.cover("story", false);
    },
    []
  );

  /* Phones and tablets: the day passes on its own until a moment is tapped. */
  useEffect(() => {
    if (window.matchMedia(STAGE_QUERY).matches) return;
    render(0);
    if (prefersReducedMotion() || !roomRef.current) return;
    let visible = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.6 }
    );
    observer.observe(roomRef.current);
    const timer = window.setInterval(() => {
      if (window.matchMedia(STAGE_QUERY).matches) return;
      if (visible && !touched.current) playTo((activeRef.current + 1) % COUNT);
    }, 4600);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [playTo, render]);

  /* The opening line inks in word by word as it is read. */
  useScrollProgress(
    leadRef,
    (p) => {
      const words = leadRef.current?.querySelectorAll<HTMLElement>("[data-word]");
      words?.forEach((word, i) => {
        word.style.opacity = String(lerp(0.22, 1, clamp01(p * (words.length + 4) - i)));
      });
    },
    { start: "top 95%", end: "top 45%" }
  );

  const goTo = (index: number) => {
    const section = sectionRef.current;
    if (section && window.matchMedia(STAGE_QUERY).matches) {
      const range = section.offsetHeight - window.innerHeight;
      const top = section.getBoundingClientRect().top + window.scrollY;
      const p = REST + (index / (COUNT - 1)) * (1 - REST * 2);
      scrollToTarget(top + range * p, 0);
      return;
    }
    touched.current = true;
    playTo(index);
  };

  return (
    <section id="about" data-scroll-scene ref={sectionRef} className="relative stage:h-[260vh]">
      <div className="relative pt-16 pb-14 sm:pt-20 stage:sticky stage:top-0 stage:flex stage:h-screen stage:flex-col stage:overflow-hidden stage:pt-[max(5.5rem,11vh)] stage:pb-0 short:pt-[5.25rem]">
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:grid lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-12 lg:px-8">
          <div>
            <SectionLabel tone="wall">About Aaro Foods</SectionLabel>
            <RevealHeading className="mt-2 font-serif text-[2.6rem] leading-[0.98] font-semibold tracking-tight text-[#0E3221] sm:text-6xl lg:text-[clamp(2.6rem,min(4.6vw,8.4vh),4.4rem)]">
              <Words>Rooted in Goodness.</Words>{" "}
              <span className="block font-normal text-[#184A24] italic">
                <Words>Made for Everyday Living.</Words>
              </span>
            </RevealHeading>
          </div>
          <div className="mt-5 lg:mt-0 lg:pb-1.5">
            <p
              ref={leadRef}
              className="max-w-xl font-serif text-[1.45rem] leading-[1.28] font-medium text-[#0E3221] sm:text-[1.65rem] lg:text-[clamp(1.2rem,min(1.75vw,3.2vh),1.6rem)]"
            >
              {LEAD.split(" ").map((word, i) => (
                <span key={i} data-word>
                  {word}{" "}
                </span>
              ))}
            </p>
            {BRAND_INFO.ownerStory && (
              <p className="mt-3 text-base leading-relaxed text-[#1E2A20]">
                {BRAND_INFO.ownerStory}
              </p>
            )}
            <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#0E3221]">
              <MapPin className="h-4 w-4 text-[#7A4F0C]" />
              You will find us in Madurai, Tamil Nadu.
            </p>
          </div>
        </div>

        {/* The room */}
        <div
          ref={roomRef}
          style={{ backgroundImage: `url(${COUNTER_PHOTO})` }}
          className="relative mt-9 h-[min(25rem,62svh)] overflow-hidden bg-[#CBC3B6] bg-cover bg-bottom sm:h-[30rem] lg:h-[34rem] stage:absolute stage:inset-0 stage:mt-0 stage:h-full"
        >
          <KitchenLight room={roomRef} daylight={daylight} onLive={setLive} />
          <div
            ref={trackRef}
            data-counter-track
            className="absolute inset-0 mx-auto flex max-lg:[transform:translateX(calc(var(--at,0)*-100%))] lg:max-w-7xl lg:px-8"
          >
            {MOMENTS.map((moment) => (
              <div
                key={moment.id}
                className="relative w-full shrink-0 lg:w-auto lg:flex-1 lg:shrink"
              >
                {/* 0.116 of the photo's height is where the packs touch the counter */}
                <div className="absolute inset-x-0 bottom-[calc(0.116*min(25rem,62svh))] flex flex-row-reverse items-end justify-center sm:bottom-[3.48rem] lg:bottom-[calc(0.116*max(34rem,56.25vw))] stage:bottom-[calc(0.116*max(100vh,56.25vw))] stage:justify-end stage:pl-1">
                  {moment.packs.map((pack, depth) => (
                    <ProductLink
                      key={pack.id}
                      product={pack}
                      data-counter-pack
                      tabIndex={-1}
                      aria-hidden="true"
                      className={`relative block shrink-0 ${
                        depth
                          ? "z-0 -mr-[1.4%] h-[min(37vw,10.5rem)] w-[min(37vw,10.5rem)] sm:h-52 sm:w-52 stage:h-[min(24vh,12.2vw)] stage:w-[min(24vh,12.2vw)]"
                          : "z-10 h-[min(42vw,12rem)] w-[min(42vw,12rem)] sm:h-60 sm:w-60 stage:h-[min(27vh,13.9vw)] stage:w-[min(27vh,13.9vw)]"
                      }`}
                    >
                      <Image
                        src={pack.image}
                        quality={PACK_QUALITY}
                        alt=""
                        fill
                        sizes="256px"
                        className={`object-contain object-bottom ${live ? "opacity-0" : ""}`}
                      />
                    </ProductLink>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* The three moments: on the wall above their packs, or listed below the room */}
        <ol className="relative z-10 mx-auto mt-6 w-full max-w-7xl px-4 sm:px-6 lg:grid lg:grid-cols-3 lg:px-8 stage:pointer-events-none stage:mt-[max(1.25rem,4.4vh)] short:mt-3.5">
          {MOMENTS.map((moment, i) => {
            const isActive = active === i;
            return (
              <li key={moment.id} className="relative max-lg:pb-2 lg:pr-8 stage:pointer-events-auto">
                <span
                  aria-hidden="true"
                  className="absolute top-0 right-0 left-0 h-[2px] overflow-hidden bg-[#0E3221]/20 lg:right-8"
                >
                  <span
                    ref={(el) => {
                      barRefs.current[i] = el;
                    }}
                    style={{ transform: `scaleX(${i ? 0 : 1})` }}
                    className="block h-full origin-left bg-[#0E3221]"
                  />
                </span>
                <button
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => goTo(i)}
                  className="block w-full pt-3.5 text-left font-serif text-[1.7rem] leading-tight font-semibold text-[#0E3221] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E3221] stage:text-[clamp(1.45rem,2.1vw,1.9rem)]"
                >
                  {moment.title}
                </button>
                <p className="max-w-md pt-1.5 text-base leading-relaxed text-[#1E2A20] stage:text-[15px] stage:leading-normal">
                  {moment.description}
                </p>
                <p className="flex flex-wrap gap-x-5 pt-1 pb-1">
                  {moment.packs.map((pack) => (
                    <ProductLink
                      key={pack.id}
                      product={pack}
                      className="group inline-flex items-center gap-1 py-2.5 text-sm font-semibold text-[#0E3221] underline decoration-[#7A4F0C]/60 decoration-2 underline-offset-[5px] transition-colors hover:decoration-[#7A4F0C] lg:py-1"
                    >
                      {pack.name}
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </ProductLink>
                  ))}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, MapPin } from "lucide-react";
import { RevealHeading, Words } from "@/components/animations/Reveal";
import { SectionLabel } from "@/components/ui/Kernel";
import { BRAND_INFO, KITCHEN_MOMENTS } from "@/data/brand";
import { PRODUCTS, Product } from "@/data/products";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { gsap, prefersReducedMotion, STAGE_QUERY } from "@/lib/gsap";
import { clamp01, lerp, smoothstep } from "@/lib/math";

interface BrandStorySectionProps {
  onViewProduct: (product: Product) => void;
}

const LEAD =
  "At Aaro Foods, we believe nourishing meals begin with reliable everyday pantry essentials.";

const MOMENTS = KITCHEN_MOMENTS.map((moment) => ({
  ...moment,
  packs: moment.productIds
    .map((id) => PRODUCTS.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p)),
}));
const COUNT = MOMENTS.length;
/** How much of a moment is spent swapping to the next pair of packs. */
const SWAP = 0.4;

/* The sun travels a half circle around the arch, drawn in a 500 x 620 box. */
const ARC = { cx: 250, cy: 250, r: 230 };
/* In percent of a full-size carrier, so the sun moves by transform alone. */
const sunAt = (t: number) => {
  const angle = (lerp(170, 10, t) * Math.PI) / 180;
  const x = ((ARC.cx + ARC.r * Math.cos(angle)) / 500) * 100;
  const y = ((ARC.cy - ARC.r * Math.sin(angle)) / 620) * 100;
  return `translate(${x.toFixed(2)}%, ${y.toFixed(2)}%)`;
};
const START_SUN = { transform: sunAt(0.5 / COUNT) };

/** A day in the kitchen: the sun crosses the arch and each part of the day brings its flours. */
export function BrandStorySection({ onViewProduct }: BrandStorySectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const archRef = useRef<HTMLDivElement>(null);
  const eveningRef = useRef<HTMLDivElement>(null);
  const sunRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const dawnRef = useRef<HTMLDivElement>(null);
  const duskRef = useRef<HTMLDivElement>(null);
  const pairRefs = useRef<(HTMLDivElement | null)[]>([]);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const leadRef = useRef<HTMLParagraphElement>(null);
  const clock = useRef({ v: 0.5 });
  const touched = useRef(false);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);

  /** v runs 0 to COUNT: whole numbers are the change from one moment to the next. */
  const render = useCallback((v: number) => {
    clock.current.v = v;
    const t = clamp01(v / COUNT);

    const sun = sunAt(t);
    for (const el of [sunRef.current, glowRef.current]) {
      if (el) el.style.transform = sun;
    }
    const dusk = smoothstep((v - 1.65) / 0.7);
    if (dawnRef.current) dawnRef.current.style.opacity = String(1 - smoothstep((v - 0.7) / 0.6));
    if (duskRef.current) duskRef.current.style.opacity = String(dusk);
    if (eveningRef.current) eveningRef.current.style.opacity = String(dusk);
    if (photoRef.current) {
      photoRef.current.style.transform = `translateX(${lerp(3, -5, t)}%) scale(${lerp(1.16, 1.05, t)})`;
    }

    pairRefs.current.forEach((pair, i) => {
      if (!pair) return;
      // One pair clears the arch before the next walks in.
      const arrive = i === 0 ? 1 : smoothstep((v - (i - SWAP * 0.15)) / (SWAP * 0.65));
      const leave =
        i === COUNT - 1 ? 0 : smoothstep((v - (i + 1 - SWAP / 2)) / (SWAP * 0.65));
      pair.style.visibility = arrive > 0 && leave < 1 ? "visible" : "hidden";
      Array.from(pair.children).forEach((child, depth) => {
        const el = child as HTMLElement;
        // A small steady drift keeps the pair alive between changes.
        const drift = (v - i - 0.5) * (depth ? 5 : -5);
        // Pairs rise and sink below the arch, never sideways across the words.
        const x = (1 - arrive) * (depth ? -10 : 10) + drift;
        const y = (1 - arrive) * (58 + depth * 14) + leave * (48 + depth * 14);
        const tilt = ((1 - arrive) * 12 + leave * 10) * (depth ? -1 : 1) + (depth ? -6 : 3);
        el.style.transform = `translate(${x}%, ${y}%) rotate(${tilt}deg)`;
        el.style.opacity = String(clamp01(arrive * 3) * clamp01((1 - leave) * 3));
      });
    });
    barRefs.current.forEach((el, i) => {
      if (el) el.style.transform = `scaleX(${clamp01(v - i)})`;
    });

    const next = Math.min(COUNT - 1, Math.floor(v));
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActive(next);
    }
  }, []);

  const playTo = useCallback(
    (index: number) => {
      gsap.killTweensOf(clock.current);
      if (prefersReducedMotion()) {
        render(index + 0.5);
        return;
      }
      gsap.to(clock.current, {
        v: index + 0.5,
        duration: 1.3,
        ease: "power2.inOut",
        onUpdate: () => render(clock.current.v),
      });
    },
    [render]
  );

  /* Large screens: the day follows the scroll. */
  useScrollProgress(sectionRef, (p) => render(p * COUNT), {
    start: "top top",
    end: "bottom bottom",
    media: STAGE_QUERY,
  });

  /* Phones and tablets: the day passes on its own until a moment is tapped. */
  useEffect(() => {
    if (window.matchMedia(STAGE_QUERY).matches) return;
    render(0.5);
    if (prefersReducedMotion() || !archRef.current) return;
    let visible = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.5 }
    );
    observer.observe(archRef.current);
    const timer = window.setInterval(() => {
      if (window.matchMedia(STAGE_QUERY).matches) return;
      if (visible && !touched.current) playTo((activeRef.current + 1) % COUNT);
    }, 4200);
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
      scrollToTarget(top + (range * (index + 0.5)) / COUNT, 0);
      return;
    }
    touched.current = true;
    playTo(index);
  };

  return (
    <section
      id="about"
      data-scroll-scene
      ref={sectionRef}
      className="relative bg-[#FAF5E9] stage:h-[240vh]"
    >
      <div className="relative overflow-hidden py-16 sm:py-20 stage:sticky stage:top-0 stage:flex stage:h-screen stage:items-center stage:pt-20 stage:pb-0">
        <div
          ref={eveningRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="absolute inset-0 bg-gradient-to-b from-[#F6E7C8] to-[#EFD3A0]"
        />

        <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 md:grid-cols-[auto_1fr] md:gap-x-12 lg:gap-16 lg:px-8 xl:gap-24">
          {/* The arch, its sun and the packs */}
          <div
            ref={archRef}
            className="relative order-2 mx-auto aspect-[500/620] w-full max-w-[25rem] md:mx-0 md:h-[29rem] md:w-auto lg:order-1 lg:mx-0 lg:h-[min(78vh,46vw,700px)] lg:w-auto lg:max-w-none"
          >
            <div
              ref={glowRef}
              aria-hidden="true"
              style={START_SUN}
              className="pointer-events-none absolute inset-0 will-change-transform"
            >
              <div className="absolute h-[70%] w-[87%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(244,196,96,0.55),rgba(244,196,96,0)_68%)]" />
            </div>
            <svg viewBox="0 0 500 620" aria-hidden="true" className="absolute inset-0 h-full w-full">
              <path
                d="M20 604V250A230 230 0 0 1 480 250V604"
                fill="none"
                stroke="#B98A2E"
                strokeOpacity="0.55"
                strokeWidth="1.5"
              />
            </svg>

            <div className="absolute top-[7.1%] right-[8.8%] bottom-[2.6%] left-[8.8%] overflow-hidden [border-radius:50%_50%_24px_24px/36.8%_36.8%_24px_24px]">
              <div ref={photoRef} className="absolute inset-0 will-change-transform">
                <Image
                  src="/images/brand/traditional-grains-harvest.jpg"
                  alt="Whole grains in clay and wooden bowls beside wheat and millet heads"
                  fill
                  sizes="(max-width: 1024px) 160vw, 1100px"
                  className="object-cover object-[40%_50%]"
                />
              </div>
              <div
                ref={dawnRef}
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(circle_at_0%_30%,rgba(255,236,190,0.85),rgba(255,236,190,0)_72%)] mix-blend-screen"
              />
              <div
                ref={duskRef}
                aria-hidden="true"
                style={{ opacity: 0 }}
                className="absolute inset-0 bg-[linear-gradient(200deg,rgba(236,140,52,0.85),rgba(120,58,40,0.75))] mix-blend-multiply"
              />
            </div>

            <div
              ref={sunRef}
              aria-hidden="true"
              style={START_SUN}
              className="pointer-events-none absolute inset-0 will-change-transform"
            >
              <div className="absolute aspect-square w-[13%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_40%_35%,#FCE7AF,#EDB94F_70%)] shadow-[0_0_34px_10px_rgba(237,185,79,0.55)]" />
            </div>

            {MOMENTS.map((moment, i) => (
              <div
                key={moment.id}
                ref={(el) => {
                  pairRefs.current[i] = el;
                }}
                aria-hidden={i !== active}
                style={{ visibility: i === 0 ? "visible" : "hidden" }}
                className="pointer-events-none absolute inset-0"
              >
                {moment.packs.map((pack, depth) => (
                  <div
                    key={pack.id}
                    style={{ transform: `rotate(${depth ? -6 : 3}deg)` }}
                    className={`absolute origin-bottom will-change-transform ${
                      depth
                        ? "bottom-[3%] left-[1%] z-0 w-[45%]"
                        : "right-[1%] bottom-[-1.5%] z-10 w-[56%]"
                    }`}
                  >
                    <Image
                      src={pack.image}
                      alt={`${pack.name} pack`}
                      width={560}
                      height={560}
                      className="pouch-drop-shadow h-auto w-full"
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Words */}
          <div className="contents lg:order-2 lg:block">
            <div className="order-1 md:col-span-2">
              <SectionLabel>About Aaro Foods</SectionLabel>
              <RevealHeading className="mt-2 font-serif text-[2.6rem] leading-[1.02] font-semibold tracking-tight text-[#123D28] sm:text-6xl lg:text-5xl xl:text-6xl short:text-5xl">
                <Words>Rooted in Goodness.</Words>{" "}
                <span className="block font-normal text-[#397A3D] italic">
                  <Words>Made for Everyday Living.</Words>
                </span>
              </RevealHeading>
              <p
                ref={leadRef}
                className="mt-5 max-w-xl font-serif text-[1.45rem] leading-[1.3] font-medium text-[#123D28] sm:text-[1.65rem]"
              >
                {LEAD.split(" ").map((word, i) => (
                  <span key={i} data-word>
                    {word}{" "}
                  </span>
                ))}
              </p>
            </div>

            <div className="order-3 max-w-xl lg:mt-7 short:mt-4">
              <ol>
                {MOMENTS.map((moment, i) => {
                  const isActive = active === i;
                  return (
                    <li key={moment.id} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-[#123D28]/15"
                      >
                        <span
                          ref={(el) => {
                            barRefs.current[i] = el;
                          }}
                          style={{ transform: "scaleX(0)" }}
                          className="block h-full origin-left bg-[#123D28]"
                        />
                      </span>
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => goTo(i)}
                        className={`block w-full pt-3.5 text-left font-serif text-[1.7rem] leading-tight font-semibold text-[#123D28] transition-opacity duration-500 hover:opacity-100 ${
                          isActive ? "opacity-100" : "opacity-70"
                        }`}
                      >
                        {moment.title}
                      </button>
                      <div
                        className={`grid pb-3.5 transition-[grid-template-rows,opacity] duration-500 ease-out ${
                          isActive
                            ? "grid-rows-[1fr] opacity-100"
                            : "grid-rows-[1fr] opacity-75 stage:grid-rows-[0fr] stage:opacity-0"
                        }`}
                      >
                        <div className={`overflow-hidden ${isActive ? "" : "stage:invisible"}`}>
                          <p className="pt-1.5 text-base leading-relaxed text-[#1E2A20]/90">
                            {moment.description}
                          </p>
                          <p className="flex flex-wrap gap-x-5 gap-y-1 pt-2 pb-1">
                            {moment.packs.map((pack) => (
                              <button
                                key={pack.id}
                                type="button"
                                onClick={() => onViewProduct(pack)}
                                className="group -my-1.5 inline-flex items-center gap-1 py-2.5 text-sm font-semibold text-[#123D28] underline lg:my-0 lg:py-0 decoration-[#D6A342] decoration-2 underline-offset-[5px]"
                              >
                                {pack.name}
                                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                              </button>
                            ))}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
              {BRAND_INFO.ownerStory && (
                <p className="mt-4 text-base leading-relaxed text-[#1E2A20]/90">
                  {BRAND_INFO.ownerStory}
                </p>
              )}
              <p className="flex items-center gap-2 border-t-2 border-[#123D28]/15 pt-4 text-sm font-medium text-[#123D28]">
                <MapPin className="h-4 w-4 text-[#A8741A]" />
                You will find us in Madurai, Tamil Nadu.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

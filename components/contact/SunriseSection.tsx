"use client";

import { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { lerp, smoothstep } from "@/lib/math";

/** Closing scene: the sun climbs out of the wheat behind the last headline. */
export function SunriseSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const sunRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);

  useScrollProgress(
    sectionRef,
    (p) => {
      const rise = smoothstep(p / 0.92);
      if (sunRef.current) {
        sunRef.current.style.transform = `translate(-50%, ${lerp(86, 0, rise)}%) scale(${lerp(0.8, 1, rise)})`;
      }
      if (skyRef.current) skyRef.current.style.opacity = String(rise);
      if (fieldRef.current) {
        fieldRef.current.style.transform = `skewX(${Math.sin(p * Math.PI * 3) * 5}deg)`;
      }
    },
    { start: "top bottom", end: "bottom bottom" }
  );

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[92svh] lg:min-h-[104vh] flex-col items-center overflow-hidden bg-[#FAF5E9]"
    >
      <div
        ref={skyRef}
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#FAF5E9] via-[#F8E6BC] to-[#EDBF68]"
      />
      <div
        ref={sunRef}
        aria-hidden="true"
        style={{ transform: "translate(-50%, 0)" }}
        className="absolute top-[10%] left-1/2 aspect-square will-change-transform w-[min(74vh,96vw)] rounded-full bg-[radial-gradient(circle_at_50%_32%,#FBE3A6,#EFC163_58%,#E0A63F)] shadow-[0_0_140px_50px_rgba(239,193,99,0.5)]"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 pt-[12vh] lg:pt-[13vh] text-center">
        <RevealHeading className="font-serif text-[clamp(3.2rem,min(9.5vw,17vh),8.5rem)] leading-[0.92] font-semibold tracking-[-0.03em] text-[#0E3221]">
          <Words>Bring the Goodness</Words>{" "}
          <span className="block font-normal italic">
            <Words>Home.</Words>
          </span>
        </RevealHeading>
        <Reveal delay={0.25} className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => scrollToTarget("#products", -74)}
            className="btn-fill inline-flex items-center gap-2 rounded-full bg-[#123D28] px-7 py-3.5 text-sm font-semibold text-[#FAF5E9]"
          >
            Explore our products
            <ArrowUpRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              scrollToTarget("#contact", -40);
              document
                .getElementById("contact-enquiry-name")
                ?.focus({ preventScroll: true });
            }}
            className="rounded-full border border-[#123D28]/50 bg-[#FAF5E9]/80 px-7 py-3.5 text-sm font-semibold text-[#123D28] transition-colors duration-300 hover:bg-[#FAF5E9]"
          >
            Get in touch
          </button>
        </Reveal>
      </div>

      {/* The stalks are one ready-made picture: hundreds of live shapes here slowed the whole page */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-px h-[max(25vw,calc(1.2*clamp(170px,32vh,320px)))]"
      >
        <div
          ref={fieldRef}
          className="absolute inset-0 origin-bottom bg-[url(/images/backgrounds/wheat-field.svg)] bg-[length:auto_100%] bg-bottom bg-no-repeat will-change-transform"
        />
        <svg
          viewBox="0 0 1440 300"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 h-5/6 w-full"
          fill="#123D28"
        >
          <path d="M0 214C360 121 1080 121 1440 214V300H0Z" />
        </svg>
      </div>
    </section>
  );
}

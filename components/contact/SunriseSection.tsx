"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { backdrop } from "@/lib/backdrop";
import { MOTION_OK_QUERY, prefersReducedMotion, STAGE_QUERY } from "@/lib/gsap";
import { clamp01 } from "@/lib/math";
import { SunriseField } from "./SunriseField";

/** Closing scene: scrolling raises the sun over a field of ripe wheat. */
export function SunriseSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const dawn = useRef(0);
  /** The words wait until there is light to read them by. */
  const [risen, setRisen] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) setRisen(true);
  }, []);

  useScrollProgress(
    sectionRef,
    (p) => {
      const section = sectionRef.current;
      const view = windowRef.current;
      if (!section || !view) return;
      const pinned = window.matchMedia(STAGE_QUERY).matches;
      dawn.current = pinned ? clamp01((p - 0.25) / 0.47) : clamp01((p - 0.3) / 0.62);
      if (dawn.current > (pinned ? 0.36 : 0.5)) setRisen(true);

      // The scene opens like a window until it fills the screen.
      const open = clamp01((p * section.offsetHeight) / window.innerHeight);
      const shut = pinned ? (1 - open) ** 1.4 : 0;
      view.style.clipPath =
        shut > 0.001
          ? `inset(0 ${(shut * 9).toFixed(2)}% round ${(shut * 72).toFixed(1)}px)`
          : "none";
      backdrop.cover("sunrise", pinned && open === 1 && p < 1);
    },
    {
      start: "top bottom",
      end: "bottom bottom",
      media: MOTION_OK_QUERY,
      onDisable: () => windowRef.current?.style.removeProperty("clip-path"),
    }
  );
  useEffect(() => () => backdrop.cover("sunrise", false), []);

  return (
    <section id="sunrise" ref={sectionRef} data-scroll-scene className="relative stage:h-[232svh]">
      <div
        ref={windowRef}
        className="relative flex min-h-[100svh] flex-col items-center overflow-hidden bg-[#D9A25A] stage:sticky stage:top-0 stage:h-[100svh]"
      >
        {/* Stands in until the live field is ready, or where it cannot run */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/scenes/sunrise-still.webp"
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover object-bottom"
        />
        <SunriseField root={windowRef} dawn={dawn} />

        <div className="relative z-10 mx-auto max-w-6xl px-4 pt-[clamp(6rem,15svh,10rem)] text-center">
          <RevealHeading
            play={risen}
            className="font-serif text-[clamp(3.2rem,min(9.5vw,16.5svh),9rem)] leading-[0.9] font-semibold tracking-[-0.03em] text-[#0B2A1B]"
          >
            <Words>Bring the Goodness</Words>{" "}
            <span className="block font-medium italic">
              <Words>Home.</Words>
            </span>
          </RevealHeading>
          <Reveal play={risen} delay={0.35} className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => scrollToTarget("#products", -74)}
              className="btn-fill inline-flex items-center gap-2 rounded-full bg-[#123D28] px-7 py-3.5 text-sm font-semibold text-[#FAF5E9] shadow-[0_14px_34px_rgba(60,30,5,0.35)]"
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
              className="rounded-full bg-[#FFFBF0] px-7 py-3.5 text-sm font-semibold text-[#123D28] shadow-[0_14px_34px_rgba(60,30,5,0.3)] transition-colors duration-300 hover:bg-white"
            >
              Get in touch
            </button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

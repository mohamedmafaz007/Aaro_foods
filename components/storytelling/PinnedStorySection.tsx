"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { SectionLabel } from "@/components/ui/Kernel";
import { PINNED_STORY_STAGES, StoryStage } from "@/data/brand";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { STAGE_QUERY } from "@/lib/gsap";
import { clamp01, smoothstep } from "@/lib/math";
import { PACK_QUALITY } from "@/lib/pictures";
import { WheatLaurel, WheatLaurelHandle } from "./WheatLaurel";

const COUNT = PINNED_STORY_STAGES.length;
/** How much of a stage is spent flipping to the next pack. */
const FLIP = 0.5;

export function PinnedStorySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const laurelRef = useRef<WheatLaurelHandle>(null);
  const packRefs = useRef<(HTMLDivElement | null)[]>([]);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const activeRef = useRef(0);
  const [activeStage, setActiveStage] = useState(0);

  /** v runs 0 to COUNT; whole numbers are the moments one pack becomes the next. */
  const render = useCallback((v: number) => {
    packRefs.current.forEach((el, i) => {
      if (!el) return;
      const arrive = i === 0 ? 1 : smoothstep((v - (i - FLIP / 2)) / FLIP);
      const leave = i === COUNT - 1 ? 0 : smoothstep((v - (i + 1 - FLIP / 2)) / FLIP);
      const shown = arrive >= 0.5 && leave < 0.5;
      const flip = arrive < 1 ? (arrive - 1) * 180 : leave * 180;
      // Between flips the pack keeps turning slightly, so the scene never freezes.
      const edge = Math.sin((Math.abs(flip) * Math.PI) / 180);
      const angle = flip - (v - i) * 16 * (1 - edge);
      el.style.opacity = shown ? "1" : "0";
      el.style.transform = `perspective(1200px) rotateY(${angle}deg) scale(${
        1 - edge * 0.12
      })`;
    });
    barRefs.current.forEach((el, i) => {
      if (el) el.style.transform = `scaleX(${clamp01(v - i)})`;
    });
    laurelRef.current?.grow(0.42 + (v / COUNT) * 0.66);

    const next = Math.min(COUNT - 1, Math.floor(v));
    if (next !== activeRef.current) {
      activeRef.current = next;
      setActiveStage(next);
    }
  }, []);

  useEffect(() => {
    if (!window.matchMedia(STAGE_QUERY).matches) render(0.5);
  }, [render]);

  useScrollProgress(sectionRef, (p) => render(p * COUNT), {
    start: "top top",
    end: "bottom bottom",
    media: STAGE_QUERY,
  });

  const jumpToStage = (index: number) => {
    const section = sectionRef.current;
    if (section && window.matchMedia(STAGE_QUERY).matches) {
      const range = section.offsetHeight - window.innerHeight;
      scrollToTarget(section.offsetTop + (range * (index + 0.5)) / COUNT, 0);
    } else {
      render(index + 0.5);
    }
  };

  const currentStage = PINNED_STORY_STAGES[activeStage];

  const renderCard = (stage: StoryStage, index: number) => {
    const isActive = activeStage === index;
    return (
      <div key={stage.id}>
        <button
          type="button"
          aria-pressed={isActive}
          onClick={() => jumpToStage(index)}
          className={`block w-full text-left transition-[opacity,transform] duration-500 ease-out ${
            isActive ? "opacity-100" : "scale-[0.97] opacity-75 hover:opacity-100"
          } ${index < 2 ? "origin-left" : "origin-right"}`}
        >
          <span className="block h-[3px] overflow-hidden rounded-full bg-[#123D28]/12">
            <span
              ref={(el) => {
                barRefs.current[index] = el;
              }}
              style={{ transform: "scaleX(0)" }}
              className="block h-full origin-left rounded-full bg-gradient-to-r from-[#397A3D] to-[#D6A342]"
            />
          </span>
          <span className="mt-4 flex items-start gap-4">
            <span className="relative hidden h-[4.5rem] w-[4.5rem] shrink-0 xl:block overflow-hidden rounded-2xl">
              <Image
                src={stage.productImage}
                quality={PACK_QUALITY}
                alt=""
                fill
                sizes="640px"
                className={`origin-[69%_92%] object-cover transition-transform duration-[1200ms] ease-out ${
                  isActive ? "scale-[3.7]" : "scale-[3.4]"
                }`}
              />
            </span>
            <span className="block min-w-0 flex-1">
              <span className="block font-serif text-[1.45rem] leading-tight font-semibold text-[#123D28]">
                {stage.title}
              </span>
              <span className="mt-1.5 block text-sm leading-relaxed text-[#1E2A20]/85">
                {stage.description}
              </span>
            </span>
          </span>
        </button>
        {index === COUNT - 1 && (
          <button
            type="button"
            onClick={() => scrollToTarget("#products", -76)}
            className="btn-fill mt-4 inline-flex xl:ml-[5.5rem] items-center gap-2 rounded-full bg-[#123D28] px-5 py-2.5 text-[13px] font-semibold text-[#FAF5E9]"
          >
            Explore full catalogue
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  };

  return (
    <section id="story-pin" data-scroll-scene ref={sectionRef} className="relative stage:h-[280vh]">
      <div
        data-flight-stage="to"
        className="relative py-16 sm:py-20 stage:sticky stage:top-0 stage:flex stage:h-screen stage:flex-col stage:overflow-hidden stage:pt-24 stage:pb-6"
      >
        <div className="mx-auto w-full max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <div className="flex justify-center">
            <SectionLabel>The goodness of every grain</SectionLabel>
          </div>
          <RevealHeading className="mt-1.5 font-serif text-4xl leading-[1.05] font-semibold tracking-tight text-[#123D28] sm:text-5xl">
            <Words>From Nature to Your Kitchen.</Words>
          </RevealHeading>
        </div>

        {/* Desktop scene */}
        <div className="mx-auto mt-8 hidden w-full max-w-7xl flex-1 px-8 min-[1700px]:max-w-[94rem] lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-8 xl:gap-12 stage:mt-0">
          <div className="space-y-[min(9vh,5rem)]">
            {PINNED_STORY_STAGES.slice(0, 2).map((stage, i) => renderCard(stage, i))}
          </div>

          <div className="flex flex-col items-center">
            <div className="relative flex h-[min(56vh,37vw,600px)] w-[min(56vh,37vw,600px)] items-center justify-center">
              <div
                aria-hidden="true"
                style={{ backgroundColor: currentStage.accentHex }}
                className="absolute inset-[13%] rounded-full opacity-[0.13] transition-colors duration-700"
              />
              <div className="absolute inset-0">
                <WheatLaurel ref={laurelRef} />
              </div>
              <div
                data-flight-slot="to"
                className="relative aspect-[1140/1200] h-[66%]"
              >
                {PINNED_STORY_STAGES.map((stage, i) => (
                  <div
                    key={stage.id}
                    ref={(el) => {
                      packRefs.current[i] = el;
                    }}
                    data-flight-pack={i === 0 ? "to" : undefined}
                    aria-hidden={i !== activeStage}
                    style={{ opacity: i === 0 ? 1 : 0 }}
                    className="absolute inset-0 will-change-transform"
                  >
                    <Image
                      src={stage.productImage}
                      quality={PACK_QUALITY}
                      alt={`${stage.productName} pack`}
                      width={640}
                      height={674}
                      loading="eager"
                      className="pouch-drop-shadow h-full w-full object-contain"
                    />
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-2 text-center">
              <span className="block font-serif text-2xl font-semibold text-[#123D28]">
                {currentStage.productName}
              </span>
              <span className="mt-0.5 block text-[13px] font-medium text-[#397A3D]">
                {currentStage.detailHighlight}
              </span>
            </p>
          </div>

          <div className="space-y-[min(9vh,5rem)]">
            {PINNED_STORY_STAGES.slice(2).map((stage, i) => renderCard(stage, i + 2))}
          </div>
        </div>

        {/* Phones and tablets: cards stack over one another */}
        <div className="mx-auto mt-9 max-w-xl space-y-6 px-4 sm:px-6 md:max-w-none lg:hidden">
          {PINNED_STORY_STAGES.map((stage, i) => (
            <article
              key={stage.id}
              style={{ top: `${88 + i * 14}px` }}
              className="tall:sticky rounded-[28px] border border-[#123D28]/12 bg-[#FFFCF4] p-6 md:grid md:grid-cols-[17rem_1fr] md:items-center md:gap-10 md:p-9 shadow-[0_-10px_34px_rgba(18,61,40,0.08)]"
            >
              <Reveal y={44} className="flex justify-center">
                <div className="relative flex h-48 w-48 items-center justify-center md:h-64 md:w-64">
                  <div
                    aria-hidden="true"
                    style={{ backgroundColor: stage.accentHex }}
                    className="absolute inset-2 rounded-full opacity-[0.13]"
                  />
                  <Image
                    src={stage.productImage}
                    quality={PACK_QUALITY}
                    alt={`${stage.productName} pack`}
                    width={420}
                    height={442}
                    className="pouch-drop-shadow relative h-[88%] w-auto object-contain"
                  />
                </div>
              </Reveal>
              <div>
              <p className="mt-4 text-[13px] font-semibold text-[#397A3D] md:mt-0 md:text-sm">
                {stage.detailHighlight}
              </p>
              <h3 className="mt-1 font-serif text-[1.7rem] leading-tight font-semibold text-[#123D28] md:text-4xl">
                {stage.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#4E5B50]">
                {stage.description}
              </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

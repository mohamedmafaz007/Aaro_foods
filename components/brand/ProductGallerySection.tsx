"use client";

import { useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { SectionLabel } from "@/components/ui/Kernel";
import { ProductLink } from "@/components/products/ProductLink";
import { PRODUCTS, Product } from "@/data/products";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { STAGE_QUERY } from "@/lib/gsap";
import { PACK_QUALITY } from "@/lib/pictures";

const CAMPAIGNS = [
  {
    src: "/images/family/everyday-five.webp",
    alt: "Rice Flour, Ragi Flour, Oats, High Protein Atta and Besan Flour packs together",
    title: "The Signature Five",
    note: "Five main pantry staples, 1 kg each",
  },
  {
    src: "/images/family/traditional-and-millets.webp",
    alt: "Traditional rice and millet flour packs together",
    title: "Heirloom & Millet Series",
    note: "19 traditional rice and millet packs",
  },
];

/** On large screens the page travels sideways through the gallery; elsewhere you swipe it. */
export function ProductGallerySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const featured = useMemo(
    () =>
      ["seeraga-samba-rice-flour", "ragi-flour"]
        .map((id) => PRODUCTS.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p)),
    []
  );

  /* Measured only when the size changes, so scrolling never waits for layout. */
  const layout = useRef<{ travel: number; drifts: { el: HTMLElement; center: number; by: number }[] }>({
    travel: 0,
    drifts: [],
  });

  /* Section height equals the sideways distance, so scroll and travel match 1:1. */
  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    const stage = window.matchMedia(STAGE_QUERY);
    const size = () => {
      const trackLeft = track.getBoundingClientRect().left;
      layout.current = {
        travel: Math.max(0, track.scrollWidth - document.documentElement.clientWidth),
        drifts: Array.from(track.querySelectorAll<HTMLElement>("[data-drift]")).map((el) => {
          const frame = el.parentElement!.getBoundingClientRect();
          return {
            el,
            center: frame.left - trackLeft + frame.width / 2,
            by: Number(el.dataset.drift),
          };
        }),
      };
      section.style.height = stage.matches
        ? `${window.innerHeight + layout.current.travel}px`
        : "";
    };
    size();
    const observer = new ResizeObserver(size);
    observer.observe(track);
    window.addEventListener("resize", size);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", size);
      section.style.height = "";
    };
  }, []);

  useScrollProgress(
    sectionRef,
    (p) => {
      const track = trackRef.current;
      if (!track) return;
      const x = -layout.current.travel * p;
      track.style.transform = `translate3d(${x}px, 0, 0)`;
      const vw = window.innerWidth;
      layout.current.drifts.forEach(({ el, center, by }) => {
        const offset = (x + center - vw / 2) / vw;
        el.style.transform = `translateX(${offset * by}%)`;
      });
    },
    {
      start: "top top",
      end: "bottom bottom",
      media: STAGE_QUERY,
      onDisable: () => {
        const track = trackRef.current;
        if (!track) return;
        track.style.transform = "";
        track.querySelectorAll<HTMLElement>("[data-drift]").forEach((el) => {
          el.style.transform = "";
        });
      },
    }
  );

  const intro = (
    <>
      <SectionLabel>Campaign &amp; pantry showcase</SectionLabel>
      <RevealHeading className="mt-2 font-serif text-4xl leading-[1.02] font-semibold tracking-tight text-[#123D28] sm:text-6xl">
        <Words>Crafted for Daily Rituals.</Words>
      </RevealHeading>
      <Reveal>
        <p className="mt-4 max-w-md text-base leading-relaxed text-[#4E5B50]">
          View our signature five-pack assortment alongside all nineteen
          regional rice and millet varieties.
        </p>
      </Reveal>
    </>
  );

  return (
    <section ref={sectionRef} className="aaro-paper-grain relative">
      <div className="pt-16 pb-6 sm:pt-20 sm:pb-8 lg:py-24 stage:sticky stage:top-0 stage:flex stage:h-screen stage:items-center stage:overflow-hidden stage:pt-20 stage:pb-0">
        <div className="mb-7 px-4 sm:px-6 lg:hidden">{intro}</div>
        <div
          ref={trackRef}
          className="mx-auto max-w-7xl aaro-scroll-none gap-8 px-4 max-lg:flex max-lg:snap-x max-lg:snap-mandatory max-lg:scroll-px-4 max-lg:gap-4 max-lg:overflow-x-auto sm:px-6 lg:grid lg:grid-cols-2 lg:px-8 stage:mx-0 stage:flex stage:w-max stage:max-w-none stage:items-center stage:gap-14 stage:pr-[8vw] stage:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] stage:will-change-transform"
        >
          <div className="hidden lg:col-span-2 lg:block stage:w-[27rem] stage:shrink-0">
            {intro}
          </div>

          {CAMPAIGNS.map((campaign) => (
            <figure key={campaign.src} className="max-lg:w-[84vw] max-lg:max-w-[34rem] max-lg:shrink-0 max-lg:snap-start stage:w-[min(84vh,58vw)] stage:shrink-0">
              <div className="aspect-[3/2] overflow-hidden rounded-[28px]">
                <div data-drift="-2.5" className="h-full w-full">
                  <Image
                    src={campaign.src}
                    alt={campaign.alt}
                    quality={PACK_QUALITY}
                    width={1254}
                    height={836}
                    className="h-full w-full object-cover stage:scale-[1.05]"
                  />
                </div>
              </div>
              <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6">
                <span className="font-serif text-2xl font-semibold text-[#123D28] sm:text-3xl">
                  {campaign.title}
                </span>
                <span className="text-sm text-[#4E5B50]">{campaign.note}</span>
              </figcaption>
            </figure>
          ))}

          {featured.map((item) => (
            <ProductLink
              key={item.id}
              product={item}
              style={{ backgroundColor: item.tintBg }}
              className="group relative isolate flex flex-col justify-between overflow-hidden rounded-[28px] p-5 text-left sm:p-7 max-lg:w-[68vw] max-lg:max-w-[20rem] max-lg:shrink-0 max-lg:snap-start stage:h-[min(64vh,560px)] stage:w-[25rem] stage:shrink-0"
            >
              <span className="relative mx-auto block h-32 w-32 sm:h-56 sm:w-56 stage:h-[min(34vh,300px)] stage:w-[min(34vh,300px)]">
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: item.accentHex }}
                  className="absolute inset-0 -z-10 rounded-full opacity-[0.15] transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[4]"
                />
                <span data-drift="16" className="block h-full w-full">
                  <Image
                    src={item.image}
                    quality={PACK_QUALITY}
                    alt={`${item.name} pack`}
                    width={560}
                    height={560}
                    className="pouch-drop-shadow h-full w-full object-contain transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.07] group-hover:-rotate-3"
                  />
                </span>
              </span>
              <span className="mt-4 block sm:mt-6">
                <span className="block font-serif text-2xl leading-tight sm:text-3xl font-semibold text-[#123D28]">
                  {item.name}
                </span>
                <span className="mt-2 hidden text-sm leading-relaxed text-[#1E2A20]/85 lg:block">
                  {item.shortDescription}
                </span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#123D28]">
                  View pack details
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                </span>
              </span>
            </ProductLink>
          ))}
        </div>
      </div>
    </section>
  );
}

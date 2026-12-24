"use client";

import { CSSProperties, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { FinalCtaAndContactSection } from "@/components/contact/FinalCtaAndContactSection";
import { SiteShell, useSite } from "@/components/layout/SiteShell";
import { pourToSection, whenUncovered } from "@/components/navigation/GrainPour";
import { Kernel } from "@/components/ui/Kernel";
import { PouchSheen } from "@/components/ui/PouchSheen";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { getProductBySlug, Product, PRODUCTS } from "@/data/products";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { whatsappHref } from "@/lib/contact";
import { grainOf, mix, productTheme } from "@/lib/looks";
import { clamp01, lerp } from "@/lib/math";
import { visit } from "@/lib/visit";
import { PACK_QUALITY } from "@/lib/pictures";
import { PowderStage } from "./PowderStage";
import { isPlainClick, ProductLink } from "./ProductLink";

export function ProductPage({ slug }: { slug: string }) {
  const product = getProductBySlug(slug) ?? PRODUCTS[0];
  const { seeds, wide, thick } = grainOf(product);

  useEffect(() => {
    // From here the home page is a step back, not a first visit.
    visit.openingSeen = true;
  }, []);

  return (
    <SiteShell
      productName={product.name}
      currentSection="products"
      grain={{ colors: seeds, wide, thick, ears: wide > 0.46 && wide < 0.62 }}
    >
      <Opening product={product} />
      <Uses product={product} />
      <Shelf product={product} />
      <NextProduct product={product} />
      <FinalCtaAndContactSection />
    </SiteShell>
  );
}

/** The flour pours, the pack appears, and the words arrive beside it. */
function Opening({ product }: { product: Product }) {
  const sectionRef = useRef<HTMLElement>(null);
  const replayRef = useRef<(() => void) | null>(null);
  const [shown, setShown] = useState(false);
  const { openEnquiry } = useSite();
  const theme = productTheme(product);

  useEffect(() => whenUncovered(() => setShown(true)), []);

  return (
    <section
      ref={sectionRef}
      style={
        {
          "--deep": theme.deep,
          "--darker": theme.darker,
          "--glow": theme.glow,
          "--bright": theme.bright,
        } as CSSProperties
      }
      className="relative overflow-hidden text-[#FAF5E9] bg-[radial-gradient(120%_90%_at_30%_40%,color-mix(in_oklab,var(--glow)_42%,var(--deep)),var(--deep)_46%,var(--darker))]"
    >
      <div className="mx-auto grid min-h-svh max-w-7xl grid-cols-1 items-center gap-x-10 px-4 pt-24 pb-14 sm:px-6 lg:grid-cols-[1.08fr_1fr] lg:px-8 lg:pt-20 lg:pb-10">
        <div className="mx-auto mb-16 aspect-square w-[min(78vw,46svh,25rem)] lg:mb-16 lg:w-[min(36vw,60svh,33rem)]">
          <PowderStage product={product} area={sectionRef} replayRef={replayRef} />
        </div>

        <div data-words className="relative z-10">
          <Reveal play={shown} y={12}>
            <Link
              href="/#products"
              onClick={(e) => {
                if (isPlainClick(e) && pourToSection("#products", e.currentTarget)) {
                  e.preventDefault();
                }
              }}
              className="group -ml-1 inline-flex items-center gap-2 py-2 text-sm font-semibold text-[#FAF5E9]"
            >
              <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" />
              All 24 products
            </Link>
          </Reveal>
          <RevealHeading
            as="h1"
            play={shown}
            className="mt-2 font-serif text-[clamp(3.1rem,min(6.4vw,11svh),6.6rem)] leading-[0.94] font-semibold tracking-[-0.025em] text-balance"
          >
            <Words>{product.name}</Words>
          </RevealHeading>
          <Reveal play={shown} delay={0.25}>
            <p className="mt-6 max-w-lg font-serif text-[1.45rem] leading-[1.32] text-[#FAF5E9] sm:text-[1.7rem]">
              {product.shortDescription}
            </p>
          </Reveal>
          <Reveal play={shown} delay={0.4}>
            <dl className="mt-7 max-w-lg divide-y divide-[#FAF5E9]/20 border-y border-[#FAF5E9]/20 text-[15px]">
              <Fact name="Pack">{product.netWeight.replace("Net Wt. ", "")}</Fact>
              <Fact name="Mark">
                <span className="inline-flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-[2px] bg-white ring-1 ring-[#186F24]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#186F24]" />
                  </span>
                  Vegetarian
                </span>
              </Fact>
              <Fact name="On the pack">
                {product.packLabelPrint.replace("Printed on the pack: ", "")}
              </Fact>
            </dl>
          </Reveal>
          <Reveal play={shown} delay={0.52} className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => openEnquiry(product.name)}
              className="rounded-full bg-[var(--bright)] px-7 py-3.5 text-sm font-semibold text-[var(--darker)] transition-colors duration-300 hover:bg-white"
            >
              Enquire about this pack
            </button>
            <a
              href={whatsappHref(`Hello Aaro Foods, I would like to know more about ${product.name}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#FAF5E9]/45 px-6 py-3.5 text-sm font-semibold transition-colors duration-300 hover:border-[#FAF5E9] hover:bg-[#FAF5E9]/10"
            >
              <WhatsAppIcon className="h-4 w-4" />
              WhatsApp us
            </a>
            <button
              type="button"
              onClick={() => {
                scrollToTarget(0, 0);
                replayRef.current?.();
              }}
              className="group inline-flex items-center gap-2 rounded-full px-3 py-3.5 text-sm font-semibold text-[var(--bright)] motion-reduce:hidden"
            >
              <RotateCcw className="h-4 w-4 transition-transform duration-500 group-hover:-rotate-180" />
              Pour it again
            </button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3 py-2.5">
      <dt className="text-[#FAF5E9]/75">{name}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

/** Each dish fills with colour as it is read, over a floor dusted with this flour. */
function Uses({ product }: { product: Product }) {
  const listRef = useRef<HTMLUListElement>(null);
  const theme = productTheme(product);
  const { flour, seeds } = grainOf(product);

  useScrollProgress(
    listRef,
    (p) => {
      const lines = listRef.current?.querySelectorAll<HTMLElement>("[data-line]");
      lines?.forEach((line, i) => {
        const fill = clamp01(p * (lines.length + 0.6) - i);
        line.style.backgroundSize = `${lerp(0, 100, fill)}% 100%`;
        const grain = line.previousElementSibling as HTMLElement | null;
        if (grain) grain.style.transform = `rotate(${lerp(-140, 24, fill)}deg) scale(${lerp(0.4, 1, fill)})`;
      });
    },
    { start: "top 82%", end: "bottom 52%" }
  );

  return (
    <section
      id="uses"
      style={
        {
          "--floor": mix(flour, "#FFFBF2", 0.55),
          "--ink": theme.deep,
          "--seed": seeds[0],
        } as CSSProperties
      }
      className="ground relative py-20 before:bg-[var(--floor)] sm:py-28"
    >
      {/* The flour on the floor: its edge is a low drift, not a straight cut */}
      <svg
        viewBox="0 0 1440 60"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-x-0 bottom-full -mb-px h-8 w-full sm:h-14"
        fill="var(--floor)"
      >
        <path d="M0 60V38C90 30 150 44 250 36S420 10 540 18s150 26 270 20 190-24 300-16 180 26 330 12V60Z" />
      </svg>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.7fr] lg:gap-16 lg:px-8">
        <RevealHeading className="self-start font-serif text-5xl leading-[0.98] font-semibold tracking-tight text-[var(--ink)] sm:text-6xl lg:sticky lg:top-32">
          <Words>Good things</Words>{" "}
          <span className="block font-normal italic">
            <Words>to make with it</Words>
          </span>
        </RevealHeading>
        <ul ref={listRef} className="space-y-9 sm:space-y-12">
          {product.culinaryUses.map((use) => (
            <li key={use} className="grid grid-cols-[1.75rem_1fr] items-start gap-3 sm:gap-5">
              <Kernel className="mt-2 h-8 w-4 text-[var(--seed)] drop-shadow-[0_1px_1px_rgba(60,40,10,0.45)] will-change-transform sm:mt-3 sm:h-10 sm:w-5" />
              <span
                data-line
                style={{
                  backgroundImage: "linear-gradient(var(--ink), var(--ink))",
                  backgroundColor: "color-mix(in oklab, var(--ink) 58%, var(--floor))",
                }}
                className="bg-clip-text bg-no-repeat font-serif text-[1.9rem] leading-[1.16] font-medium text-transparent [background-size:100%_100%] sm:text-[2.7rem]"
              >
                {use}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Four neighbours from the same collection, standing on a wooden shelf. */
function Shelf({ product }: { product: Product }) {
  const family = PRODUCTS.filter((p) => p.collection === product.collection);
  const at = family.indexOf(product);
  const neighbours = [1, 2, 3, 4]
    .map((step) => family[(at + step) % family.length])
    .filter((p, i, all) => p !== product && all.indexOf(p) === i);

  return (
    <section className="ground relative py-20 before:bg-[#F3EAD8] sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealHeading className="font-serif text-4xl font-semibold tracking-tight text-[#123D28] sm:text-5xl">
          <Words>{`More from ${product.collection}`}</Words>
        </RevealHeading>
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:mt-14 sm:gap-x-8 lg:grid-cols-4">
          {neighbours.map((item, i) => (
            <li key={item.id}>
              <Reveal delay={i * 0.08} y={36}>
                <ProductLink
                  product={item}
                  className="group block focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#123D28]"
                >
                  <span className="relative mx-auto block aspect-square w-[84%] origin-bottom transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-2 group-hover:scale-[1.05]">
                    <Image
                      src={item.image}
                      quality={PACK_QUALITY}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 300px, 52vw"
                      className="object-contain object-bottom"
                    />
                    <PouchSheen src={item.image} size={384} />
                  </span>
                  <span
                    aria-hidden="true"
                    className="block h-3.5 rounded-[4px] bg-gradient-to-b from-[#CB9550] to-[#A06D2C] shadow-[0_18px_24px_-10px_rgba(94,60,20,0.4)]"
                  />
                  <span className="mt-5 block font-serif text-[1.35rem] leading-tight font-semibold text-[#123D28] sm:text-2xl">
                    {item.name}
                  </span>
                </ProductLink>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** One wide doorway into the next product, already wearing its colours. */
function NextProduct({ product }: { product: Product }) {
  const next = PRODUCTS[(PRODUCTS.indexOf(product) + 1) % PRODUCTS.length];
  const theme = productTheme(next);
  const packRef = useRef<HTMLSpanElement>(null);

  useScrollProgress(packRef, (p) => {
    if (packRef.current) {
      packRef.current.style.transform = `translateY(${lerp(38, -8, p)}%) rotate(${lerp(9, -5, p)}deg)`;
    }
  });

  return (
    <section className="relative">
      <ProductLink
        product={next}
        style={
          { "--deep": theme.deep, "--darker": theme.darker, "--bright": theme.bright } as CSSProperties
        }
        className="group relative block overflow-hidden bg-[linear-gradient(100deg,var(--deep),var(--darker))] text-[#FAF5E9] focus-visible:outline-4 focus-visible:-outline-offset-8 focus-visible:outline-[#FAF5E9]"
      >
        <span className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-6 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <span>
            <span className="block text-base font-semibold text-[var(--bright)]">
              Next on the shelf
            </span>
            <span className="mt-2 block font-serif text-[clamp(2.4rem,6.6vw,6rem)] leading-[0.95] font-semibold tracking-[-0.02em] text-balance">
              {next.name}
            </span>
            <span className="mt-7 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--bright)] text-[var(--darker)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-4">
              <ArrowRight className="h-6 w-6" />
            </span>
          </span>
          <span ref={packRef} className="block will-change-transform">
            <Image
              src={next.image}
              quality={PACK_QUALITY}
              alt=""
              width={384}
              height={384}
              className="aspect-square h-auto w-[clamp(8rem,24vw,20rem)] object-contain transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
            />
          </span>
        </span>
      </ProductLink>
    </section>
  );
}

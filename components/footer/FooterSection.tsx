"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { Kernel } from "@/components/ui/Kernel";
import { pourToSection } from "@/components/navigation/GrainPour";
import { isPlainClick } from "@/components/products/ProductLink";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { BRAND_INFO } from "@/data/brand";
import { CATEGORIES } from "@/data/categories";
import { NAV_ITEMS } from "@/data/navigation";
import { setCategory } from "@/hooks/useCategory";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { DIRECTIONS_HREF, TEL_HREF, whatsappHref } from "@/lib/contact";
import { GrainWordmark } from "./GrainWordmark";

const { phoneDisplay, addressLines, hours } = BRAND_INFO.contact;

interface FooterSectionProps {
  onOpenLegal: (docType: "privacy" | "terms") => void;
  /** Only the home page has an opening to replay. */
  onReplayOpening?: () => void;
}

const LINK =
  "group/link inline-flex items-center py-2 text-left transition-colors duration-300 hover:text-[#F3CB74] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E4B65A] lg:py-[5px]";

/** Link text that steps aside as a grain slips in before it. */
function GrainLabel({ children }: { children: ReactNode }) {
  return (
    <>
      <Kernel className="-ml-2 h-3.5 w-[7px] -translate-x-1 rotate-[24deg] scale-0 text-[#D6A342] transition-transform duration-300 group-hover/link:translate-x-1.5 group-hover/link:scale-100" />
      <span className="transition-transform duration-300 group-hover/link:translate-x-3.5">
        {children}
      </span>
    </>
  );
}

export function FooterSection({ onOpenLegal, onReplayOpening }: FooterSectionProps) {
  return (
    <footer className="relative overflow-hidden bg-gradient-to-b from-[#073B27] via-[#052A1B] to-[#04251A] pt-10 text-[#FAF5E9]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-12 lg:gap-10">
          {/* Brand Column */}
          <div className="max-md:col-span-2 lg:col-span-4">
            <RevealHeading className="font-serif text-[clamp(2.6rem,4.2vw,3.6rem)] leading-[0.98] font-semibold tracking-[-0.02em]">
              <Words>Healthy Food</Words>
              <span className="block font-normal text-[#E4B65A] italic">
                <Words>Healthy Today</Words>
              </span>
            </RevealHeading>
            <Reveal delay={0.2}>
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-[#FAF5E9]/75">
                Wholesome flours, heirloom traditional rice varieties, and diverse
                millet staples crafted for everyday family kitchens.
              </p>
            </Reveal>
          </div>

          {/* Quick Links */}
          <Reveal delay={0.1} className="md:max-lg:order-2 lg:col-span-2">
            <h3 className="text-[15px] font-semibold text-[#E4B65A]">
              Quick Links
            </h3>
            <ul className="mt-3 text-sm text-[#FAF5E9]/80">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={`/${item.href}`}
                    onClick={(e) => {
                      if (!isPlainClick(e)) return;
                      if (pourToSection(item.href, e.currentTarget)) e.preventDefault();
                    }}
                    className={LINK}
                  >
                    <GrainLabel>{item.label}</GrainLabel>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>

          {/* Product Categories */}
          <Reveal delay={0.2} className="md:max-lg:order-2 lg:col-span-3">
            <h3 className="text-[15px] font-semibold text-[#E4B65A]">
              Product Categories
            </h3>
            <ul className="mt-3 text-sm text-[#FAF5E9]/80">
              {CATEGORIES.map((category) => (
                <li key={category.id}>
                  <Link
                    href="/#products"
                    onClick={(e) => {
                      if (!isPlainClick(e)) return;
                      setCategory(category.id);
                      if (document.querySelector("#products")) {
                        e.preventDefault();
                        scrollToTarget("#products", -74);
                      } else if (pourToSection("#products", e.currentTarget, category.name)) {
                        e.preventDefault();
                      }
                    }}
                    className={LINK}
                  >
                    <GrainLabel>
                      {category.name}{" "}
                      <span className="text-[13px] text-[#FAF5E9]/65">
                        ({category.count})
                      </span>
                    </GrainLabel>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.3} className="max-md:col-span-2 md:max-lg:order-1 lg:col-span-3">
            <h3 className="text-[15px] font-semibold text-[#E4B65A]">Visit or call us</h3>
            <address className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#FAF5E9]/80 not-italic">
              <a
                href={DIRECTIONS_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="block transition-colors hover:text-[#D6A342]"
              >
                {addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </a>
              <a href={TEL_HREF} className="-my-1 block py-2 transition-colors hover:text-[#D6A342]">
                {phoneDisplay}
              </a>
              <p>Open {hours}</p>
            </address>
            <a
              href={whatsappHref()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#E4B65A]/60 px-4 py-2.5 text-sm font-semibold text-[#E4B65A] transition-colors hover:bg-[#E4B65A] hover:text-[#052A1B]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Chat on WhatsApp
            </a>
          </Reveal>
        </div>

      </div>

      <div className="mt-6 lg:mt-2">
        <GrainWordmark />
      </div>

      {/* The soil line: copyright, replay and legal */}
      <div className="bg-[#031C11]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-x-6 gap-y-3 px-4 pt-3 pb-24 text-[13px] text-[#FAF5E9]/75 sm:px-6 sm:pb-10 lg:flex-row lg:px-8 lg:pr-28 lg:pb-6 min-[1460px]:pr-8">
          <p>&copy; {new Date().getFullYear()} Aaro Foods. All rights reserved.</p>
          {onReplayOpening && (
          <button
            type="button"
            onClick={onReplayOpening}
            className="group inline-flex items-center gap-2.5 rounded-full border border-[#E4B65A]/45 py-1.5 pr-4 pl-1.5 font-semibold text-[#F3CB74] transition-colors duration-300 hover:border-[#E4B65A] hover:bg-[#E4B65A]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E4B65A] motion-reduce:hidden"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E4B65A] text-[#052A1B] transition-transform duration-500 group-hover:rotate-[360deg]">
              <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
            </span>
            Watch the opening again
          </button>
          )}
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onOpenLegal("privacy")}
              className="py-2.5 transition-colors hover:text-[#F3CB74]"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal("terms")}
              className="py-2.5 transition-colors hover:text-[#F3CB74]"
            >
              Terms &amp; Conditions
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

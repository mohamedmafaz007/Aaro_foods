"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Clock, MapPin, Phone } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { useSite } from "@/components/layout/SiteShell";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { BRAND_INFO } from "@/data/brand";
import { PRODUCTS, Product } from "@/data/products";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { backdrop } from "@/lib/backdrop";
import {
  DIRECTIONS_HREF,
  EnquiryDetails,
  enquiryMessage,
  GENERAL_ENQUIRY,
  TEL_HREF,
  whatsappHref,
} from "@/lib/contact";
import { PACK_QUALITY } from "@/lib/pictures";
import { GrainSpill, GrainSpillHandle } from "./GrainSpill";
import { OrderPhone } from "./OrderPhone";
import { EMPTY_SLIP, OrderSlip } from "./OrderSlip";
import { Order } from "./PackRail";

const { phoneDisplay, addressLines, hours } = BRAND_INFO.contact;

/** Where the chosen packs come to lie on the counter; the newest three are shown. */
const PLACES = [
  "right-[34%] top-0 w-[8.2rem] [--lean:-9deg] lg:right-auto lg:top-[3%] lg:-left-[4%] lg:w-[11.5rem] lg:[--lean:-13deg]",
  "right-[4%] top-3 w-[8.2rem] [--lean:8deg] lg:top-[34%] lg:-right-[13%] lg:w-[11.5rem] lg:[--lean:12deg]",
  "right-[64%] top-4 w-[8.2rem] [--lean:-3deg] lg:right-auto lg:top-[64%] lg:-left-[2%] lg:w-[11.5rem] lg:[--lean:7deg]",
];

const byId = (id: string | null) => PRODUCTS.find((product) => product.id === id);

/** The shop counter: an order slip, a phone with the message, and whatever is being ordered. */
export function FinalCtaAndContactSection() {
  const { enquiryProduct } = useSite();
  const sectionRef = useRef<HTMLElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);
  const spill = useRef<GrainSpillHandle | null>(null);
  const touched = useRef(false);
  const nextPlace = useRef(0);

  const [draft, setDraft] = useState(EMPTY_SLIP);
  const [order, setOrder] = useState<Order>({});
  const [lying, setLying] = useState<(string | null)[]>([null, null, null]);
  const [sent, setSent] = useState(false);

  /** Puts a pack on the counter, in a free place or instead of the oldest one. */
  const lay = useCallback((id: string) => {
    setLying((prev) => {
      if (prev.includes(id)) return prev;
      const free = prev.indexOf(null);
      const place = free >= 0 ? free : nextPlace.current++ % prev.length;
      return prev.map((held, i) => (i === place ? id : held));
    });
  }, []);

  /* A pack someone asked about elsewhere on the page is on the slip already. */
  useEffect(() => {
    const product = PRODUCTS.find(({ name }) => name === enquiryProduct);
    if (!product) return;
    setSent(false);
    if (touched.current) {
      setOrder((prev) => ({ [product.id]: 1, ...prev }));
    } else {
      setOrder({ [product.id]: 1 });
      setLying([null, null, null]);
    }
    lay(product.id);
  }, [enquiryProduct, lay]);

  const orderRef = useRef(order);
  useEffect(() => {
    orderRef.current = order;
  }, [order]);

  const handleOrder = useCallback(
    (product: Product, count: number, from: HTMLElement) => {
      touched.current = true;
      const before = orderRef.current[product.id] ?? 0;
      setOrder((prev) => {
        if (count > 0) return { ...prev, [product.id]: Math.min(count, 999) };
        const rest = { ...prev };
        delete rest[product.id];
        return rest;
      });
      if (count <= 0) {
        setLying((prev) => prev.map((id) => (id === product.id ? null : id)));
        return;
      }
      if (count < before) return;
      lay(product.id);
      const box = sectionRef.current?.getBoundingClientRect();
      const counter = counterRef.current?.getBoundingClientRect();
      const tapped = from.getBoundingClientRect();
      if (!box || !counter) return;
      // Beside the phone on large screens, on the strip of counter above the slip on small ones.
      const beside = counter.width < box.width * 0.6;
      const side = Math.random() < 0.5 ? 0.1 : 0.94;
      spill.current?.pour(
        product,
        beside
          ? counter.left - box.left + counter.width * side
          : tapped.left + tapped.width / 2,
        counter.top - box.top + counter.height * (beside ? 0.3 + Math.random() * 0.6 : 0.82),
        before ? 14 : 46
      );
    },
    [lay]
  );

  /* While the counter fills the screen, the wheat falling behind it can rest. */
  useScrollProgress(sectionRef, (p) => backdrop.cover("counter", p > 0 && p < 1), {
    start: "top top",
    end: "bottom bottom",
  });
  useEffect(() => () => backdrop.cover("counter", false), []);

  const packs = Object.entries(order).map(([id, count]) => `${byId(id)?.name} x${count}`);
  const details: EnquiryDetails = {
    ...draft,
    product: packs.length ? packs.join(", ") : GENERAL_ENQUIRY,
  };

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="relative isolate overflow-clip bg-[#0C3A26] pt-24 pb-12 text-[#FAF5E9] sm:pb-16 lg:pt-28"
    >
      <Counter />
      <GrainSpill root={sectionRef} handle={spill} />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <RevealHeading className="font-serif text-[2.75rem] leading-[1.02] font-semibold tracking-tight text-[#FFF8E8] sm:text-7xl">
            <Words>{"Product & Retail"}</Words>{" "}
            <span className="font-normal text-[#F3CB74] italic">
              <Words>Enquiry</Words>
            </span>
          </RevealHeading>
          <Reveal className="max-w-md">
            <p className="text-base leading-relaxed text-[#FAF5E9]">
              For your home, your shop or a bulk order. Tell us what you need and
              it goes straight to our WhatsApp.
            </p>
          </Reveal>
        </div>

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] lg:mt-12 lg:grid-cols-[minmax(0,1fr)_clamp(20rem,33vw,28.5rem)] lg:items-start lg:gap-10">
          {/* What is on the counter, with the phone in the middle of it */}
          <div
            ref={counterRef}
            className="relative h-44 sm:h-48 lg:order-2 lg:h-auto lg:self-stretch"
          >
            <Image
              src="/images/scenes/counter-bunch.webp"
              alt=""
              width={1600}
              height={693}
              unoptimized
              className="absolute top-6 -right-28 w-[25rem] max-w-none rotate-[-24deg] lg:hidden"
            />
            <span aria-hidden="true" data-grain-spot="34" className="absolute top-[70%] left-[8%] h-10 w-40 lg:top-[52%] lg:left-0" />
            <span aria-hidden="true" data-grain-spot="46" className="absolute -right-10 bottom-[4%] hidden h-10 w-44 lg:block" />
            <AnimatePresence>
              {lying.map((id, place) => {
                const product = byId(id);
                return (
                  product && (
                    <motion.div
                      key={`${place}-${product.id}`}
                      initial={{ opacity: 0, y: -90, scale: 1.55 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -50, scale: 1.25, transition: { duration: 0.25 } }}
                      transition={{ type: "spring", stiffness: 340, damping: 22 }}
                      className={`absolute z-[3] ${PLACES[place]}`}
                    >
                      <Image
                        src={product.image}
                        quality={PACK_QUALITY}
                        alt=""
                        width={400}
                        height={421}
                        sizes="190px"
                        className="w-full rotate-[var(--lean)] brightness-95 drop-shadow-[14px_17px_10px_rgba(2,14,8,0.6)]"
                      />
                    </motion.div>
                  )
                );
              })}
            </AnimatePresence>
            <Reveal delay={0.15} className="relative z-[4] mx-auto hidden w-full max-w-[29rem] lg:sticky lg:top-24 lg:block">
              <OrderPhone message={enquiryMessage(details)} sent={sent} />
            </Reveal>
          </div>

          <Reveal className="relative">
            <OrderSlip
              draft={draft}
              onDraft={setDraft}
              order={order}
              onOrder={handleOrder}
              details={details}
              sent={sent}
              onSent={setSent}
            />
          </Reveal>
        </div>

        {/* Ways to reach the shop, on paper tags */}
        <Reveal className="mt-14 lg:mt-16">
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-[1fr_1fr_1.42fr_0.92fr] max-sm:[&>li:nth-child(n+3)]:col-span-2">
            <ContactTag
              lean="-1.6deg"
              icon={<WhatsAppIcon className="h-5 w-5" />}
              label="WhatsApp"
              value={phoneDisplay}
              action="Start a chat"
              href={whatsappHref()}
              external
            />
            <ContactTag
              lean="1.1deg"
              icon={<Phone className="h-5 w-5" />}
              label="Call"
              value={phoneDisplay}
              action="Call now"
              href={TEL_HREF}
            />
            <ContactTag
              lean="-0.7deg"
              icon={<MapPin className="h-5 w-5" />}
              label="Visit"
              value={addressLines.join("\n")}
              action="Get directions"
              href={DIRECTIONS_HREF}
              external
            />
            <ContactTag
              lean="1.8deg"
              icon={<Clock className="h-5 w-5" />}
              label="Business hours"
              value={hours}
            />
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

/** Green oak under a warm lamp, with the things that always lie on it. */
function Counter() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      {/* The same board twice, the second one mirrored so the grain runs on */}
      <div className="absolute inset-0 overflow-hidden">
        {["", "-scale-y-100"].map((flip) => (
          <Image
            key={flip}
            src="/images/scenes/counter.webp"
            alt=""
            width={2800}
            height={1990}
            unoptimized
            className={`-mb-px h-1/2 w-full object-cover ${flip}`}
          />
        ))}
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(rgba(6,40,25,0.52),rgba(6,44,28,0.3)_30%,rgba(7,59,39,0.6)_76%,#073B27)]" />
      <div className="lamp-light absolute -top-[30rem] -left-[24rem] h-[80rem] w-[100rem]" />
      <Image
        src="/images/scenes/counter-bunch.webp"
        alt=""
        width={1600}
        height={693}
        unoptimized
        className="absolute top-[23rem] left-[calc(50vw-61rem)] w-[40rem] max-w-none rotate-[-84deg] max-lg:hidden"
      />
      <Image
        src="/images/scenes/counter-flour.webp"
        alt=""
        width={1200}
        height={1029}
        unoptimized
        className="absolute bottom-[14rem] -left-52 w-[30rem] max-w-none max-lg:hidden"
      />
      <Image
        src="/images/scenes/counter-bowl.webp"
        alt=""
        width={1000}
        height={1000}
        unoptimized
        className="absolute -right-32 bottom-[12rem] w-[25rem] max-w-none max-lg:hidden"
      />
    </div>
  );
}

/** A brown paper tag with a punched hole; it lifts when you reach for it. */
function ContactTag({
  icon,
  label,
  value,
  action,
  href,
  external,
  lean,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  action?: string;
  href?: string;
  external?: boolean;
  lean: string;
}) {
  const body = (
    <span className="kraft-tag flex h-full flex-col px-4 pt-9 pb-5 sm:px-6 sm:pb-6">
      <span className="flex items-center gap-2 text-sm font-semibold text-[#4A3010]">
        {icon}
        {label}
      </span>
      <span className="mt-2.5 block font-serif text-[1.24rem] leading-snug font-semibold lining-nums whitespace-pre-line text-[#1F1406] sm:text-[1.5rem] lg:text-[1.32rem] xl:text-[1.5rem]">
        {value}
      </span>
      {action && (
        <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-bold text-[#123D28]">
          {action}
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
        </span>
      )}
    </span>
  );
  const className =
    "group block h-full rotate-[var(--lean)] drop-shadow-[8px_11px_9px_rgba(2,14,8,0.5)] max-sm:rotate-0";
  return (
    <li style={{ "--lean": lean } as React.CSSProperties}>
      {href ? (
        <a
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className={`${className} transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-2 hover:rotate-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F3CB74]`}
        >
          {body}
        </a>
      ) : (
        <div className={className}>{body}</div>
      )}
    </li>
  );
}

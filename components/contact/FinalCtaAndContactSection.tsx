"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Clock, MapPin, Phone } from "lucide-react";
import { GrainField } from "@/components/animations/GrainField";
import { Reveal, RevealHeading, Words } from "@/components/animations/Reveal";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { BRAND_INFO } from "@/data/brand";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import {
  DIRECTIONS_HREF,
  EnquiryDetails,
  enquiryMessage,
  TEL_HREF,
  whatsappHref,
} from "@/lib/contact";
import { smoothstep } from "@/lib/math";
import { EnquiryForm } from "./EnquiryForm";

interface FinalCtaAndContactSectionProps {
  selectedProduct?: string;
}

const { phoneDisplay, addressLines, hours } = BRAND_INFO.contact;

const EMPTY_DRAFT: EnquiryDetails = {
  name: "",
  email: "",
  phone: "",
  product: "General Pantry Enquiry",
  message: "",
};

export function FinalCtaAndContactSection({
  selectedProduct,
}: FinalCtaAndContactSectionProps) {
  const cardSlotRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);

  /* The enquiry card swings up flat, like a lid opening toward you. */
  useScrollProgress(
    cardSlotRef,
    (p) => {
      if (!cardRef.current) return;
      const rest = 1 - smoothstep(p);
      cardRef.current.style.transform = rest
        ? `perspective(1600px) rotateX(${rest * 16}deg) translateY(${rest * 60}px) scale(${1 - rest * 0.05})`
        : "";
    },
    { start: "top bottom", end: "top 45%" }
  );

  return (
    <section
      id="contact"
      className="relative overflow-x-clip bg-gradient-to-b from-[#123D28] via-[#0B3B25] to-[#073B27] pt-14 pb-10 text-[#FAF5E9] sm:pt-20 sm:pb-14"
    >
      <GrainField tone="dark" density={0.7} />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <RevealHeading className="font-serif text-[2.75rem] leading-[1.02] font-semibold tracking-tight text-[#FAF5E9] sm:text-6xl">
            <Words>{"Product & Retail"}</Words>{" "}
            <span className="font-normal text-[#E4B65A] italic">
              <Words>Enquiry</Words>
            </span>
          </RevealHeading>
          <Reveal className="max-w-md">
            <p className="text-base leading-relaxed text-[#FAF5E9]/85">
              For your home, your shop or a bulk order. Tell us what you need and
              it goes straight to our WhatsApp.
            </p>
          </Reveal>
        </div>

        <div ref={cardSlotRef} className="mt-10">
          <div
            ref={cardRef}
            className="grid origin-top overflow-hidden rounded-[30px] bg-[#052A1B] shadow-[0_28px_70px_rgba(0,0,0,0.3)] ring-1 ring-[#D6A342]/30 lg:grid-cols-[7fr_5fr]"
          >
            <div className="p-6 sm:p-9">
              <EnquiryForm
                selectedProduct={selectedProduct}
                variant="dark"
                idPrefix="contact-enquiry"
                onDraftChange={setDraft}
              />
            </div>
            <MessagePreview draft={draft} />
          </div>
        </div>

        {/* Ways to reach the shop */}
        <Reveal className="mt-5">
          <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-[30px] bg-[#FAF5E9]/15 ring-1 ring-[#FAF5E9]/15 lg:grid-cols-[1fr_1fr_1.25fr_0.9fr] max-sm:[&>li:nth-child(n+3)]:col-span-2">
            <ContactTile
              icon={<WhatsAppIcon className="h-5 w-5" />}
              label="WhatsApp"
              value={phoneDisplay}
              action="Start a chat"
              href={whatsappHref()}
              external
            />
            <ContactTile
              icon={<Phone className="h-5 w-5" />}
              label="Call"
              value={phoneDisplay}
              action="Call now"
              href={TEL_HREF}
            />
            <ContactTile
              icon={<MapPin className="h-5 w-5" />}
              label="Visit"
              value={addressLines.join("\n")}
              action="Get directions"
              href={DIRECTIONS_HREF}
              external
            />
            <ContactTile icon={<Clock className="h-5 w-5" />} label="Business hours" value={hours} />
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

function ContactTile({
  icon,
  label,
  value,
  action,
  href,
  external,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  action?: string;
  href?: string;
  external?: boolean;
}) {
  const body = (
    <>
      <span className="flex items-center gap-2.5 text-sm font-medium text-[#FAF5E9]/80">
        <span className="text-[#E4B65A]">{icon}</span>
        {label}
      </span>
      <span className="mt-3 block font-serif text-[1.22rem] leading-snug font-semibold lining-nums whitespace-pre-line sm:text-2xl">
        {value}
      </span>
      {action && (
        <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-semibold text-[#E4B65A]">
          {action}
          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
        </span>
      )}
    </>
  );
  const className = "group flex h-full flex-col bg-[#0A3622] px-4 py-5 sm:p-6";
  return (
    <li>
      {href ? (
        <a
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className={`${className} transition-colors duration-300 hover:bg-[#14492F] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#E4B65A]`}
        >
          {body}
        </a>
      ) : (
        <div className={className}>{body}</div>
      )}
    </li>
  );
}

/** Shows the exact message being written, as it will appear in the chat. */
function MessagePreview({ draft }: { draft: EnquiryDetails }) {
  return (
    <div
      aria-hidden="true"
      className="relative hidden flex-col bg-[#F3E7CD] text-[#1E2A20] lg:flex"
    >
      <div className="flex items-center gap-3 border-b border-[#123D28]/12 px-6 py-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#123D28] font-serif text-2xl font-semibold text-[#E4B65A]">
          A
        </span>
        <span>
          <span className="block font-semibold text-[#123D28]">{BRAND_INFO.name}</span>
          <span className="block text-[13px] text-[#4E5B50]">{phoneDisplay}</span>
        </span>
      </div>
      <div className="flex flex-1 flex-col justify-end p-6">
        <p className="mb-3 text-center text-[13px] text-[#4E5B50]">
          Your message, as we will receive it
        </p>
        <div className="relative ml-auto max-h-[21rem] max-w-[92%] min-w-[70%] overflow-hidden rounded-[18px] rounded-br-[4px] bg-[#DDEFC9] px-4 py-3 shadow-[0_6px_18px_rgba(18,61,40,0.12)]">
          <p className="text-[15px] leading-relaxed break-words whitespace-pre-wrap">
            {enquiryMessage(draft)}
          </p>
        </div>
      </div>
    </div>
  );
}

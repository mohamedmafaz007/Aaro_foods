"use client";

import { ChangeEvent, FormEvent, ReactNode, useState } from "react";
import { AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { BRAND_INFO } from "@/data/brand";
import { Product } from "@/data/products";
import {
  checkEnquiry,
  EnquiryDetails,
  EnquiryErrors,
  enquiryMessage,
  TEL_HREF,
  whatsappHref,
} from "@/lib/contact";
import { Order, PackRail } from "./PackRail";

const PURPOSES = ["My home", "My shop", "A bulk order"];

/** What the visitor writes themselves; the packs come from the order. */
export type SlipDraft = Omit<EnquiryDetails, "product">;

export const EMPTY_SLIP: SlipDraft = { name: "", email: "", phone: "", message: "", purpose: "" };

const ID = "contact-enquiry";

/** Dark blue ink, as if written on the paper by hand. */
const INK =
  "w-full bg-transparent font-serif text-[1.42rem] font-medium text-[#1D3468] italic lining-nums placeholder:text-[#5A5A4A]/70 focus:outline-none";

/** An order slip on the counter: pick packs, fill in a name, send. */
export function OrderSlip({
  draft,
  onDraft,
  order,
  onOrder,
  details,
  sent,
  onSent,
}: {
  draft: SlipDraft;
  onDraft: (draft: SlipDraft) => void;
  order: Order;
  onOrder: (product: Product, count: number, from: HTMLElement) => void;
  /** Everything put together, as it will be sent. */
  details: EnquiryDetails;
  sent: boolean;
  onSent: (sent: boolean) => void;
}) {
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const chosen = Object.keys(order).length > 0;

  const update = (field: keyof SlipDraft, value: string) => {
    onDraft({ ...draft, [field]: value });
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const found = checkEnquiry(details, chosen);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      document.getElementById(`${ID}-${firstInvalid}`)?.focus();
      return;
    }
    window.open(whatsappHref(enquiryMessage(details)), "_blank", "noopener,noreferrer");
    onSent(true);
  };

  const field = (name: "name" | "phone" | "email" | "message", label: string, control: ReactNode) => (
    <div>
      <label htmlFor={`${ID}-${name}`} className="block text-[13px] font-semibold text-[#3B4A3E]">
        {label}
      </label>
      {control}
      {errors[name] && (
        <p
          id={`${ID}-${name}-error`}
          className="mt-1.5 flex items-start gap-1.5 text-[13px] font-medium text-[#A02F12]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {errors[name]}
        </p>
      )}
    </div>
  );

  const control = (name: "name" | "phone" | "email" | "message") => ({
    id: `${ID}-${name}`,
    value: draft[name],
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${ID}-${name}-error` : undefined,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      update(name, e.target.value),
  });

  const line = `${INK} border-b-[1.5px] border-[#123D28]/35 pt-1 pb-1.5 transition-[border-color,box-shadow] duration-200 focus:border-[#123D28] focus:shadow-[0_1px_0_#123D28] aria-invalid:border-[#A02F12]`;

  return (
    <div className="relative">
      {/* The sheet underneath, and the shade they cast on the wood */}
      <div
        aria-hidden="true"
        className="absolute inset-x-1 top-3 bottom-1 rotate-[1.1deg] bg-[#E6D6B2] shadow-[18px_26px_44px_rgba(2,14,8,0.55),5px_7px_12px_rgba(2,14,8,0.4)]"
      />
      <div className="order-slip relative bg-[#FCF6E7] text-[#1E2A20]">
        <div className="px-5 pt-8 pb-7 sm:px-8 sm:pt-9 sm:pb-8">
          {sent ? (
            <SentNote details={details} onEdit={() => onSent(false)} />
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b-[3px] border-double border-[#123D28]/40 pb-3">
                <h3 className="font-serif text-[1.9rem] leading-none font-semibold text-balance text-[#123D28] sm:text-[2.2rem]">
                  What shall we pack for you?
                </h3>
                <p className="font-serif text-lg text-[#6A4A12] italic">Aaro Foods, Madurai</p>
              </div>

              <div className="mt-3">
                <PackRail order={order} onChange={onOrder} />
              </div>

              <fieldset className="mt-4 flex flex-wrap items-center gap-2">
                <legend className="sr-only">Who is it for? (optional)</legend>
                <span aria-hidden="true" className="mr-2 text-[13px] font-semibold text-[#3B4A3E]">
                  It is for
                </span>
                {PURPOSES.map((purpose) => (
                  <label
                    key={purpose}
                    className="cursor-pointer rounded-full border border-[#123D28]/30 px-4 py-2 text-[13px] font-semibold text-[#123D28] transition-colors duration-200 hover:border-[#123D28] has-checked:border-[#123D28] has-checked:bg-[#123D28] has-checked:text-[#FAF5E9] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#123D28]"
                  >
                    <input
                      type="radio"
                      name={`${ID}-purpose`}
                      value={purpose}
                      checked={draft.purpose === purpose}
                      onChange={() => update("purpose", purpose)}
                      // A second tap takes the answer back
                      onClick={() => draft.purpose === purpose && update("purpose", "")}
                      className="sr-only"
                    />
                    {purpose}
                  </label>
                ))}
              </fieldset>

              <div className="mt-5 grid gap-x-7 gap-y-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  {field(
                    "name",
                    "Your name",
                    <input {...control("name")} type="text" autoComplete="name" required className={line} />
                  )}
                </div>
                {field(
                  "phone",
                  "Phone (optional)",
                  <input {...control("phone")} type="tel" autoComplete="tel" className={line} />
                )}
                {field(
                  "email",
                  "Email (optional)",
                  <input {...control("email")} type="email" autoComplete="email" className={line} />
                )}
                <div className="sm:col-span-2">
                  {field(
                    "message",
                    chosen ? "Anything else? (optional)" : "Quantity or message",
                    <textarea
                      {...control("message")}
                      rows={2}
                      required={!chosen}
                      placeholder={
                        chosen ? "A question, or the day you need it by" : "Add packs above, or just ask us here"
                      }
                      className={`${INK} aaro-scroll-thin mt-1 block resize-none bg-[repeating-linear-gradient(transparent_0_2.2rem,rgba(18,61,40,0.35)_2.2rem_calc(2.2rem+1.5px))] bg-local leading-[calc(2.2rem+1.5px)] aria-invalid:bg-[repeating-linear-gradient(transparent_0_2.2rem,#A02F12_2.2rem_calc(2.2rem+1.5px))]`}
                    />
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <button
                  type="submit"
                  className="btn-fill inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#123D28] px-8 py-4 text-[15px] font-bold text-[#FAF5E9] shadow-[0_12px_26px_rgba(18,61,40,0.32)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123D28] sm:w-auto"
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  Send on WhatsApp
                </button>
                <p className="text-[13px] text-[#4E5B50] max-sm:w-full max-sm:text-center">
                  Opens WhatsApp with your message ready.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
      {/* Two strips of paper tape hold it down */}
      <span aria-hidden="true" className="paper-tape absolute -top-3 -left-5 -rotate-[38deg] max-sm:-left-7" />
      <span aria-hidden="true" className="paper-tape absolute -top-3 -right-5 rotate-[38deg] max-sm:-right-7" />
    </div>
  );
}

function SentNote({ details, onEdit }: { details: EnquiryDetails; onEdit: () => void }) {
  return (
    <div role="status" className="relative min-h-[24rem] pt-2 text-[#123D28]">
      <p className="font-serif text-xl text-[#1D3468] italic">For {details.name.trim()}</p>
      <h3 className="mt-3 max-w-[15ch] font-serif text-[2.4rem] leading-[1.02] font-semibold sm:text-5xl">
        One last tap: press send in WhatsApp.
      </h3>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#1E2A20]">
        Your enquiry about {details.product} is typed out and addressed to Aaro Foods. If WhatsApp did
        not open, use the button below or call{" "}
        <a href={TEL_HREF} className="font-semibold whitespace-nowrap underline underline-offset-4">
          {BRAND_INFO.contact.phoneDisplay}
        </a>
        .
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <a
          href={whatsappHref(enquiryMessage(details))}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-fill inline-flex items-center gap-2 rounded-full bg-[#123D28] px-6 py-3 text-sm font-bold text-[#FAF5E9]"
        >
          <WhatsAppIcon className="h-4 w-4" />
          Open WhatsApp
        </a>
        <button
          type="button"
          onClick={onEdit}
          className="rounded-full border border-[#123D28]/35 px-6 py-3 text-sm font-semibold text-[#123D28] transition-colors hover:bg-[#123D28] hover:text-[#FAF5E9]"
        >
          Edit enquiry
        </button>
      </div>
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 2.4, rotate: -24 }}
        animate={{ opacity: 0.82, scale: 1, rotate: -13 }}
        transition={{ delay: 0.25, duration: 0.32, ease: [0.5, 0, 0.9, 0.6] }}
        className="absolute right-0 bottom-0 flex h-36 w-36 flex-col items-center justify-center rounded-full border-[3px] border-[#A8341A] text-center text-[#A8341A] shadow-[inset_0_0_0_4px_#FCF6E7,inset_0_0_0_5.5px_#A8341A] max-sm:relative max-sm:mt-8 max-sm:ml-auto"
      >
        <span className="font-serif text-lg leading-none italic">Aaro Foods</span>
        <span className="my-1.5 text-[1.35rem] leading-[1.02] font-extrabold">
          Ready
          <br />
          to send
        </span>
        <span className="font-serif text-lg leading-none italic">Madurai</span>
      </motion.div>
    </div>
  );
}

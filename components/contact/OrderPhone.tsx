"use client";

import Image from "next/image";
import { ArrowUp } from "lucide-react";
import { BRAND_INFO } from "@/data/brand";

/** A phone on the counter that shows the message exactly as it will arrive. */
export function OrderPhone({ message, sent }: { message: string; sent: boolean }) {
  return (
    <div aria-hidden="true" className="relative aspect-[120/190] w-full">
      <Image
        src="/images/scenes/counter-phone.webp"
        alt=""
        fill
        unoptimized
        className="object-contain"
      />
      {/* The glass, inside the metal edge of the photographed phone */}
      <div className="absolute inset-x-[20.4%] top-[10.2%] bottom-[10.2%] flex flex-col overflow-hidden rounded-[7.6%/3.7%] bg-[#EFE5CF] text-[#1E2A20]">
        <div className="flex items-center gap-2.5 bg-[#0E3221] px-4 pt-7 pb-3 text-[#FAF5E9]">
          <span className="absolute top-2 left-1/2 h-3.5 w-14 -translate-x-1/2 rounded-full bg-black" />
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E4B65A] font-serif text-xl font-semibold text-[#0E3221]">
            A
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-[15px] font-semibold">{BRAND_INFO.name}</span>
            <span className="block text-[13px] whitespace-nowrap text-[#FAF5E9]/85">
              {BRAND_INFO.contact.phoneDisplay}
            </span>
          </span>
        </div>
        <div className="chat-paper flex min-h-0 flex-1 flex-col justify-end p-3">
          <p className="mx-auto mb-auto rounded-lg bg-[#FFFBF0] px-3 py-1.5 text-center text-[13px] leading-snug text-[#4E5B50]">
            {sent ? "Press send in WhatsApp to finish" : "Your message, as we will receive it"}
          </p>
          <div className="mt-3 ml-auto flex max-h-[calc(100%-3.5rem)] max-w-[94%] flex-col justify-end overflow-hidden rounded-2xl rounded-br-[4px] bg-[#DCF0C6] px-3.5 py-2.5 shadow-[0_2px_5px_rgba(60,50,20,0.2)]">
            <p className="text-[14px] leading-[1.45] [overflow-wrap:anywhere] whitespace-pre-wrap">
              {message}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-[#E6D9BC] px-3 pt-2 pb-3.5">
          <span className="flex-1 rounded-full bg-[#FFFBF0] px-3.5 py-2 text-[13px] text-[#5A6258]">
            Message
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1FA855] text-white">
            <ArrowUp className="h-4 w-4" />
          </span>
        </div>
        {/* Lamp light on the glass */}
        <span className="absolute inset-0 bg-[linear-gradient(118deg,rgba(255,236,196,0.34),rgba(255,236,196,0.08)_24%,transparent_25%)]" />
      </div>
    </div>
  );
}

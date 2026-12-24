"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { scrollToTarget } from "@/hooks/useSmoothScroll";
import { whatsappHref } from "@/lib/contact";

/** WhatsApp chat and back-to-top, once the visitor is past the first screen. */
export function FloatingActions() {
  const [show, setShow] = useState(false);
  const [headingUp, setHeadingUp] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setShow(y > 560);
      if (Math.abs(y - last) < 6) return;
      setHeadingUp(y < last);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.9 }}
          transition={{ duration: 0.25 }}
          className="beside-wheat fixed right-4 bottom-4 z-40 flex flex-col items-center gap-2.5 sm:right-6 sm:bottom-6"
        >
          <button
            type="button"
            onClick={() => scrollToTarget(0, 0)}
            aria-label="Back to top"
            className={`flex h-11 w-11 items-center justify-center rounded-full border border-[#D6A342]/45 bg-[#123D28] text-[#FAF5E9] shadow-[0_12px_28px_rgba(7,59,39,0.28)] transition-colors hover:bg-[#073B27] hover:text-[#D6A342] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6A342] ${headingUp ? "" : "max-sm:hidden"}`}
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <a
            href={whatsappHref()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with Aaro Foods on WhatsApp"
            className="flex h-12 w-12 items-center sm:h-14 sm:w-14 justify-center rounded-full bg-[#1FAF57] text-white shadow-[0_12px_28px_rgba(7,59,39,0.32)] transition-transform duration-300 hover:scale-[1.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6A342]"
          >
            <WhatsAppIcon className="h-6 w-6 sm:h-7 sm:w-7" />
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { LEGAL_DOCUMENTS } from "@/data/navigation";

interface LegalModalProps {
  docType: "privacy" | "terms" | null;
  onClose: () => void;
}

export function LegalModal({ docType, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!docType) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [docType, onClose]);

  const content = docType ? LEGAL_DOCUMENTS[docType] : null;

  return (
    <AnimatePresence>
      {content && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={content.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#052A1B]/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="aaro-scroll-thin relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-[26px] border border-[#D6A342]/30 bg-[#FAF5E9] p-6 shadow-2xl sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${content.title}`}
              className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full border border-[#123D28]/15 text-[#123D28] transition-colors hover:bg-[#123D28] hover:text-[#FAF5E9]"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="text-[13px] font-semibold text-[#397A3D]">
              Aaro Foods Information
            </span>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#123D28]">
              {content.title}
            </h2>
            <p className="mt-1.5 text-xs font-medium text-[#4E5B50]">
              {content.updatedNote}
            </p>

            <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#1E2A20]/90">
              {content.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-7 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[#123D28] px-6 py-2.5 text-[13px] font-semibold text-[#FAF5E9] hover:bg-[#073B27]"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

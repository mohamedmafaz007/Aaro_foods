"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { EnquiryForm } from "./EnquiryForm";

interface EnquiryModalProps {
  isOpen: boolean;
  selectedProduct?: string;
  onClose: () => void;
}

export function EnquiryModal({
  isOpen,
  selectedProduct,
  onClose,
}: EnquiryModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Product Enquiry"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-[#052A1B]/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="aaro-scroll-thin relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-[#D6A342]/30 bg-[#FAF5E9] p-6 shadow-[0_32px_90px_rgba(5,42,27,0.45)] sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product enquiry modal"
              className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full border border-[#123D28]/15 text-[#123D28] transition-colors hover:bg-[#123D28] hover:text-[#FAF5E9]"
            >
              <X className="h-5 w-5" />
            </button>

            <span className="text-[13px] font-semibold text-[#397A3D]">
              Aaro Foods Pantry Desk
            </span>
            <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#123D28] sm:text-4xl">
              Request Product Details
            </h2>
            <p className="mt-2 mb-6 text-sm leading-relaxed text-[#4E5B50]">
              Enquire about household availability, retail shelves, or bulk supply
              across any of our 24 flours, traditional rice varieties, and millets.
            </p>

            <EnquiryForm
              selectedProduct={selectedProduct}
              variant="light"
              idPrefix="modal-enquiry"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

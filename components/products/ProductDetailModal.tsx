"use client";

import { useEffect, useMemo } from "react";
import Image from "next/image";
import { CheckCircle2, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { PRODUCTS, Product } from "@/data/products";

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onEnquire: (productName: string) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onSelectProduct,
  onEnquire,
}: ProductDetailModalProps) {
  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [product, onClose]);

  const related = useMemo(() => {
    if (!product) return [];
    return PRODUCTS.filter(
      (item) => item.id !== product.id && item.collection === product.collection
    ).slice(0, 3);
  }, [product]);

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} details`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-[#052A1B]/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="aaro-scroll-thin relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[28px] border border-[#D6A342]/30 bg-[#FAF5E9] shadow-[0_32px_90px_rgba(5,42,27,0.45)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#123D28]/15 bg-[#FAF5E9]/90 text-[#123D28] transition-colors hover:bg-[#123D28] hover:text-[#FAF5E9] sm:top-6 sm:right-6"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left: Isolated pouch pedestal */}
              <div
                style={{ backgroundColor: product.tintBg }}
                className="relative flex flex-col items-center justify-center p-8 md:col-span-5 md:p-10"
              >
                <div
                  aria-hidden="true"
                  style={{
                    background: `radial-gradient(circle, ${product.accentHex}22 0%, transparent 70%)`,
                  }}
                  className="pointer-events-none absolute inset-6 rounded-full"
                />
                <div className="relative z-10 aspect-square w-full max-w-[260px]">
                  <Image
                    src={product.image}
                    alt={`${product.name} — ${product.netWeight}`}
                    width={380}
                    height={380}
                    className="pouch-drop-shadow h-full w-full object-contain"
                  />
                </div>
                <div className="relative z-10 mt-5 flex flex-wrap items-center justify-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#397A3D]/30 bg-white/85 px-3 py-1 text-xs font-semibold text-[#123D28]">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-3.5 w-3.5 items-center justify-center border border-[#186F24]"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#186F24]" />
                    </span>
                    Vegetarian
                  </span>
                  <span className="rounded-full border border-[#123D28]/15 bg-white/85 px-3 py-1 text-xs font-semibold text-[#123D28]">
                    {product.netWeight}
                  </span>
                </div>
              </div>

              {/* Right: Factual editorial overview & culinary uses */}
              <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-7">
                <div>
                  <span className="inline-block text-[13px] font-semibold text-[#397A3D]">
                    {product.collection}
                  </span>
                  <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#123D28] sm:text-4xl">
                    {product.name}
                  </h2>
                  <p className="mt-3 text-[15px] leading-relaxed text-[#1E2A20]/85">
                    {product.shortDescription}
                  </p>

                  {/* Confirmed front-of-pack print only */}
                  <div className="mt-4 rounded-2xl border border-[#D6A342]/35 bg-[#F0E6D3]/65 px-4 py-3">
                    <div className="flex items-start gap-2.5 text-xs leading-relaxed font-medium text-[#123D28]">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#D6A342]" />
                      <div>
                        <p>{product.packLabelPrint}</p>
                        {product.packNote && (
                          <p className="mt-0.5 text-[#4E5B50]">{product.packNote}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Culinary Applications */}
                  <div className="mt-6">
                    <h3 className="text-[13px] font-semibold text-[#4E5B50]">
                      Everyday Culinary Uses
                    </h3>
                    <ul className="mt-3 space-y-2.5">
                      {product.culinaryUses.map((use) => (
                        <li
                          key={use}
                          className="flex items-start gap-2.5 text-sm text-[#1E2A20]/90"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#397A3D]" />
                          <span>{use}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Action & Related */}
                <div className="mt-7 border-t border-[#123D28]/10 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-medium text-[#4E5B50]">
                      Retail & wholesale availability shared on enquiry
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEnquire(product.name);
                      }}
                      className="rounded-full bg-[#123D28] px-6 py-3 text-[13px] font-semibold text-[#FAF5E9] shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#073B27] hover:text-[#D6A342]"
                    >
                      Enquire for Details
                    </button>
                  </div>

                  {related.length > 0 && (
                    <div className="mt-6">
                      <p className="text-[13px] font-semibold text-[#4E5B50]">
                        More from {product.collection}
                      </p>
                      <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                        {related.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelectProduct(item)}
                            className="group flex flex-col items-center rounded-2xl border border-[#123D28]/10 bg-white/70 p-2.5 text-center transition-all hover:border-[#397A3D]/40 hover:bg-white"
                          >
                            <Image
                              src={item.image}
                              alt={item.name}
                              width={80}
                              height={80}
                              className="h-14 w-14 object-contain transition-transform group-hover:scale-105"
                            />
                            <span className="mt-1.5 line-clamp-1 text-xs font-medium text-[#123D28]">
                              {item.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

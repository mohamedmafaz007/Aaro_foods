"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { PRODUCTS, Product } from "@/data/products";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

export function SearchModal({
  isOpen,
  onClose,
  onSelectProduct,
}: SearchModalProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRODUCTS.slice(0, 8);
    return PRODUCTS.filter((product) => {
      const searchable = [
        product.name,
        product.collection,
        product.shortDescription,
        ...(product.searchAliases ?? []),
        ...product.culinaryUses,
      ]
        .join(" ")
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [query]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search Aaro Foods catalogue"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] flex items-start justify-center bg-[#052A1B]/65 px-4 pt-16 pb-8 backdrop-blur-sm sm:pt-24"
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#D6A342]/30 bg-[#FAF5E9] shadow-[0_32px_80px_rgba(5,42,27,0.42)]"
          >
            {/* Search input header */}
            <div className="flex items-center gap-3 border-b border-[#123D28]/12 px-5 py-4">
              <Search className="h-5 w-5 shrink-0 text-[#397A3D]" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search all 24 flours, rice varieties, or millets (e.g. Ragi, Thooyamalli, Jowar)..."
                className="w-full bg-transparent text-base text-[#1E2A20] placeholder:text-[#4E5B50]/65 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#123D28]/15 text-[#123D28] transition-colors hover:bg-[#123D28] hover:text-[#FAF5E9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Results list */}
            <div className="aaro-scroll-thin overflow-y-auto p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between px-1">
                <p className="text-[13px] font-semibold text-[#4E5B50]">
                  {query.trim()
                    ? `${results.length} matching ${results.length === 1 ? "product" : "products"}`
                    : "Popular Staples (All 24 Searchable)"}
                </p>
                {query.trim() && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="text-xs font-semibold text-[#397A3D] hover:underline"
                  >
                    Clear search
                  </button>
                )}
              </div>

              {results.length === 0 ? (
                <div className="rounded-2xl border border-[#123D28]/10 bg-[#F0E6D3]/60 px-6 py-10 text-center">
                  <p className="font-serif text-2xl text-[#123D28]">
                    No matching grains found
                  </p>
                  <p className="mt-1.5 text-sm text-[#4E5B50]">
                    Try searching for &ldquo;Rice Flour&rdquo;, &ldquo;Seeraga Samba&rdquo;,
                    &ldquo;Foxtail&rdquo;, &ldquo;Thooyamalli&rdquo;, or &ldquo;Atta&rdquo;.
                  </p>
                </div>
              ) : (
                <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {results.map((product) => (
                    <li key={product.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProduct(product);
                        }}
                        className="group flex w-full items-center gap-3.5 rounded-2xl border border-[#123D28]/10 bg-white/75 p-3 text-left transition-all hover:border-[#397A3D]/45 hover:bg-white hover:shadow-sm"
                      >
                        <div
                          style={{ backgroundColor: product.tintBg }}
                          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl p-1.5"
                        >
                          <Image
                            src={product.image}
                            alt={product.name}
                            width={120}
                            height={120}
                            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="block text-[13px] font-semibold text-[#397A3D]">
                            {product.collection}
                          </span>
                          <span className="block truncate font-serif text-lg font-semibold text-[#123D28]">
                            {product.name}
                          </span>
                          <span className="block text-xs text-[#4E5B50]">
                            {product.netWeight}
                          </span>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-[#123D28]/40 transition-transform group-hover:translate-x-0.5 group-hover:text-[#123D28]" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

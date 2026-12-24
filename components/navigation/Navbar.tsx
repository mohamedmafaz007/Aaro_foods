"use client";

import { MouseEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { NAV_ITEMS } from "@/data/navigation";
import { useActiveSection } from "@/hooks/useScrollAnimations";
import { isPlainClick } from "@/components/products/ProductLink";
import { LOGO_SIZES } from "@/lib/grains";
import { pourToSection } from "./GrainPour";

interface NavbarProps {
  onOpenSearch: () => void;
  onOpenEnquiry: (productName?: string) => void;
  /** Section to mark as current on pages other than the home page. */
  current?: string;
}

export function Navbar({ onOpenSearch, onOpenEnquiry, current }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const sectionIds = useMemo(() => NAV_ITEMS.map((item) => item.sectionId), []);
  const scrolledTo = useActiveSection(sectionIds);
  const activeSection = current ?? scrolledTo;

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenSearch();
      }
      if (e.key === "Escape" && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onOpenSearch]);

  const handleNavClick = (e: MouseEvent, href: string) => {
    if (!isPlainClick(e)) return;
    setMobileOpen(false);
    if (pourToSection(href, e.currentTarget)) e.preventDefault();
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300 ${
          scrolled || current
            ? "border-b border-[#123D28]/10 bg-[#FAF5E9] shadow-[0_8px_30px_rgba(18,61,40,0.06)]"
            : "bg-transparent"
        }`}
      >
        <nav
          aria-label="Primary navigation"
          className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
        >
          {/* Left: Authentic Background-Removed Aaro Foods Logo */}
          <Link
            href="/#home"
            onClick={(e) => handleNavClick(e, "#home")}
            aria-label="Aaro Foods Home"
            className="group relative flex shrink-0 items-center py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123D28]"
          >
            <Image
              src="/images/logo/aaro-logo-transparent.png"
              alt="Aaro Foods — Healthy Food Healthy Today"
              width={1354}
              height={556}
              priority
              sizes={LOGO_SIZES}
              data-nav-logo
              className="h-11 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.02] sm:h-12"
            />
          </Link>

          {/* Center: Editorial Navigation Links */}
          <ul className="hidden items-center gap-7 lg:flex xl:gap-8">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.sectionId;
              return (
                <li key={item.href}>
                  <Link
                    href={`/${item.href}`}
                    onClick={(e) => handleNavClick(e, item.href)}
                    className={`group relative py-2 text-[13.5px] font-medium tracking-[0.04em] transition-colors ${
                      isActive
                        ? "text-[#123D28]"
                        : "text-[#1E2A20]/78 hover:text-[#123D28]"
                    }`}
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-[2px] origin-left rounded-full bg-gradient-to-r from-[#397A3D] to-[#D6A342] transition-transform duration-300 ${
                        isActive
                          ? "scale-x-100"
                          : "scale-x-0 group-hover:scale-x-100"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Right: Search & Product Enquiry */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search all 24 products"
              title="Search products (Ctrl+K)"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#123D28]/15 bg-[#FAF5E9]/70 text-[#123D28] transition-all hover:border-[#123D28]/40 hover:bg-[#F0E6D3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123D28]"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onOpenEnquiry()}
              className="hidden rounded-full bg-[#123D28] px-5 py-2.5 text-[13px] font-semibold text-[#FAF5E9] shadow-[0_6px_18px_rgba(18,61,40,0.18)] transition-all hover:-translate-y-0.5 hover:bg-[#073B27] hover:text-[#D6A342] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123D28] sm:inline-flex"
            >
              Product Enquiry
            </button>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-hidden={mobileOpen}
              tabIndex={mobileOpen ? -1 : 0}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#123D28]/15 bg-[#FAF5E9]/85 text-[#123D28] lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-[#073B27]/40 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              role="dialog"
              aria-label="Mobile Navigation"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="ml-auto flex h-full w-full max-w-sm flex-col justify-between bg-[#FAF5E9] p-6 shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#123D28]/12 pb-5">
                  <Image
                    src="/images/logo/aaro-logo-transparent.png"
                    alt="Aaro Foods"
                    width={1354}
                    height={556}
                    sizes={LOGO_SIZES}
                    className="h-10 w-auto object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-[#123D28]/15 text-[#123D28]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <ul className="mt-7 flex flex-col gap-2">
                  {NAV_ITEMS.map((item) => {
                    const isActive = activeSection === item.sectionId;
                    return (
                      <li key={item.href}>
                        <Link
                          href={`/${item.href}`}
                          onClick={(e) => handleNavClick(e, item.href)}
                          className={`flex items-center justify-between rounded-xl px-4 py-3.5 text-lg font-medium transition-colors ${
                            isActive
                              ? "bg-[#123D28] text-[#FAF5E9]"
                              : "text-[#1E2A20] hover:bg-[#F0E6D3]"
                          }`}
                        >
                          <span className="font-serif text-2xl">{item.label}</span>
                          <span className="text-[13px] opacity-60">
                            Go
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="space-y-3 border-t border-[#123D28]/12 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenSearch();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[#123D28]/25 bg-[#F0E6D3]/60 px-5 py-3 text-sm font-semibold text-[#123D28]"
                >
                  <Search className="h-4 w-4" />
                  Search 24 Products
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenEnquiry();
                  }}
                  className="flex w-full items-center justify-center rounded-full bg-[#123D28] px-5 py-3.5 text-sm font-semibold text-[#FAF5E9]"
                >
                  Product Enquiry
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

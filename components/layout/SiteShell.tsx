"use client";

import { createContext, ReactNode, useContext, useMemo, useState } from "react";
import { MotionConfig } from "motion/react";
import { GrainField, GrainFieldProps } from "@/components/animations/GrainField";
import { EnquiryModal } from "@/components/contact/EnquiryModal";
import { FooterSection } from "@/components/footer/FooterSection";
import { LegalModal } from "@/components/footer/LegalModal";
import { Navbar } from "@/components/navigation/Navbar";
import { SearchModal } from "@/components/navigation/SearchModal";
import { WheatScrollbar } from "@/components/navigation/WheatScrollbar";
import { FloatingActions } from "@/components/ui/FloatingActions";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";

interface Site {
  openEnquiry: (productName?: string) => void;
  /** What the enquiry forms are about. */
  enquiryProduct?: string;
}

const SiteContext = createContext<Site>({ openEnquiry: () => {} });
export const useSite = () => useContext(SiteContext);

interface SiteShellProps {
  children: ReactNode;
  /** Drawn above everything else: the opening. */
  overlay?: ReactNode;
  /** Holds the page still while something covers it. */
  paused?: boolean;
  onReplayOpening?: () => void;
  /** Product this page is about, filled in on every enquiry form. */
  productName?: string;
  /** Menu item to mark on pages other than the home page. */
  currentSection?: string;
  grain?: GrainFieldProps;
}

/** What every page shares: menu, footer, popups, smooth scrolling and the falling grain. */
export function SiteShell({
  children,
  overlay,
  paused = false,
  onReplayOpening,
  productName,
  currentSection,
  grain,
}: SiteShellProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryProduct, setEnquiryProduct] = useState(productName);
  const [legalDoc, setLegalDoc] = useState<"privacy" | "terms" | null>(null);

  useSmoothScroll(searchOpen || enquiryOpen || legalDoc !== null || paused);

  const site = useMemo<Site>(
    () => ({
      enquiryProduct,
      openEnquiry: (name) => {
        setEnquiryProduct(name ?? productName ?? "General Pantry Enquiry");
        setEnquiryOpen(true);
      },
    }),
    [enquiryProduct, productName]
  );

  return (
    <MotionConfig reducedMotion="user">
      <SiteContext.Provider value={site}>
        {overlay}

        <Navbar
          onOpenSearch={() => setSearchOpen(true)}
          onOpenEnquiry={site.openEnquiry}
          current={currentSection}
        />

        {/* Section colours sit at z -20, the falling grain at -10, everything else above */}
        <main className="relative isolate">
          <GrainField {...grain} fixed />
          {children}
        </main>

        <FooterSection onOpenLegal={setLegalDoc} onReplayOpening={onReplayOpening} />

        <FloatingActions />
        <WheatScrollbar />

        <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
        <EnquiryModal
          isOpen={enquiryOpen}
          selectedProduct={enquiryProduct}
          onClose={() => setEnquiryOpen(false)}
        />
        <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
      </SiteContext.Provider>
    </MotionConfig>
  );
}

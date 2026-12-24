"use client";

import { useCallback, useRef, useState } from "react";
import { MotionConfig } from "motion/react";
import { GrainMarquee } from "@/components/animations/GrainMarquee";
import { ScrollProgressRail } from "@/components/animations/ScrollProgressRail";
import { SplashCurtain } from "@/components/animations/SplashCurtain";
import { BrandStorySection } from "@/components/brand/BrandStorySection";
import { ProductGallerySection } from "@/components/brand/ProductGallerySection";
import { WhyAaroSection } from "@/components/brand/WhyAaroSection";
import { CategoryDiscoverySection } from "@/components/categories/CategoryDiscoverySection";
import { EnquiryModal } from "@/components/contact/EnquiryModal";
import { FinalCtaAndContactSection } from "@/components/contact/FinalCtaAndContactSection";
import { SunriseSection } from "@/components/contact/SunriseSection";
import { FooterSection } from "@/components/footer/FooterSection";
import { LegalModal } from "@/components/footer/LegalModal";
import { FlyingPack } from "@/components/hero/FlyingPack";
import { HeroSection } from "@/components/hero/HeroSection";
import { Navbar } from "@/components/navigation/Navbar";
import { SectionPour } from "@/components/navigation/SectionPour";
import { SearchModal } from "@/components/navigation/SearchModal";
import { FeaturedProductsSection } from "@/components/products/FeaturedProductsSection";
import { ProductDetailModal } from "@/components/products/ProductDetailModal";
import { InteractiveShowcaseSection } from "@/components/storytelling/InteractiveShowcaseSection";
import { PinnedStorySection } from "@/components/storytelling/PinnedStorySection";
import { FloatingActions } from "@/components/ui/FloatingActions";
import { CategorySlug, Product } from "@/data/products";
import { getActiveLenis, useSmoothScroll } from "@/hooks/useSmoothScroll";
import { ScrollTrigger } from "@/lib/gsap";

export default function HomePage() {
  const [activeCategory, setActiveCategory] = useState<CategorySlug>("all");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [enquiredProductName, setEnquiredProductName] = useState<string | undefined>(
    undefined
  );
  const [legalDoc, setLegalDoc] = useState<"privacy" | "terms" | null>(null);

  const [introReady, setIntroReady] = useState(false);
  const openingRef = useRef<HTMLDivElement>(null);
  /** Counts how often the opening has played; the footer can start it again. */
  const [splashRun, setSplashRun] = useState(0);
  const [splashOpen, setSplashOpen] = useState(true);

  const handleSplashReveal = useCallback(() => setIntroReady(true), []);
  const handleSplashComplete = useCallback(() => {
    setSplashOpen(false);
    window.setTimeout(() => ScrollTrigger.refresh(), 120);
  }, []);
  const handleReplayCovered = useCallback(() => {
    setIntroReady(false);
    getActiveLenis()?.scrollTo(0, { immediate: true, force: true });
  }, []);
  const handleReplay = useCallback(() => {
    delete document.documentElement.dataset.splashSkipped;
    setSplashOpen(true);
    setSplashRun((run) => run + 1);
  }, []);

  const isAnyModalOpen =
    isSearchOpen ||
    selectedProduct !== null ||
    enquiryModalOpen ||
    legalDoc !== null;

  useSmoothScroll(isAnyModalOpen || splashOpen);

  const handleOpenEnquiry = (productName?: string) => {
    setEnquiredProductName(productName ?? "General Pantry Enquiry");
    setEnquiryModalOpen(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <SplashCurtain
        key={splashRun}
        replay={splashRun > 0}
        onCovered={handleReplayCovered}
        onReveal={handleSplashReveal}
        onComplete={handleSplashComplete}
      />

      <Navbar
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenEnquiry={handleOpenEnquiry}
      />

      <ScrollProgressRail />

      <main className="relative">
        {/* The first hero pack flies from one scene into the other */}
        <div ref={openingRef} className="relative">
          <HeroSection introReady={introReady} onSelectProduct={setSelectedProduct} />
          <PinnedStorySection />
          <FlyingPack scope={openingRef} />
        </div>

        <GrainMarquee />

        <CategoryDiscoverySection onSelectCategory={setActiveCategory} />

        <FeaturedProductsSection
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          onViewProduct={setSelectedProduct}
          onEnquireProduct={handleOpenEnquiry}
        />

        <InteractiveShowcaseSection
          onViewProduct={setSelectedProduct}
          onEnquireProduct={handleOpenEnquiry}
        />

        <BrandStorySection onViewProduct={setSelectedProduct} />

        <WhyAaroSection />

        <ProductGallerySection onViewProduct={setSelectedProduct} />

        <SunriseSection />

        <FinalCtaAndContactSection selectedProduct={enquiredProductName} />
      </main>

      <FooterSection
        onSelectCategory={setActiveCategory}
        onOpenLegal={setLegalDoc}
        onReplayOpening={handleReplay}
      />

      <FloatingActions />

      <SectionPour />

      {/* Interactive Modals */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProduct={setSelectedProduct}
      />

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onSelectProduct={setSelectedProduct}
        onEnquire={handleOpenEnquiry}
      />

      <EnquiryModal
        isOpen={enquiryModalOpen}
        selectedProduct={enquiredProductName}
        onClose={() => setEnquiryModalOpen(false)}
      />

      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </MotionConfig>
  );
}

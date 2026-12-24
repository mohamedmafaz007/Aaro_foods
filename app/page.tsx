"use client";

import { useCallback, useRef, useState } from "react";
import { GrainMarquee } from "@/components/animations/GrainMarquee";
import { ScrollProgressRail } from "@/components/animations/ScrollProgressRail";
import { SplashCurtain } from "@/components/animations/SplashCurtain";
import { BrandStorySection } from "@/components/brand/BrandStorySection";
import { ProductGallerySection } from "@/components/brand/ProductGallerySection";
import { WhyAaroSection } from "@/components/brand/WhyAaroSection";
import { CategoryDiscoverySection } from "@/components/categories/CategoryDiscoverySection";
import { FinalCtaAndContactSection } from "@/components/contact/FinalCtaAndContactSection";
import { SunriseSection } from "@/components/contact/SunriseSection";
import { FlyingPack } from "@/components/hero/FlyingPack";
import { HeroSection } from "@/components/hero/HeroSection";
import { SiteShell } from "@/components/layout/SiteShell";
import { FeaturedProductsSection } from "@/components/products/FeaturedProductsSection";
import { InteractiveShowcaseSection } from "@/components/storytelling/InteractiveShowcaseSection";
import { PinnedStorySection } from "@/components/storytelling/PinnedStorySection";
import { getActiveLenis } from "@/hooks/useSmoothScroll";
import { ScrollTrigger } from "@/lib/gsap";
import { visit } from "@/lib/visit";

export default function HomePage() {
  const openingRef = useRef<HTMLDivElement>(null);
  /** Counts how often the opening has played; the footer can start it again. */
  const [splashRun, setSplashRun] = useState(0);
  const [splashOpen, setSplashOpen] = useState(!visit.openingSeen);
  const [introReady, setIntroReady] = useState(visit.openingSeen);

  const handleSplashReveal = useCallback(() => setIntroReady(true), []);
  const handleSplashComplete = useCallback(() => {
    visit.openingSeen = true;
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

  return (
    <SiteShell
      paused={splashOpen}
      onReplayOpening={handleReplay}
      overlay={
        splashOpen && (
          <SplashCurtain
            key={splashRun}
            replay={splashRun > 0}
            onCovered={handleReplayCovered}
            onReveal={handleSplashReveal}
            onComplete={handleSplashComplete}
          />
        )
      }
    >
      <ScrollProgressRail />

      {/* The first hero pack flies from one scene into the other */}
      <div ref={openingRef} className="relative">
        <HeroSection introReady={introReady} />
        <PinnedStorySection />
        <FlyingPack scope={openingRef} />
      </div>

      <GrainMarquee />
      <CategoryDiscoverySection />
      <FeaturedProductsSection />
      <InteractiveShowcaseSection />
      <BrandStorySection />
      <WhyAaroSection />
      <ProductGallerySection />
      <SunriseSection />
      {/* The counter slides over the field while the sun is still up */}
      <div className="relative z-10 overflow-clip stage:-mt-[40svh] stage:rounded-t-[2.5rem] stage:shadow-[0_-24px_60px_rgba(20,12,2,0.45)]">
        <FinalCtaAndContactSection />
      </div>
    </SiteShell>
  );
}

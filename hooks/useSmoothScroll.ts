"use client";

import { useCallback, useEffect, useRef } from "react";
import Lenis from "lenis";
import {
  gsap,
  ScrollTrigger,
  STAGE_QUERY,
  prefersReducedMotion,
  registerGsapPlugins,
} from "@/lib/gsap";

let activeLenisInstance: Lenis | null = null;

export function getActiveLenis(): Lenis | null {
  return activeLenisInstance;
}

export function scrollToTarget(
  target: string | number | HTMLElement,
  offset = -76,
  /** Jump without gliding; also works while smooth scrolling is paused. */
  immediate = false
) {
  if (typeof window === "undefined") return;

  // Sticky full-height scenes must land exactly on their first frame.
  const section = typeof target === "string" ? document.querySelector(target) : null;
  if (section?.hasAttribute("data-scroll-scene") && window.matchMedia(STAGE_QUERY).matches) {
    offset = 0;
  }

  if (activeLenisInstance) {
    activeLenisInstance.scrollTo(target, {
      offset,
      immediate,
      force: immediate,
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
    return;
  }

  if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: immediate ? "auto" : "smooth" });
    return;
  }

  const el =
    typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (el) {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }
}

export function useSmoothScroll(isModalOpen: boolean) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    registerGsapPlugins();

    if (prefersReducedMotion()) {
      return;
    }

    const lenis = new Lenis({
      // Glides toward the wheel position continuously. A fixed duration would
      // restart its easing on every wheel notch, which feels like snagging.
      lerp: 0.1,
      smoothWheel: true,
    });

    lenisRef.current = lenis;
    activeLenisInstance = lenis;

    const handleScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on("scroll", handleScroll);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    const refreshTimeout = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 350);

    /* Re-measure when the page height changes, but never in the middle of a scroll. */
    let resizeTimer: number | undefined;
    let measuredHeight = document.body.offsetHeight;
    const refreshWhenIdle = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (lenis.isScrolling) {
          refreshWhenIdle();
          return;
        }
        measuredHeight = document.body.offsetHeight;
        ScrollTrigger.refresh();
      }, 140);
    };
    const resizeObserver = new ResizeObserver(() => {
      if (Math.abs(document.body.offsetHeight - measuredHeight) > 1) refreshWhenIdle();
    });
    resizeObserver.observe(document.body);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        ScrollTrigger.refresh();
      });
    }

    return () => {
      window.clearTimeout(refreshTimeout);
      window.clearTimeout(resizeTimer);
      resizeObserver.disconnect();
      gsap.ticker.remove(tickerFn);
      lenis.off("scroll", handleScroll);
      lenis.destroy();
      lenisRef.current = null;
      if (activeLenisInstance === lenis) {
        activeLenisInstance = null;
      }
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (isModalOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [isModalOpen]);

  const scrollTo = useCallback((target: string | number | HTMLElement, offset = -76) => {
    scrollToTarget(target, offset);
  }, []);

  return { scrollTo };
}

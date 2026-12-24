"use client";

import { RefObject, useEffect, useRef } from "react";
import {
  gsap,
  MOTION_OK_QUERY,
  registerGsapPlugins,
  ScrollTrigger,
} from "@/lib/gsap";

interface ScrollProgressOptions {
  start?: string;
  end?: string;
  /** Media query that must match for the effect to run. */
  media?: string;
  /** Called when the media query stops matching, to undo inline styles. */
  onDisable?: () => void;
}

/**
 * Calls onProgress (0 to 1) as the element travels between start and end.
 * Writes should go straight to refs so scrolling never re-renders React.
 */
export function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  onProgress: (progress: number) => void,
  {
    start = "top bottom",
    end = "bottom top",
    media = MOTION_OK_QUERY,
    onDisable,
  }: ScrollProgressOptions = {}
) {
  const progressRef = useRef(onProgress);
  const disableRef = useRef(onDisable);

  useEffect(() => {
    progressRef.current = onProgress;
    disableRef.current = onDisable;
  });

  useEffect(() => {
    registerGsapPlugins();
    const mm = gsap.matchMedia();

    mm.add(media, () => {
      if (!ref.current) return;
      const st = ScrollTrigger.create({
        trigger: ref.current,
        start,
        end,
        onUpdate: (self) => progressRef.current(self.progress),
        onRefresh: (self) => progressRef.current(self.progress),
      });
      progressRef.current(st.progress);
      return () => {
        st.kill();
        disableRef.current?.();
      };
    });

    return () => mm.revert();
  }, [ref, start, end, media]);
}

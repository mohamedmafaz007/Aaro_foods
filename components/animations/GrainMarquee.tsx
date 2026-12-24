"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { PRODUCTS, Product } from "@/data/products";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { PACK_QUALITY } from "@/lib/pictures";

const ROWS: Product[][] = [
  PRODUCTS.filter((p) => p.collection === "Traditional Rice Flours"),
  PRODUCTS.filter((p) => p.collection === "Millet & Speciality Flours"),
];

const shortName = (name: string) =>
  name.replace(/\s*\(.*?\)/, "").replace(/ (Rice )?Flour$/, "");

/** Two rows of grain names that run with the scroll: direction and speed both follow it. */
export function GrainMarquee() {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (!rootRef.current || prefersReducedMotion()) return;
    const offsets = ROWS.map(() => 0);
    let visible = false;
    let last = window.scrollY;
    let speed = 0;
    let heading = 1;

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(rootRef.current);

    const tick = (_time: number, deltaMs: number) => {
      const scrolled = window.scrollY - last;
      last = window.scrollY;
      if (!visible) return;
      if (Math.abs(scrolled) > 1) heading = Math.sign(scrolled);
      speed += (Math.max(-90, Math.min(90, scrolled)) - speed) * 0.1;

      trackRefs.current.forEach((track, i) => {
        if (!track) return;
        const half = track.scrollWidth / 2;
        const dir = i % 2 === 0 ? -1 : 1;
        const move = ((heading * 46 * Math.min(deltaMs, 50)) / 1000 + speed * 0.55) * dir;
        offsets[i] = (((offsets[i] + move) % half) - half) % half;
        track.style.transform = `translate3d(${offsets[i]}px, 0, 0) skewX(${speed * -0.12}deg)`;
      });
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="relative overflow-hidden pt-6 pb-10 select-none sm:pb-14"
    >
      {ROWS.map((row, r) => (
        <div
          key={r}
          ref={(el) => {
            trackRefs.current[r] = el;
          }}
          className="flex w-max items-center will-change-transform"
        >
          {[...row, ...row].map((product, i) => (
            <span key={i} className="flex shrink-0 items-center">
              <span
                className={`px-5 font-serif text-[clamp(3.2rem,8vw,7.5rem)] leading-[1.22] whitespace-nowrap sm:px-8 ${
                  r === 0 ? "font-semibold text-[#123D28]" : "font-normal text-[#397A3D] italic"
                }`}
              >
                {shortName(product.name)}
              </span>
              <Image
                src={product.image}
                quality={PACK_QUALITY}
                alt=""
                width={160}
                height={160}
                className="h-[clamp(3rem,6.4vw,6rem)] w-auto object-contain"
              />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

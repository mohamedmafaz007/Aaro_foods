"use client";

import { RefObject, useEffect, useRef } from "react";
import Image from "next/image";
import { PINNED_STORY_STAGES } from "@/data/brand";
import { gsap, registerGsapPlugins, ScrollTrigger, STAGE_QUERY } from "@/lib/gsap";
import { lerp, smoothstep } from "@/lib/math";
import { PACK_QUALITY } from "@/lib/pictures";

/**
 * Carries the front hero pack down into the story section.
 *
 * Both sections are sticky scenes. Between "hero lets go" and "story locks in"
 * this overlay stands in for the two real packs, moving from one slot to the other.
 */
export function FlyingPack({ scope }: { scope: RefObject<HTMLDivElement | null> }) {
  const packRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    registerGsapPlugins();
    const mm = gsap.matchMedia();

    mm.add(STAGE_QUERY, () => {
      const root = scope.current;
      const pack = packRef.current;
      if (!root || !pack) return;

      const find = (sel: string) => root.querySelector<HTMLElement>(sel);
      const fromStage = find('[data-flight-stage="from"]');
      const toStage = find('[data-flight-stage="to"]');
      const fromSlot = find('[data-flight-slot="from"]');
      const toSlot = find('[data-flight-slot="to"]');
      const fromPack = find('[data-flight-pack="from"]');
      const toPack = find('[data-flight-pack="to"]');
      const story = toStage?.parentElement;
      if (!fromStage || !toStage || !fromSlot || !toSlot || !fromPack || !toPack || !story) {
        return;
      }

      /** Layout position within a sticky stage, ignoring transforms. */
      const offsetIn = (el: HTMLElement, stage: HTMLElement) => {
        let x = 0;
        let y = 0;
        let node: HTMLElement | null = el;
        while (node && node !== stage) {
          x += node.offsetLeft;
          y += node.offsetTop;
          node = node.offsetParent as HTMLElement | null;
        }
        return { x, y, w: el.offsetWidth };
      };

      let a = { x: 0, y: 0, w: 1 };
      let b = { x: 0, y: 0, w: 1 };
      let storyTop = 0;
      let vh = window.innerHeight;

      const measure = () => {
        a = offsetIn(fromSlot, fromStage);
        b = offsetIn(toSlot, toStage);
        storyTop = story.offsetTop;
        vh = window.innerHeight;
        pack.style.width = `${a.w}px`;
      };

      const place = (p: number) => {
        const flying = p > 0 && p < 1;
        pack.style.visibility = flying ? "visible" : "hidden";
        fromPack.style.visibility = p > 0 ? "hidden" : "visible";
        toPack.style.visibility = p < 1 ? "hidden" : "visible";
        if (!flying) return;
        const arc = Math.sin(p * Math.PI);
        const x = lerp(a.x, b.x, smoothstep(p));
        const y = storyTop - vh + p * vh + lerp(a.y, b.y, smoothstep(p));
        const scale = lerp(1, b.w / a.w, smoothstep(p)) * (1 + arc * 0.06);
        pack.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${arc * -9}deg) scale(${scale})`;
      };

      const st = ScrollTrigger.create({
        trigger: story,
        start: "top bottom",
        end: "top top",
        onUpdate: (self) => place(self.progress),
        onRefresh: (self) => {
          measure();
          place(self.progress);
        },
      });
      measure();
      place(st.progress);

      return () => {
        st.kill();
        pack.style.visibility = "hidden";
        fromPack.style.visibility = "";
        toPack.style.visibility = "";
      };
    });

    return () => mm.revert();
  }, [scope]);

  const { productImage } = PINNED_STORY_STAGES[0];

  return (
    <div
      ref={packRef}
      aria-hidden="true"
      style={{ visibility: "hidden" }}
      className="pointer-events-none absolute top-0 left-0 z-30 aspect-[1140/1200] origin-top-left will-change-transform"
    >
      <Image
        src={productImage}
        quality={PACK_QUALITY}
        alt=""
        width={640}
        height={674}
        loading="eager"
        className="pouch-drop-shadow h-full w-full object-contain"
      />
    </div>
  );
}

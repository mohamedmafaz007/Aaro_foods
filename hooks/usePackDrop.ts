"use client";

import { RefObject, useEffect, useRef } from "react";
import { Product } from "@/data/products";
import { prefersReducedMotion } from "@/lib/gsap";
import { grainOf } from "@/lib/looks";
import { DropStart, packDrop, raiseDust } from "@/lib/packDrop";

/** What the falling packs share: the shelf they come from, and whether visitors saw the page yet. */
export interface DropScene {
  shelf: HTMLElement | null;
  /** Cards that appear after the first look at the page always get their pack dropped in. */
  live: boolean;
}

/** Longest wait for a pack that is not ready to fall, in milliseconds. */
const PATIENCE = 1800;
/** About how long a fall takes, in milliseconds. */
const FLIGHT = 700;
const MENU_HEIGHT = 76;

/**
 * Drops a card's pack into it when the card scrolls into view. The five everyday packs
 * jump off the wooden shelf, the others come down from above the screen.
 *
 * The pack itself moves, from an offset back to its own place. Without scripts, with
 * reduced motion or if anything fails, it simply stands in its card.
 */
export function usePackDrop(
  cardRef: RefObject<HTMLElement | null>,
  product: Product,
  index: number,
  scene: RefObject<DropScene>
) {
  const place = useRef(index);
  useEffect(() => {
    place.current = index;
  }, [index]);

  useEffect(() => {
    const card = cardRef.current;
    const find = (name: string) => card?.querySelector<HTMLElement>(`[data-pack-${name}]`) ?? null;
    const [slot, pack, shadow, dust] = [find("slot"), find("drop"), find("shadow"), find("dust")];
    const picture = pack?.querySelector("img");
    const section = card?.closest("section");
    // Lifts the falling pack over the cards beside it.
    const layer = card?.parentElement;
    if (!card || !slot || !pack || !shadow || !dust || !picture || !section || !layer) return;
    if (prefersReducedMotion()) return;

    let waiting = false;
    /** In view, but not falling yet. */
    let called = false;
    let ticket = 0;
    let landing = 0;
    let settleDust = () => {};
    let running: Animation[] = [];

    const clear = () => {
      cancelAnimationFrame(ticket);
      running.forEach((animation) => animation.cancel());
      running = [];
      window.clearTimeout(landing);
      settleDust();
      layer.style.zIndex = "";
      pack.style.pointerEvents = "";
    };
    const show = (visible: boolean) => {
      pack.style.opacity = shadow.style.opacity = visible ? "" : "0";
    };
    const holdBack = () => {
      clear();
      waiting = true;
      called = false;
      show(false);
    };

    /** The same pack on the shelf, while the shelf can be seen. */
    const onShelf = () => {
      const twin = scene.current.shelf?.querySelector<HTMLImageElement>(
        `[data-shelf-pack="${product.slug}"]`
      );
      return twin && twin.getBoundingClientRect().bottom > MENU_HEIGHT ? twin : null;
    };
    const steady = (twin: HTMLElement) => {
      const { opacity, transform } = getComputedStyle(twin.closest("li") ?? twin);
      const m = new DOMMatrix(transform);
      const still = Number(opacity) > 0.98 && Math.abs(m.f) < 2 && Math.abs(m.b) < 0.02;
      return { seen: Number(opacity) > 0.02, still };
    };

    const measure = (twin?: HTMLImageElement | null): DropStart => {
      const to = slot.getBoundingClientRect();
      const tall = picture.naturalHeight / picture.naturalWidth || 1.09;
      const height = Math.min(to.height, to.width * tall);
      if (twin) {
        const from = twin.getBoundingClientRect();
        const start = {
          x: from.left + from.width / 2 - (to.left + to.width / 2),
          y: from.bottom - to.bottom,
          scale: Math.min(from.height, from.width * tall) / height,
          standing: true,
        };
        if (start.y < -40) return start;
      }
      const side = place.current % 2 ? 1 : -1;
      return { x: side * to.width * 0.16, y: Math.min(-to.bottom - 24, -260), scale: 0.92, standing: false };
    };

    const fall = (twin?: HTMLImageElement | null) => {
      called = false;
      const start = measure(twin);
      const side = Math.abs(start.x) < 24 ? (place.current % 2 ? 1 : -1) : start.x > 0 ? -1 : 1;
      const drop = packDrop(start, side);
      pack.style.opacity = "";
      // Packs from above come out from behind the filter bar; those off the shelf pass in front.
      layer.style.zIndex = start.standing ? "30" : "10";
      pack.style.pointerEvents = "none";

      const main = pack.animate(drop.frames, { duration: drop.duration, easing: "linear" });
      main.onfinish = () => {
        layer.style.zIndex = "";
        pack.style.pointerEvents = "";
        running = [];
      };
      running = [main];
      landing = window.setTimeout(() => {
        shadow.style.opacity = "";
        running.push(shadow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 }));
        settleDust = raiseDust(dust, grainOf(product), drop.force, card.offsetWidth + 20);
        // The card gives under the weight. `translate` leaves the card's own transform alone.
        running.push(
          card.animate(
            [
              { translate: "0 0" },
              { translate: `0 ${(7 * drop.force).toFixed(1)}px`, offset: 0.2, easing: "ease-in-out" },
              { translate: "0 -2px", offset: 0.55, easing: "ease-in-out" },
              { translate: "0 0" },
            ],
            { duration: 460, easing: "ease-out" }
          )
        );
      }, drop.landsAt);

      if (!start.standing || !twin) return;
      // The shelf is deep: the next pack stands behind and slides to the front.
      const behind = { transform: "translateY(-3%) scale(0.9)", filter: "brightness(0.6)" };
      running.push(
        twin.animate(
          [
            behind,
            { ...behind, offset: 0.4, easing: "cubic-bezier(0.3, 1.3, 0.5, 1)" },
            { transform: "none", filter: "brightness(1)" },
          ],
          { duration: 1050 }
        )
      );
      scene.current.shelf?.animate(
        [{ translate: "0 0" }, { translate: "0 3px" }, { translate: "0 -1.5px" }, { translate: "0 0" }],
        { delay: drop.leavesAt - 60, duration: 320, easing: "ease-out" }
      );
    };

    /**
     * Falls once the card has faded in, its picture is there and the shelf is still, early
     * enough for the card to be in the middle of things when the pack lands.
     */
    const call = () => {
      waiting = false;
      let since = performance.now();
      let moved = since;
      let last = { at: since, top: slot.getBoundingClientRect().top };
      const look = (now: number) => {
        const { top, height } = slot.getBoundingClientRect();
        const speed = now > last.at ? (last.top - top) / (now - last.at) : 0;
        last = { at: now, top };
        if (Math.abs(speed) > 0.02) moved = now;
        // Too low on the screen: wait while the page still moves, but never leave a card empty.
        const early = top + height * 0.45 - speed * FLIGHT > window.innerHeight;
        if (early && now - moved < 200) since = now;

        const waited = now - since;
        if (waited > 40 + (place.current % 4) * 80) {
          const twin = onShelf();
          const state = twin ? steady(twin) : null;
          const ready =
            picture.complete &&
            (!state?.seen || state.still) &&
            Number(getComputedStyle(card).opacity) > 0.96;
          if (ready || waited > PATIENCE) {
            fall(state?.still ? twin : null);
            return;
          }
        }
        ticket = requestAnimationFrame(look);
      };
      ticket = requestAnimationFrame(look);
      called = true;
    };

    const box = slot.getBoundingClientRect();
    const inView = box.height > 0 && box.top < window.innerHeight && box.bottom > 0;
    if (!inView || scene.current.live) holdBack();

    const watcher = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === slot) {
          if (waiting && entry.isIntersecting) call();
          else if (called && !entry.isIntersecting) holdBack();
        } else if (!entry.isIntersecting && entry.boundingClientRect.top > 0) {
          // Scrolled back above the whole section: the shelf is ready to drop them again.
          holdBack();
        }
      }
    });
    watcher.observe(slot);
    watcher.observe(section);

    return () => {
      watcher.disconnect();
      clear();
      show(true);
    };
  }, [cardRef, product, scene]);
}

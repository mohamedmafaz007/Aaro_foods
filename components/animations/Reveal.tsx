"use client";

import { ReactNode } from "react";
import { motion, Variants } from "motion/react";

const EASE = [0.16, 1, 0.3, 1] as const;

const lineVariants: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.055 } },
};

const wordVariants: Variants = {
  hidden: { y: "118%", rotate: 5 },
  shown: { y: "0%", rotate: 0, transition: { duration: 0.95, ease: EASE } },
};

/** Splits plain text into words that rise out of a mask. Use inside RevealHeading. */
export function Words({ children }: { children: string }) {
  return children.split(" ").map((word, i, all) => (
    <span key={`${word}-${i}`}>
      <span className="-mx-[0.08em] -mt-[0.1em] -mb-[0.24em] inline-block overflow-hidden px-[0.08em] pt-[0.1em] pb-[0.24em] align-baseline">
        <motion.span variants={wordVariants} className="inline-block origin-bottom-left">
          {word}
        </motion.span>
      </span>
      {i < all.length - 1 ? " " : ""}
    </span>
  ));
}

export function RevealHeading({
  as = "h2",
  className,
  play,
  children,
}: {
  as?: "h1" | "h2";
  className?: string;
  /** Leave undefined to play on scroll into view; pass a boolean to control it. */
  play?: boolean;
  children: ReactNode;
}) {
  const Tag = as === "h1" ? motion.h1 : motion.h2;
  const trigger =
    play === undefined
      ? { whileInView: "shown", viewport: { once: true, amount: 0.35 } }
      : { animate: play ? "shown" : "hidden" };
  return (
    <Tag initial="hidden" variants={lineVariants} className={className} {...trigger}>
      {children}
    </Tag>
  );
}

export function Reveal({
  className,
  delay = 0,
  y = 28,
  play,
  children,
}: {
  className?: string;
  delay?: number;
  y?: number;
  play?: boolean;
  children: ReactNode;
}) {
  const shown = { opacity: 1, y: 0 };
  const hidden = { opacity: 0, y };
  const trigger =
    play === undefined
      ? { whileInView: shown, viewport: { once: true, amount: 0.2 } }
      : { animate: play ? shown : hidden };
  return (
    <motion.div
      initial={hidden}
      transition={{ duration: 0.85, ease: EASE, delay }}
      className={className}
      {...trigger}
    >
      {children}
    </motion.div>
  );
}

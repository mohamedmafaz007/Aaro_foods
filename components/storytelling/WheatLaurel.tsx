"use client";

import { Ref, useImperativeHandle, useRef } from "react";
import { KERNEL_PATH } from "@/components/ui/Kernel";
import { clamp01, smoothstep } from "@/lib/math";

export interface WheatLaurelHandle {
  grow: (progress: number) => void;
}

/* Right-hand stem as a cubic bezier; the left one is mirrored. */
const P = [
  [260, 506],
  [452, 500],
  [548, 306],
  [440, 62],
] as const;

const STEM = `M${P[0].join(" ")}C${P[1].join(" ")} ${P[2].join(" ")} ${P[3].join(" ")}`;

const pointAt = (t: number) => {
  const u = 1 - t;
  const axis = (i: 0 | 1) =>
    u ** 3 * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t ** 3 * P[3][i];
  const slope = (i: 0 | 1) =>
    3 * u * u * (P[1][i] - P[0][i]) +
    6 * u * t * (P[2][i] - P[1][i]) +
    3 * t * t * (P[3][i] - P[2][i]);
  const deg = (Math.atan2(slope(1), slope(0)) * 180) / Math.PI + 90;
  return { x: axis(0).toFixed(1), y: axis(1).toFixed(1), deg };
};

const KERNELS = [
  ...Array.from({ length: 13 }, (_, i) => {
    const t = 0.3 + i * 0.054;
    const { x, y, deg } = pointAt(t);
    return [-1, 1].map((side) => ({
      at: t,
      transform: `translate(${x} ${y}) rotate(${(deg + side * 34).toFixed(1)})`,
      fill: side > 0 ? "#D6A342" : "#C08A2C",
    }));
  }).flat(),
  (() => {
    const { x, y, deg } = pointAt(1);
    return { at: 0.97, transform: `translate(${x} ${y}) rotate(${deg.toFixed(1)})`, fill: "#D6A342" };
  })(),
];

/** Two wheat stalks that grow up around the pack as the story advances. */
export function WheatLaurel({ ref }: { ref: Ref<WheatLaurelHandle> }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const parts = useRef<{ stems: SVGPathElement[]; kernels: SVGPathElement[] } | null>(null);

  useImperativeHandle(ref, () => ({
    grow: (progress) => {
      const svg = svgRef.current;
      if (!svg) return;
      const p = clamp01(progress);
      parts.current ??= {
        stems: Array.from(svg.querySelectorAll<SVGPathElement>("[data-stem]")),
        kernels: Array.from(svg.querySelectorAll<SVGPathElement>("[data-at]")),
      };
      parts.current.stems.forEach((el) => {
        el.style.strokeDashoffset = String(1 - p);
      });
      // Only the few kernels at the growing tip change on any frame.
      parts.current.kernels.forEach((el) => {
        const s = smoothstep((p - Number(el.dataset.at)) / 0.09 + 0.4);
        const next = `scale(${s.toFixed(3)})`;
        if (el.getAttribute("transform") !== next) el.setAttribute("transform", next);
      });
    },
  }));

  const half = (
    <>
      <path
        data-stem
        d={STEM}
        pathLength={1}
        fill="none"
        stroke="#A97F2E"
        strokeWidth={3}
        strokeLinecap="round"
        style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
      />
      {KERNELS.map((k, i) => (
        <g key={i} transform={k.transform}>
          <path data-at={k.at} d={KERNEL_PATH} fill={k.fill} transform="scale(0)" />
        </g>
      ))}
    </>
  );

  return (
    <svg ref={svgRef} viewBox="0 0 520 520" aria-hidden="true" className="h-full w-full overflow-visible">
      <g>{half}</g>
      <g transform="translate(520 0) scale(-1 1)">{half}</g>
    </svg>
  );
}

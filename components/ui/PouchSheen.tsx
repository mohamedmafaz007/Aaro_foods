import { getImageProps } from "next/image";
import { PACK_QUALITY } from "@/lib/pictures";

/** Gloss sweep clipped to the pack's own silhouette. Plays on `.group` hover. */
export function PouchSheen({ src, size }: { src: string; size: number }) {
  const { props } = getImageProps({ src, alt: "", width: size, height: size, quality: PACK_QUALITY });
  const mask = `url("${props.src}") center / contain no-repeat`;
  return (
    <span
      aria-hidden="true"
      style={{ mask, WebkitMask: mask }}
      className="pouch-sheen pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <span className="absolute -inset-y-1/4 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/60 to-transparent" />
    </span>
  );
}

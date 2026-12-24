"use client";

import { ComponentProps, MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { pourToProduct } from "@/components/navigation/GrainPour";
import { Product, productHref } from "@/data/products";

type ProductLinkProps = Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & {
  product: Product;
};

/** The visitor asked for a new tab or a download: leave the click alone. */
export const isPlainClick = (e: MouseEvent) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** A real link to a product's page that opens behind a fall of that product's grain. */
export function ProductLink({ product, onClick, ...props }: ProductLinkProps) {
  const router = useRouter();
  const href = productHref(product);
  const prepare = () => router.prefetch(href);
  return (
    <Link
      {...props}
      href={href}
      // Fetched when a visitor reaches for the link, not for all 24 packs at once.
      prefetch={false}
      onPointerEnter={prepare}
      onFocus={prepare}
      onClick={(e) => {
        if (!isPlainClick(e)) return;
        onClick?.(e);
        if (e.defaultPrevented) return;
        if (pourToProduct(product, e.currentTarget)) e.preventDefault();
      }}
    />
  );
}

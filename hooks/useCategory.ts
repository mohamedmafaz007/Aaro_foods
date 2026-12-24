"use client";

import { useSyncExternalStore } from "react";
import { CategorySlug } from "@/data/products";

let current: CategorySlug = "all";
const listeners = new Set<() => void>();

/** The shelf filter. Kept outside the page so it is still set when the visitor comes back. */
export function setCategory(category: CategorySlug) {
  current = category;
  listeners.forEach((listener) => listener());
}

export function useCategory(): CategorySlug {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => "all"
  );
}

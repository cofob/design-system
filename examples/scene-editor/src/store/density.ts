import { useSyncExternalStore } from "react";
import { writeStorage } from "./store";

export const densities = ["comfortable", "compact", "dense"] as const;
export type DensityName = (typeof densities)[number];

const listeners = new Set<() => void>();

/** The attribute on <html> is the only state. A script in the page sets it before the first paint. */
export const getDensity = () => document.documentElement.dataset.density as DensityName;

export function setDensity(density: DensityName): void {
  document.documentElement.dataset.density = density;
  writeStorage("scene-editor-density", density);
  for (const listener of listeners) listener();
}

export function useDensity(): DensityName {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getDensity);
}

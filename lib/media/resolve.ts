import type { DesignId } from "./types";

/** Returns a function mapping a default asset file name to its (possibly replaced) URL. */
export function makeMedia(design: DesignId, base: string, overrides: Record<string, string> = {}) {
  return (file: string) => overrides[`${design}/${file}`] ?? `${base}/${file}`;
}

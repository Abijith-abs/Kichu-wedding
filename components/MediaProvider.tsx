"use client";

import { createContext, useContext, useMemo } from "react";
import { makeMedia } from "@/lib/media/resolve";
import type { DesignId, GalleryPhoto } from "@/lib/media/types";

type Ctx = { m: (file: string) => string; bg: (file: string) => React.CSSProperties; photos: GalleryPhoto[] };

const MediaCtx = createContext<Ctx>({ m: (f) => f, bg: () => ({}), photos: [] });

export function MediaProvider({
  design,
  base,
  overrides,
  photos,
  children,
}: {
  design: DesignId;
  base: string;
  overrides: Record<string, string>;
  photos: GalleryPhoto[];
  children: React.ReactNode;
}) {
  const value = useMemo<Ctx>(() => {
    const m = makeMedia(design, base, overrides);
    return { m, bg: (f) => ({ backgroundImage: `url(${m(f)})` }), photos };
  }, [design, base, overrides, photos]);
  return <MediaCtx.Provider value={value}>{children}</MediaCtx.Provider>;
}

export const useMedia = () => useContext(MediaCtx);

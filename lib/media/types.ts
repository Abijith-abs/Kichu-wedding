export type DesignId = "d1" | "d2" | "d3";

export type GalleryPhoto = { id: string; url: string; caption?: string };

export type MediaConfig = {
  /** slot id ("d1/hero4-top-v2.webp") -> replacement image URL */
  overrides: Record<string, string>;
  /** per-design ordered photo galleries */
  galleries: Partial<Record<DesignId, GalleryPhoto[]>>;
};

export const EMPTY_CONFIG: MediaConfig = { overrides: {}, galleries: {} };

export const DESIGN_IDS: DesignId[] = ["d1", "d2", "d3"];

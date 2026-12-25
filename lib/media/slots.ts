import type { DesignId } from "./types";

export type Slot = { id: string; file: string; label: string; note?: string };

// `id` and `base` are storage keys, not URLs: uploaded images are saved under them.
// The page for d3 lives at /2 and the page for d2 at /3, so keep the ids as they are.
export const DESIGNS: { id: DesignId; route: string; name: string; base: string; slots: Slot[] }[] = [
  {
    id: "d1",
    route: "/1",
    name: "Design 1 · Doorway",
    base: "/designs/1",
    slots: [
      { file: "opening-v6-poster.webp", label: "Opening poster", note: "Shown before the door video plays" },
      { file: "desk-bg-doorway-v1.webp", label: "Desktop backdrop (doorway)", note: "Wide screens only" },
      { file: "bride.webp", label: "Bride portrait" },
      { file: "groom.webp", label: "Groom portrait" },
      { file: "couple.webp", label: "Couple photo", note: "The built-in photo has a 3D effect; a replacement is shown flat" },
      { file: "hero4-top-v2.webp", label: "Hero · top ornament" },
      { file: "hero4-bottom-v2.webp", label: "Hero · bottom ornament" },
      { file: "hero5-wide-v2.webp", label: "Hero · wide scene", note: "Wide screens only" },
      { file: "bless-top-v2.webp", label: "Blessings · top", note: "Shown only on devices without 3D" },
      { file: "bless-icon-v2.webp", label: "Blessings · Ganesha icon", note: "Used as a mask, keep it a single-colour shape" },
      { file: "bless-bottom-v2.webp", label: "Blessings · bottom", note: "Shown only on devices without 3D" },
      { file: "os3-top-v1.webp", label: "Story · top" },
      { file: "os3-bottom-v1.webp", label: "Story · bottom" },
      { file: "wh-top-phone-v1.webp", label: "Wishes · top" },
      { file: "wh-topknot-phone-v1.webp", label: "Wishes · top knot" },
      { file: "wh-bottom-phone-v1.webp", label: "Wishes · bottom" },
      { file: "ft-top-v1.webp", label: "Thank-you · top" },
      { file: "ft-bottom-v1.webp", label: "Thank-you · bottom" },
    ].map((s) => ({ ...s, id: `d1/${s.file}` })),
  },
  {
    id: "d3",
    route: "/2",
    name: "Design 2 · Mangalyam",
    base: "/designs/3",
    slots: [
      { file: "mangalyam-opening-poster.webp", label: "Opening poster" },
      { file: "bride.webp", label: "Bride portrait" },
      { file: "groom.webp", label: "Groom portrait" },
      { file: "couple.webp", label: "Couple photo", note: "The built-in photo has a 3D effect; a replacement is shown flat" },
      { file: "mangalyam-mandapam-bg.webp", label: "Invitation card background" },
      { file: "mangalyam-couple-bg.webp", label: "Couple card background" },
      { file: "mangalyam-marigold-baskets.webp", label: "Muhurtham ornament" },
      { file: "mangalyam-rituals-timeline.webp", label: "Rituals card background" },
      { file: "mangalyam-venue-mandapam.webp", label: "Venue card background" },
      { file: "mangalyam-family-blessing.webp", label: "Blessings card background" },
      { file: "mangalyam-joint-family.webp", label: "Sacred Union card background" },
    ].map((s) => ({ ...s, id: `d3/${s.file}` })),
  },
  {
    id: "d2",
    route: "/3",
    name: "Design 3 · Maroon & gold",
    base: "/designs/2",
    slots: [],
  },
];

export const isKnownSlot = (id: string) => DESIGNS.some((d) => d.slots.some((s) => s.id === id));

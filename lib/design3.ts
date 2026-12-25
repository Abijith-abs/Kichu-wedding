// ============================================================
//  lib/design3.ts  —  CONTENT FOR DESIGN /2  ("Mangalyam" cards)
//  Names, date, venue and ceremonies come from lib/constants.ts so
//  every design stays in sync. Design-specific bits live here.
// ============================================================

import { WEDDING } from "@/lib/constants";

export const DESIGN3 = {
  /** Where this design's images/video/music live (under /public). */
  assets: "/designs/3",

  bride: {
    name: WEDDING.bride.name,
    nickname: WEDDING.bride.nickname,
    parents: `D/o ${WEDDING.bride.father} & ${WEDDING.bride.mother}`,
  },
  groom: {
    name: WEDDING.groom.name,
    nickname: WEDDING.groom.nickname,
    parents: `S/o ${WEDDING.groom.father} & ${WEDDING.groom.mother}`,
  },

  date: {
    iso: WEDDING.weddingDate.iso,
    display: WEDDING.weddingDate.display,
    day: WEDDING.weddingDate.day,
    time: WEDDING.weddingDate.time,
  },
  venue: {
    name: WEDDING.venue.name,
    address: WEDDING.venue.address,
    directionsUrl: WEDDING.venue.directionsUrl,
  },

  /** Wedding-day ceremonies shown in the "Wedding Rituals" card. */
  ceremonies: WEDDING.ceremonies.map((c) => ({
    id: c.id,
    title: c.title,
    date: c.date, // e.g. "Feb 12, 2027"
    time: c.time, // e.g. "11:00 AM – 1:00 PM"
  })),

  /** Background music. Empty string = no sound button. */
  musicUrl: "/designs/3/a-thousand-years-piano.mp3",

  /**
   * Optional endpoint that receives guest blessings as JSON
   * { clientId, name, message }. Empty = kept on the visitor's device only.
   */
  wishesEndpointUrl: "",
  clientId: WEDDING.rsvp.clientId,

  hashtag: WEDDING.hashtag,

  quote:
    "With hearts filled with gratitude and love, we invite you to share in our joy as we begin our lifelong journey together.",

  mantra: {
    malayalam: ["മാംഗല്യം തന്തുനാനേന മമ ജീവനഹേതുനാ ।", "കണ്ഠേ ബധ്നാമി സുഭഗേ ത്വം ജീവ ശരദാം ശതം ॥"],
    transliteration: [
      "Māṅgalyaṃ tantunānena mama jīvanahetunā |",
      "Kaṇṭhe badhnāmi subhage tvaṃ jīva śarada śatam ||",
    ],
    translation:
      "This sacred thread is the auspicious anchor of our shared life; with grace and devotion, may we walk blessed for a hundred springs.",
    source: "Vedic Vivāha Mantra",
  },
};

// ============================================================
//  lib/design1.ts  —  CONTENT FOR DESIGN /1  (Thiruvathira-style)
//  Names, date and venue are pulled from lib/constants.ts so every
//  design stays in sync. Anything design-specific lives here.
// ============================================================

import { WEDDING } from "@/lib/constants";

export const DESIGN1 = {
  /** Where this design's images/video live (under /public). */
  assets: "/designs/1",

  bride: {
    name: WEDDING.bride.name,
    nickname: WEDDING.bride.nickname,
    parents: `D/o ${WEDDING.bride.father} & ${WEDDING.bride.mother}`,
    /** Drop a photo in /public/designs/1 and set e.g. "/designs/1/bride.webp". Empty = monogram. */
    photo: "",
  },
  groom: {
    name: WEDDING.groom.name,
    nickname: WEDDING.groom.nickname,
    parents: `S/o ${WEDDING.groom.father} & ${WEDDING.groom.mother}`,
    photo: "",
  },

  date: {
    day: WEDDING.weddingDate.day,
    display: WEDDING.weddingDate.display,
    time: WEDDING.weddingDate.time,
    muhurtham: WEDDING.weddingDate.muhurthamDisplay,
  },
  venue: {
    name: WEDDING.venue.name,
    address: WEDDING.venue.address,
    directionsUrl: WEDDING.venue.directionsUrl,
  },

  /** Background music. Empty = no music button is shown. */
  musicUrl: "/designs/1/a-thousand-years-piano.mp3",

  /**
   * Optional endpoint that receives guest wishes as JSON
   * { clientId, name, message }. Leave empty to keep wishes on the
   * visitor's own device only (localStorage).
   */
  wishesEndpointUrl: "",
  clientId: WEDDING.rsvp.clientId,

  hashtag: WEDDING.hashtag,

  blessing: {
    sanskrit: ["സമഞ്ജന്തു വിശ്വേ ദേവാഃ സമാപോ ഹൃദയാനി നൗ ।", "സം മാതരിശ്വാ സം ധാതാ സമു ദേഷ്ട്രീ ദധാതു നൗ ॥"],
    transliteration: [
      "sam añjantu viśve devāḥ sam āpo hṛdayāni nau |",
      "sam mātariśvā sam dhātā sam u deṣṭrī dadhātu nau ||",
    ],
    translation:
      "May the divine powers unite our hearts; may the waters unite them. May the forces of life bring our hearts together.",
    source: "Rigveda 10.85.47",
  },

  storyText:
    "With hearts filled with gratitude and love, we invite you to share in our joy as we begin our lifelong journey together.",
};

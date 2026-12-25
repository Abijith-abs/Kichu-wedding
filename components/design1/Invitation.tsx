"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DESIGN1 as D } from "@/lib/design1";
import { useMedia } from "@/components/MediaProvider";
import PhotoShowcase from "@/components/motion/PhotoShowcase";
import { use3D } from "@/components/motion/use3D";
import type { LampState } from "@/components/three/LampScene";
import { useSmoothScroll } from "@/components/motion/useSmoothScroll";
import s from "./design1.module.css";

const PetalFall = dynamic(() => import("@/components/three/PetalFall"), { ssr: false });
const LampScene = dynamic(() => import("@/components/three/LampScene"), { ssr: false });
const DepthPhoto = dynamic(() => import("@/components/three/DepthPhoto"), { ssr: false });

const MENU = [
  { href: "#invitation", label: "Invitation" },
  { href: "#blessings", label: "Blessings" },
  { href: "#story", label: "Our Story" },
  { href: "#wishes", label: "Send Wishes" },
  { href: "#thanks", label: "Thank You" },
];

/* ───────────────────────── small icons ───────────────────────── */
const Svg = ({ children, size = 18 }: { children: React.ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const IconSound = ({ on }: { on: boolean }) => (
  <Svg>
    <path d="M11 5 6 9H3v6h3l5 4V5Z" />
    {on ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="m16 9 5 6m0-6-5 6" />}
  </Svg>
);
const IconMenu = () => (
  <Svg>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Svg>
);
const IconHand = () => (
  <Svg>
    <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.6-2.2L4 15.5a1.6 1.6 0 0 1 2.4-2L9 16" />
  </Svg>
);
const IconUser = () => (
  <Svg>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4" />
  </Svg>
);
const IconPen = () => (
  <Svg>
    <path d="m4 20 1-4L16.5 4.5a2 2 0 0 1 3 3L8 19l-4 1Z" />
  </Svg>
);
const IconSend = () => (
  <Svg>
    <path d="m21 3-9.5 18-2.3-7.7L1.5 11 21 3Z" />
    <path d="M9.2 13.3 21 3" />
  </Svg>
);
const IconReplay = () => (
  <Svg size={16}>
    <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
  </Svg>
);
const IconPin = () => (
  <Svg size={16}>
    <path d="M12 21s7-5.6 7-11a7 7 0 0 0-14 0c0 5.4 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </Svg>
);
const Heart = ({ size = 26 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M12 20.5S3.5 15 3.5 9.3A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.3C20.5 15 12 20.5 12 20.5Z" />
  </svg>
);

/** Gold rule with a small flower in the middle (matches the reference ornaments). */
const Divider = ({ className = "" }: { className?: string }) => (
  <div className={`${s.divider} ${className}`} aria-hidden="true">
    <span />
    <i>❁</i>
    <span />
  </div>
);

/* ───────────────────────── opening ───────────────────────── */
function Opening({ onOpen, closing }: { onOpen: () => void; closing: boolean }) {
  const { m } = useMedia();
  const [textIn, setTextIn] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Show the invitation text once the doors have opened (video ends),
  // with a timer fallback in case autoplay is blocked.
  useEffect(() => {
    const t = window.setTimeout(() => setTextIn(true), 5200);
    return () => window.clearTimeout(t);
  }, []);

  return (
    // Once the names are showing, a tap anywhere opens the invitation (the button's click bubbles up to here).
    <div
      className={`${s.opening} ${textIn ? s.openingReady : ""} ${closing ? s.openingClosing : ""}`}
      role="dialog"
      aria-label="Wedding invitation"
      onClick={textIn ? onOpen : undefined}
    >
      <div className={s.openStage}>
        <Image
          src={m("desk-bg-doorway-v1.webp")}
          alt=""
          fill
          priority
          sizes="100vw"
          className={s.deskBg}
        />
        <div className={s.videoCol}>
          <video
            ref={videoRef}
            className={s.openVideo}
            poster={m("opening-v6-poster.webp")}
            autoPlay
            muted
            playsInline
            preload="auto"
            onEnded={() => setTextIn(true)}
          >
            <source src={m("opening-v6.mp4")} type="video/mp4" />
            <source src={m("opening-v6.webm")} type="video/webm" />
          </video>

          <div className={`${s.openText} ${textIn ? s.openTextIn : ""}`}>
            <p className={s.openSmall}>You are cordially invited to the</p>
            <p className={s.openScript}>Wedding Celebration</p>
            <p className={s.openSmall}>of</p>
            <p className={s.openName}>{D.bride.name}</p>
            <p className={s.openAmp}>&amp;</p>
            <p className={s.openName}>{D.groom.name}</p>
            <Divider className={s.openDivider} />
          </div>

          <button type="button" className={`${s.tapBtn} ${textIn ? s.tapBtnIn : ""}`}>
            <IconHand />
            <span>Tap Anywhere to Open</span>
          </button>
        </div>
      </div>

      <button
        type="button"
        className={s.skip}
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
      >
        Skip
      </button>
    </div>
  );
}

/* ───────────────────────── controls (music + menu) ───────────────────────── */
function Controls({ visible, playing, onToggleMusic }: { visible: boolean; playing: boolean; onToggleMusic: () => void }) {
  const [menu, setMenu] = useState(false);
  return (
    <div className={`${s.controls} ${visible ? s.controlsIn : ""}`}>
      {D.musicUrl && (
        <button type="button" className={`${s.ctrlBtn} ${s.ctrlMaroon}`} onClick={onToggleMusic} aria-label={playing ? "Mute music" : "Play music"}>
          <IconSound on={playing} />
        </button>
      )}
      <button type="button" className={`${s.ctrlBtn} ${s.ctrlCream}`} onClick={() => setMenu((m) => !m)} aria-label="Menu" aria-expanded={menu}>
        <IconMenu />
      </button>
      {menu && (
        <nav className={s.menu} onClick={() => setMenu(false)}>
          {MENU.map((m) => (
            <a key={m.href} href={m.href}>
              {m.label}
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}

/* ───────────────────────── sections ───────────────────────── */
function Hero({ active }: { active: boolean }) {
  const { m } = useMedia();
  const can3D = use3D();
  const ref = useRef<HTMLElement>(null);

  // Entrance: names rise letter by letter once the visitor walks through the door.
  useEffect(() => {
    const el = ref.current;
    if (!el || !active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(SplitText);
    const ctx = gsap.context(() => {
      const names = SplitText.create("[data-name]", { type: "chars" });
      gsap
        .timeline({ delay: 0.55 })
        .from("[data-art]", { scale: 1.16, duration: 2.4, ease: "power3.out" }, 0)
        .from("[data-line]", { opacity: 0, y: 22, duration: 0.9, stagger: 0.14, ease: "power2.out" }, 0.3)
        .from("[data-script]", { clipPath: "inset(-30% 100% -30% -10%)", duration: 1.5, ease: "power2.inOut" }, 0.6)
        .from(
          names.chars,
          { opacity: 0, yPercent: 70, rotateX: -95, transformPerspective: 500, transformOrigin: "50% 100%", duration: 0.9, stagger: 0.055, ease: "back.out(1.6)" },
          1
        );
    }, el);
    return () => ctx.revert();
  }, [active]);

  // Pointer parallax between the text and the artwork.
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--px", `${(e.clientX - b.left) / b.width - 0.5}`);
    e.currentTarget.style.setProperty("--py", `${(e.clientY - b.top) / b.height - 0.5}`);
  };

  return (
    <section id="invitation" ref={ref} className={s.hero} onPointerMove={onMove}>
      {/* phone artwork */}
      <Image src={m("hero4-top-v2.webp")} alt="" width={941} height={565} priority sizes="100vw" className={s.heroTop} data-art />
      <Image src={m("hero4-bottom-v2.webp")} alt="" width={941} height={515} sizes="100vw" className={s.heroBottom} data-art />
      {/* desktop artwork */}
      <Image src={m("hero5-wide-v2.webp")} alt="" width={1671} height={941} priority sizes="100vw" className={s.heroWide} data-art />
      {/* starts behind the closed door so nothing stalls when it opens */}
      {can3D && <PetalFall className={s.heroPetals} />}

      <div className={s.heroText}>
        <p className={s.eyebrow} data-line>
          You are
          <br />
          cordially invited
          <br />
          to the
        </p>
        <Divider />
        <h1 className={s.heroScript} data-script>Wedding</h1>
        <p className={s.eyebrow} data-line>Celebration of</p>
        <h2 className={s.heroName} data-name>{D.bride.name}</h2>
        <p className={s.heroAmp}>&amp;</p>
        <h2 className={s.heroName} data-name>{D.groom.name}</h2>
        <Divider />
        <p className={s.heroDate} data-line>
          {D.date.day} · {D.date.display}
        </p>
      </div>

      <a href="#blessings" className={s.chev} aria-label="Scroll down" />
    </section>
  );
}

function Blessings() {
  const { m } = useMedia();
  const b = D.blessing;
  return (
    <section id="blessings" className={`${s.sec} ${s.secBless}`}>
      <div className={s.col}>
        <Image src={m("bless-top-v2.webp")} alt="" width={941} height={322} sizes="(min-width:768px) 560px, 100vw" className={`${s.img} ${s.fadeTop}`} />
        <div className={`${s.blessBody} ${s.reveal}`}>
          <span className={s.ganesha} style={{ ["--icon" as string]: `url(${m("bless-icon-v2.webp")})` }} role="img" aria-label="Ganesha" />
          <p className={s.ganeshaText}>॥ ശ്രീ ഗണേശായ നമഃ ॥</p>
          <i className={s.tinyDivider} aria-hidden="true" />
          <p className={s.sanskrit}>
            {b.sanskrit[0]}
            <br />
            {b.sanskrit[1]}
          </p>
          <p className={s.translit}>
            {b.transliteration[0]}
            <br />
            {b.transliteration[1]}
          </p>
          <i className={s.tinyDivider} aria-hidden="true" />
          <p className={s.translation}>“{b.translation}”</p>
          <p className={s.source}>{b.source}</p>
        </div>
        <Image src={m("bless-bottom-v2.webp")} alt="" width={941} height={436} sizes="(min-width:768px) 560px, 100vw" className={s.img} />
      </div>
    </section>
  );
}

/**
 * Scroll-driven: the camera travels round the lamp while its wicks light and the pookalam opens.
 * One timeline moves the values of one 3D scene, so scrolling back plays it in reverse.
 */
function LampBlessings() {
  const { m } = useMedia();
  const b = D.blessing;
  const ref = useRef<HTMLElement>(null);
  const lamp = useRef<LampState>({ orbit: -34, rise: 5, dist: 6.2, look: 2.5, fov: 34, fire: [0, 0, 0, 0, 0], bloom: 0 });
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const v = lamp.current;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: ref.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.7,
          onUpdate: ({ progress: p }) => setPhase(p < 0.34 ? 0 : p < 0.68 ? 1 : 2),
        },
      });
      tl.to(v, { orbit: 26, duration: 1, ease: "sine.inOut" }, 0)
        .to(v, { dist: 13.6, look: 0.95, duration: 0.92, ease: "power2.inOut" }, 0.08)
        .to(v, { rise: 35, duration: 0.86, ease: "sine.inOut" }, 0.14)
        .to(v, { fov: 37, duration: 1, ease: "none" }, 0)
        .to(v, { bloom: 1, duration: 0.8, ease: "none" }, 0.12);
      v.fire.forEach((_, i) => tl.to(v.fire, { [i]: 1, duration: 0.09, ease: "power2.out" }, 0.04 + i * 0.055));
    });
    return () => ctx.revert();
  }, []);

  const cls = (i: number) => `${s.verse} ${phase === i ? s.verseIn : ""} ${phase > i ? s.verseOut : ""}`;
  return (
    <>
      <div className={s.dusk} aria-hidden="true" />
      <section id="blessings" ref={ref} className={s.lampSec}>
        <div className={s.lampPin}>
          <LampScene state={lamp} className={s.lampCanvas} />
          <div className={s.verses}>
            <div className={cls(0)}>
              <span className={s.ganesha} style={{ ["--icon" as string]: `url(${m("bless-icon-v2.webp")})` }} role="img" aria-label="Ganesha" />
              <p className={s.verseTitle}>॥ ശ്രീ ഗണേശായ നമഃ ॥</p>
            </div>
            <div className={cls(1)}>
              <p className={s.verseMal}>
                {b.sanskrit[0]}
                <br />
                {b.sanskrit[1]}
              </p>
              <p className={s.verseLatin}>
                {b.transliteration[0]}
                <br />
                {b.transliteration[1]}
              </p>
            </div>
            <div className={cls(2)}>
              <p className={s.verseText}>“{b.translation}”</p>
              <p className={s.verseSource}>{b.source}</p>
            </div>
          </div>
        </div>
      </section>
      <div className={s.dawn} aria-hidden="true" />
    </>
  );
}

const differs = (a: string, b: string) => a !== b;

function Frame({ photo, initial, label }: { photo: string; initial: string; label: string }) {
  return (
    <div className={s.frame} onPointerMove={tilt} onPointerLeave={untilt}>
      <div className={s.frameInner}>
        {photo ? (
          <Image src={photo} alt={label} fill sizes="200px" style={{ objectFit: "cover" }} />
        ) : (
          <span className={s.monogram} aria-label={label}>
            {initial}
          </span>
        )}
      </div>
    </div>
  );
}

/** Leans a card towards the pointer. */
const tilt = (e: React.PointerEvent<HTMLElement>) => {
  if (e.pointerType !== "mouse") return;
  const b = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--ry", `${((e.clientX - b.left) / b.width - 0.5) * 26}deg`);
  e.currentTarget.style.setProperty("--rx", `${(0.5 - (e.clientY - b.top) / b.height) * 22}deg`);
};
const untilt = (e: React.PointerEvent<HTMLElement>) => {
  e.currentTarget.style.setProperty("--rx", "0deg");
  e.currentTarget.style.setProperty("--ry", "0deg");
};

function Story() {
  const { m } = useMedia();
  const can3D = use3D();
  const couple = m("couple.webp");
  return (
    <section id="story" className={`${s.sec} ${s.secStory}`}>
      <div className={`${s.col} ${s.colStory}`}>
        <div className={s.orn}>
          <Image src={m("os3-top-v1.webp")} alt="" width={1024} height={332} sizes="(min-width:768px) 560px, 100vw" className={`${s.img} ${s.fadeTop}`} />
          <h2 className={s.ornTitle}>Our Story</h2>
        </div>

        <div className={`${s.storyBody} ${s.reveal}`}>
          <Divider className={s.storyDivider} />
          <div className={`${s.person} ${s.personA}`}>
            <Frame photo={D.bride.photo || m("bride.webp")} initial={D.bride.name[0]} label={D.bride.name} />
            <div className={s.personText}>
              <h3>{D.bride.name}</h3>
              <i className={s.tinyDivider} aria-hidden="true" />
              {differs(D.bride.nickname, D.bride.name) && <p className={s.nick}>“{D.bride.nickname}”</p>}
              <p className={s.parents}>{D.bride.parents}</p>
            </div>
          </div>
          <div className={`${s.person} ${s.personB}`}>
            <div className={s.personText}>
              <h3>{D.groom.name}</h3>
              <i className={s.tinyDivider} aria-hidden="true" />
              <p className={s.parents}>{D.groom.parents}</p>
            </div>
            <Frame photo={D.groom.photo || m("groom.webp")} initial={D.groom.name[0]} label={D.groom.name} />
          </div>

          <div className={s.heartRule} aria-hidden="true">
            <span />
            <Heart size={18} />
            <span />
          </div>
          <div className={s.portrait} onPointerMove={tilt} onPointerLeave={untilt}>
            <div className={s.portraitInner}>
              <Image src={couple} alt={`${D.bride.name} and ${D.groom.name}`} fill sizes="(min-width:768px) 460px, 84vw" style={{ objectFit: "cover" }} />
              {/* the depth map belongs to the built-in photo, so a replaced photo stays flat */}
              {can3D && couple.startsWith("/designs/") && <DepthPhoto src={couple} depth={m("couple-depth.webp")} className={s.portraitDepth} />}
            </div>
          </div>
          <p className={s.storyText}>{D.storyText}</p>

          <div className={s.when}>
            <p className={s.whenLabel}>Muhurtham</p>
            <p className={s.whenDate}>{D.date.display}</p>
            <p className={s.whenTime}>
              {D.date.day} · {D.date.time}
            </p>
            <p className={s.whenVenue}>{D.venue.name}</p>
            <p className={s.whenAddr}>{D.venue.address}</p>
            <a className={s.pill} href={D.venue.directionsUrl} target="_blank" rel="noopener noreferrer">
              <IconPin /> View Location
            </a>
          </div>
        </div>

        <Image src={m("os3-bottom-v1.webp")} alt="" width={1024} height={380} sizes="(min-width:768px) 560px, 100vw" className={s.img} />
      </div>
    </section>
  );
}

type Wish = { id: string; name: string; message: string; ts: number };
const WISH_KEY = "design1-wishes";

// Wishes live in localStorage, exposed to React as an external store.
let memoryWishes = "[]"; // fallback when storage is blocked
const wishListeners = new Set<() => void>();
const subscribeWishes = (cb: () => void) => {
  wishListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    wishListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const readWishes = () => {
  try {
    return localStorage.getItem(WISH_KEY) ?? memoryWishes;
  } catch {
    return memoryWishes;
  }
};
const readWishesServer = () => "[]";
const saveWishes = (list: Wish[]) => {
  memoryWishes = JSON.stringify(list);
  try {
    localStorage.setItem(WISH_KEY, memoryWishes);
  } catch {
    /* storage full / blocked — kept in memory for this visit */
  }
  wishListeners.forEach((cb) => cb());
};

function timeAgo(ts: number) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

function Wishes() {
  const { m } = useMedia();
  const rawWishes = useSyncExternalStore(subscribeWishes, readWishes, readWishesServer);
  const wishes = useMemo<Wish[]>(() => {
    try {
      return JSON.parse(rawWishes);
    } catch {
      return [];
    }
  }, [rawWishes]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    const m = message.trim();
    if (!n || !m) return;
    const wish: Wish = { id: `${Date.now()}`, name: n, message: m, ts: Date.now() };
    const next = [wish, ...wishes].slice(0, 50);
    saveWishes(next);
    setName("");
    setMessage("");
    setSent(true);
    window.setTimeout(() => setSent(false), 3500);
    if (D.wishesEndpointUrl) {
      try {
        await fetch(D.wishesEndpointUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientId: D.clientId, name: n, message: m }),
        });
      } catch {
        /* the wish is still saved locally */
      }
    }
  };

  return (
    <section id="wishes" className={`${s.sec} ${s.secWishes}`}>
      <div className={`${s.col} ${s.colWishes}`}>
        <Image src={m("wh-topknot-phone-v1.webp")} alt="" width={1024} height={106} sizes="(min-width:768px) 560px, 100vw" className={`${s.img} ${s.fadeTop}`} />
        <div className={`${s.wishHead} ${s.reveal}`}>
          <span className={s.lotus} aria-hidden="true">
            ✿
          </span>
          <h2 className={s.script}>Send Your Wishes</h2>
          <Divider />
          <p className={s.wishIntro}>
            Shower your blessings and warm wishes
            <br />
            as we begin this new chapter together.
          </p>

          <form className={s.form} onSubmit={submit}>
            <label className={s.field}>
              <IconUser />
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name *" required maxLength={60} autoComplete="name" />
            </label>
            <label className={`${s.field} ${s.fieldArea}`}>
              <IconPen />
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your wishes here... *" required maxLength={400} rows={3} />
            </label>
            <button type="submit" className={s.sendBtn}>
              <IconSend /> Send Wishes
            </button>
            <p className={`${s.sentNote} ${sent ? s.sentNoteIn : ""}`} role="status">
              Thank you — your blessing means the world to us. 🪔
            </p>
          </form>
        </div>

        <Image src={m("wh-bottom-phone-v1.webp")} alt="" width={1024} height={164} sizes="(min-width:768px) 560px, 100vw" className={s.img} />
        <Image src={m("wh-top-phone-v1.webp")} alt="" width={1024} height={106} sizes="(min-width:768px) 560px, 100vw" className={`${s.img} ${s.imgTuck} ${s.fadeTop}`} />

        <div className={`${s.wishList} ${s.reveal}`}>
          <span className={s.heartIcon}>
            <Heart />
          </span>
          <h2 className={s.script}>Blessings &amp; Wishes</h2>
          <Divider />
          {wishes.length === 0 ? (
            <p className={s.emptyWishes}>Be the first to send a blessing to {D.bride.name} &amp; {D.groom.name}.</p>
          ) : (
            <ul className={s.cards}>
              {wishes.map((w) => (
                <li key={w.id} className={s.card}>
                  <span className={s.avatar}>
                    <IconUser />
                  </span>
                  <div>
                    <div className={s.cardTop}>
                      <strong>{w.name}</strong>
                      <time>{timeAgo(w.ts)}</time>
                    </div>
                    <p>{w.message}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function Thanks({ onReplay }: { onReplay: () => void }) {
  const { m } = useMedia();
  return (
    <section id="thanks" className={`${s.sec} ${s.secThanks}`}>
      <div className={s.col}>
        <div className={s.orn}>
          <Image src={m("ft-top-v1.webp")} alt="" width={1024} height={332} sizes="(min-width:768px) 560px, 100vw" className={`${s.img} ${s.fadeTop}`} />
          <h2 className={`${s.ornTitle} ${s.thanksTitle}`}>Thank You</h2>
        </div>
        <div className={`${s.thanksBody} ${s.reveal}`}>
          <Divider />
          <p className={s.thanksText}>
            Your presence and blessings will make our day complete. Thank you for being part of our story.
          </p>
          <div className={s.heartRule} aria-hidden="true">
            <span />
            <Heart size={16} />
            <span />
          </div>
          <p className={s.withLove}>With Love,</p>
          <p className={s.signature}>
            {D.bride.name} &amp; {D.groom.name}
          </p>
          <Divider />
        </div>
        <Image src={m("ft-bottom-v1.webp")} alt="" width={1024} height={500} sizes="(min-width:768px) 560px, 100vw" className={s.img} />
        <div className={s.footer}>
          <button type="button" className={s.replay} onClick={onReplay}>
            <IconReplay /> Replay invitation
          </button>
          <p className={s.hashtag}>{D.hashtag}</p>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── page ───────────────────────── */
export default function Invitation() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [openingKey, setOpeningKey] = useState(0);
  const [playing, setPlaying] = useState(false);
  const can3D = use3D();
  const audioRef = useRef<HTMLAudioElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useSmoothScroll(open);

  // Lock page scroll while the opening screen is showing.
  useEffect(() => {
    const el = document.documentElement;
    const prev = el.style.overflow;
    if (!open) el.style.overflow = "hidden";
    return () => {
      el.style.overflow = prev;
    };
  }, [open]);

  // Scroll-reveal for blocks inside the invitation.
  useEffect(() => {
    if (!open || !rootRef.current) return;
    const nodes = rootRef.current.querySelectorAll<HTMLElement>(`.${s.reveal}`);
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add(s.revealed);
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [open, can3D]);

  const handleOpen = useCallback(() => {
    if (closing || open) return;
    setClosing(true);
    const a = audioRef.current;
    if (a && D.musicUrl) {
      a.volume = 0.6;
      a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
    window.scrollTo({ top: 0 });
    window.setTimeout(() => setOpen(true), 900);
  }, [closing, open]);

  const toggleMusic = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().then(() => setPlaying(true)).catch(() => {});
    else {
      a.pause();
      setPlaying(false);
    }
  };

  const replay = () => {
    window.scrollTo({ top: 0 });
    audioRef.current?.pause();
    setPlaying(false);
    setClosing(false);
    setOpen(false);
    setOpeningKey((k) => k + 1);
  };

  return (
    <div ref={rootRef} className={s.root}>
      {D.musicUrl && <audio ref={audioRef} src={D.musicUrl} loop preload="none" />}

      {!open && <Opening key={openingKey} onOpen={handleOpen} closing={closing} />}
      <Controls visible={open || closing} playing={playing} onToggleMusic={toggleMusic} />

      <main className={`${s.main} ${open || closing ? s.mainIn : ""}`}>
        <Hero active={open || closing} />
        {can3D ? <LampBlessings /> : <Blessings />}
        <Story />
        <PhotoShowcase variant="ring" />
        <Wishes />
        <Thanks onReplay={replay} />
      </main>
    </div>
  );
}

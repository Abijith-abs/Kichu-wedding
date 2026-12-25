"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DESIGN3 as D } from "@/lib/design3";
import { useMedia } from "@/components/MediaProvider";
import PhotoShowcase from "@/components/motion/PhotoShowcase";
import { use3D } from "@/components/motion/use3D";
import { useSmoothScroll } from "@/components/motion/useSmoothScroll";
import type { GarlandMode } from "@/components/three/GarlandCurtain";
import s from "./design3.module.css";

const GarlandCurtain = dynamic(() => import("@/components/three/GarlandCurtain"), { ssr: false });
const Rings = dynamic(() => import("@/components/three/Rings"), { ssr: false });
const DepthPhoto = dynamic(() => import("@/components/three/DepthPhoto"), { ssr: false });


/* ───────────────────────── icons ───────────────────────── */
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
const IconReplay = () => (
  <Svg>
    <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
  </Svg>
);
const IconShare = () => (
  <Svg>
    <circle cx="18" cy="5" r="2.6" />
    <circle cx="6" cy="12" r="2.6" />
    <circle cx="18" cy="19" r="2.6" />
    <path d="m8.3 10.7 7.4-4.3M8.3 13.3l7.4 4.3" />
  </Svg>
);
const IconCal = () => (
  <Svg size={15}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Svg>
);
const IconPin = () => (
  <Svg size={14}>
    <path d="M12 21s7-5.6 7-11a7 7 0 0 0-14 0c0 5.4 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.5" />
  </Svg>
);
const IconClock = () => (
  <Svg size={13}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Svg>
);
const IconExt = () => (
  <Svg size={13}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </Svg>
);
const IconSpark = () => (
  <Svg size={15}>
    <path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3" />
  </Svg>
);
const IconUser = () => (
  <Svg>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4" />
  </Svg>
);

const Orn = ({ className = "" }: { className?: string }) => (
  <div className={`${s.orn} ${className}`} aria-hidden="true">
    <span />
    <i>✦</i>
    <span />
  </div>
);

/* ───────────────────────── falling petals ───────────────────────── */
function Petals() {
  // deterministic values so server and client markup match
  const petals = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        left: (i * 37 + 11) % 100,
        delay: -((i * 1.9) % 12),
        dur: 10 + ((i * 3) % 7),
        size: 6 + (i % 4) * 2,
        sway: 18 + ((i * 7) % 34),
        hue: i % 3,
      })),
    []
  );
  return (
    <div className={s.petals} aria-hidden="true">
      {petals.map((p, i) => (
        <span
          key={i}
          className={`${s.petal} ${s[`petal${p.hue}` as "petal0"]}`}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.35,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
            ["--sway" as string]: `${p.sway}px`,
          }}
        />
      ))}
    </div>
  );
}

/* ───────────────────────── opening ───────────────────────── */
function Opening({ onOpen, closing }: { onOpen: () => void; closing: boolean }) {
  const { m } = useMedia();
  return (
    <div className={`${s.opening} ${closing ? s.openingClosing : ""}`} role="dialog" aria-label="Wedding invitation">
      <div className={s.openCol}>
        <video className={s.openVideo} poster={m("mangalyam-opening-poster.webp")} autoPlay muted loop playsInline preload="auto">
          <source src={m("mangalyam_opening.mp4")} type="video/mp4" />
        </video>
        <div className={s.openText}>
          <p className={s.openKicker}>
            Together with
            <br />
            our families
          </p>
          <p className={s.openName}>{D.bride.name}</p>
          <p className={s.openAmp}>&amp;</p>
          <p className={s.openName}>{D.groom.name}</p>
        </div>
        <button type="button" className={s.openBtn} onClick={onOpen}>
          Open Invitation
        </button>
      </div>
    </div>
  );
}

/* ───────────────────────── countdown + calendar ───────────────────────── */
const pad = (n: number) => String(Math.max(0, n)).padStart(2, "0");

function Countdown() {
  const [left, setLeft] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  useEffect(() => {
    const target = new Date(D.date.iso).getTime();
    const tick = () => {
      const t = Math.max(0, target - Date.now());
      setLeft([Math.floor(t / 864e5), Math.floor((t % 864e5) / 36e5), Math.floor((t % 36e5) / 6e4), Math.floor((t % 6e4) / 1e3)]);
    };
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  const labels = ["Days", "Hours", "Mins", "Secs"];
  return (
    <div className={s.countdown} role="timer" aria-label="Countdown to the wedding">
      {left.map((v, i) => (
        <div key={labels[i]} className={s.cdBox}>
          <b key={v} className={s.flip}>
            {pad(v)}
          </b>
          <span>{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}

const fmtCal = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const eventTimes = () => {
  const start = new Date(D.date.iso);
  return { start, end: new Date(start.getTime() + 75 * 60000) };
};
const eventTitle = () => `Wedding of ${D.bride.name} & ${D.groom.name}`;

function googleCalendarUrl() {
  const { start, end } = eventTimes();
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: eventTitle(),
    dates: `${fmtCal(start)}/${fmtCal(end)}`,
    location: `${D.venue.name}, ${D.venue.address}`,
    details: `Vivaha Muhurtham — ${D.date.display}, ${D.date.time}`,
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

function downloadIcs() {
  const { start, end } = eventTimes();
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wedding Invitation//EN",
    "BEGIN:VEVENT",
    `UID:${fmtCal(start)}@wedding-invitation`,
    `DTSTAMP:${fmtCal(new Date())}`,
    `DTSTART:${fmtCal(start)}`,
    `DTEND:${fmtCal(end)}`,
    `SUMMARY:${eventTitle()}`,
    `LOCATION:${D.venue.name}\\, ${D.venue.address}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "wedding.ics";
  a.click();
  URL.revokeObjectURL(url);
}

/* ───────────────────────── blessings store (localStorage) ───────────────────────── */
type Wish = { id: string; name: string; message: string; ts: number };
const WISH_KEY = "design3-wishes";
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
    /* storage blocked — kept in memory for this visit */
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

function Blessings() {
  const { bg } = useMedia();
  const raw = useSyncExternalStore(subscribeWishes, readWishes, readWishesServer);
  const wishes = useMemo<Wish[]>(() => {
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }, [raw]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    const m = message.trim();
    if (!n || !m) return;
    saveWishes([{ id: `${Date.now()}`, name: n, message: m, ts: Date.now() }, ...wishes].slice(0, 50));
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
        /* the blessing is still saved locally */
      }
    }
  };

  return (
    <>
      <section id="blessings" className={`${s.card} ${s.cardPlain} ${s.cardForm}`} data-fold>
        <div className={s.inner}>
          <p className={s.kicker}>Ashirvad &amp; Blessings</p>
          <h2 className={s.h2}>Send Your Blessings</h2>
          <p className={s.small}>Bless the couple with your heartfelt prayers and warm wishes.</p>
          <form className={s.form} onSubmit={submit}>
            <label className={s.label} htmlFor="d3-name">
              Your Name
            </label>
            <input id="d3-name" className={s.input} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ramesh & Family" required maxLength={60} autoComplete="name" />
            <label className={s.label} htmlFor="d3-msg">
              Your Blessing Message
            </label>
            <textarea id="d3-msg" className={s.input} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Wishing you lifelong joy, good health, and abundant blessings…" required maxLength={400} rows={3} />
            <button type="submit" className={s.maroonBtn}>
              <IconSpark /> Send Your Blessings
            </button>
            <p className={`${s.sentNote} ${sent ? s.sentNoteIn : ""}`} role="status">
              Thank you — your blessing means the world to us.
            </p>
          </form>
        </div>
      </section>

      <section className={`${s.card} ${s.cardFamily}`} data-fold style={bg("mangalyam-family-blessing.webp")}>
        <div className={s.inner}>
          <p className={s.kicker}>With love &amp; gratitude</p>
          <h2 className={s.h2}>Blessings &amp; Wishes</h2>
          <Orn />
          {wishes.length === 0 ? (
            <p className={s.empty}>
              Be the first to bless {D.bride.name} &amp; {D.groom.name}.
            </p>
          ) : (
            <ul className={s.wishes}>
              {wishes.map((w) => (
                <li key={w.id}>
                  <span className={s.avatar}>
                    <IconUser />
                  </span>
                  <div>
                    <div className={s.wishTop}>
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
      </section>
    </>
  );
}

/* ───────────────────────── rituals ───────────────────────── */
function chip(date: string) {
  // "Feb 12, 2027" → { m: "FEB", d: "12" }
  const [m, d] = date.replace(",", "").split(" ");
  return { m: (m ?? "").toUpperCase(), d: d ?? "" };
}

/* ───────────────────────── page ───────────────────────── */
const DESKTOP = "(min-width: 900px)";
const TABLET = "(min-width: 600px)";
const subscribeScreen = (cb: () => void) => {
  const qs = [DESKTOP, TABLET].map((q) => window.matchMedia(q));
  qs.forEach((q) => q.addEventListener("change", cb));
  return () => qs.forEach((q) => q.removeEventListener("change", cb));
};
// desktop: garlands frame the page · tablet: a toran along the top · phone: they leave
const garlandMode = (): GarlandMode =>
  window.matchMedia(DESKTOP).matches ? "frame" : window.matchMedia(TABLET).matches ? "toran" : "leave";

export default function Invitation() {
  const { bg, m } = useMedia();
  const can3D = use3D();
  const garlands = useSyncExternalStore(subscribeScreen, garlandMode, () => "leave" as GarlandMode);
  const couple = m("couple.webp");
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [openingKey, setOpeningKey] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [toast, setToast] = useState("");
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

  // Each card unfolds once, in its own time, when it scrolls into view. It is not tied to the
  // scroll position, so nothing is left half open and nothing moves against the finger.
  useEffect(() => {
    if (!open || !rootRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(rootRef);
    mm.add({ book: DESKTOP, stack: "(max-width: 899.98px)" }, (c) => {
      const book = !!c.conditions?.book;
      gsap.utils.toArray<HTMLElement>("[data-fold]").forEach((card) => {
        const b = card.getBoundingClientRect();
        const left = b.left + b.width / 2 < window.innerWidth / 2;
        // a card already on the first screen opens by itself instead of waiting for a scroll
        const first = b.top + window.scrollY < window.innerHeight * 0.5;
        gsap.from(card, {
          // desktop cards open from the middle like book pages; elsewhere they fold up
          ...(book
            ? { rotateY: left ? -48 : 48, transformOrigin: left ? "100% 50%" : "0% 50%" }
            : { rotateX: -24, y: 56, scale: 0.96, transformOrigin: "50% 0%" }),
          opacity: 0,
          transformPerspective: 1400,
          duration: 1.3,
          ease: "power3.out",
          // plain, untransformed cards afterwards: cheap to scroll and sharp to read
          clearProps: "transform,opacity",
          ...(first ? {} : { scrollTrigger: { trigger: card, start: "clamp(top 90%)", once: true } }),
        });
      });
      gsap.from("[data-rituals] > li", {
        rotateY: -70,
        x: -30,
        opacity: 0,
        transformPerspective: 800,
        transformOrigin: "0% 50%",
        duration: 0.8,
        stagger: 0.13,
        ease: "power3.out",
        scrollTrigger: { trigger: "[data-rituals]", start: "top 78%", once: true },
      });
    });
    // late photos, fonts or new blessings change the page height: measure again
    let timer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    ro.observe(rootRef.current);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      mm.revert();
    };
  }, [open]);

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

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2200);
  };

  const share = async () => {
    const url = window.location.href;
    const title = `${D.bride.name} & ${D.groom.name} — Wedding Invitation`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      flash("Link copied");
    } catch {
      /* user cancelled the share sheet */
    }
  };

  const shown = open || closing;

  return (
    <div ref={rootRef} className={s.root}>
      {D.musicUrl && <audio ref={audioRef} src={D.musicUrl} loop preload="none" />}
      <Petals />
      {can3D && (garlands !== "leave" || !open) && (
        <GarlandCurtain key={`garlands-${openingKey}`} mode={garlands} away={open || closing} className={`${s.garlands} ${open ? s.garlandsBehind : ""}`} />
      )}

      {!open && <Opening key={openingKey} onOpen={handleOpen} closing={closing} />}

      <div className={`${s.controls} ${shown ? s.controlsIn : ""}`}>
        {D.musicUrl && (
          <button type="button" className={s.ctrl} onClick={toggleMusic} aria-label={playing ? "Mute music" : "Play music"}>
            <IconSound on={playing} />
          </button>
        )}
        <button type="button" className={s.ctrl} onClick={replay} aria-label="Replay invitation">
          <IconReplay />
        </button>
        <button type="button" className={s.ctrl} onClick={share} aria-label="Share invitation">
          <IconShare />
        </button>
      </div>
      <div className={`${s.toast} ${toast ? s.toastIn : ""}`} role="status">
        {toast}
      </div>

      <main className={s.main}>
        {/* 1 · the invitation */}
        <section id="invitation" className={`${s.card} ${s.cardInvite}`} style={bg("mangalyam-mandapam-bg.webp")}>
          <div className={s.inviteBody}>
            <p className={s.mal}>॥ ശ്രീ ഗണേശായ നമഃ ॥</p>
            <i className={s.caret} aria-hidden="true" />
            <p className={s.kicker}>
              With the divine blessings of our
              <br />
              elders &amp; ancestors
            </p>
            <p className={s.italic}>
              Together with our families, we joyfully invite you to witness and bless the auspicious wedding ceremony of
            </p>
            <h1 className={s.bigName}>{D.bride.name}</h1>
            <div className={s.ampRow} aria-hidden="true">
              <span />
              <i>&amp;</i>
              <span />
            </div>
            <h1 className={s.bigName}>{D.groom.name}</h1>
            <p className={`${s.italic} ${s.inviteQuote}`}>{D.quote}</p>
            <p className={s.dateCaps}>{D.date.display.toUpperCase()}</p>
            <p className={s.timeSmall}>{D.date.time}</p>
            <p className={s.venueCaps}>{D.venue.name}</p>
          </div>
        </section>

        {/* 2 · the couple */}
        <section id="couple" className={`${s.card} ${s.cardCouple}`} data-fold style={bg("mangalyam-couple-bg.webp")}>
          <div className={s.inner}>
            <p className={s.kicker}>
              <span className={s.lamp}>✦</span> Two souls · one sacred path <span className={s.lamp}>✦</span>
            </p>
            <h2 className={s.h2}>The Couple</h2>
            <Orn />
            <div className={s.pair}>
              <div>
                <span className={s.arch}>
                  <Image src={m("bride.webp")} alt={D.bride.name} fill sizes="200px" style={{ objectFit: "cover" }} />
                </span>
                <h3>{D.bride.name}</h3>
                <p>{D.bride.parents}</p>
              </div>
              <i aria-hidden="true">&amp;</i>
              <div>
                <span className={s.arch}>
                  <Image src={m("groom.webp")} alt={D.groom.name} fill sizes="200px" style={{ objectFit: "cover" }} />
                </span>
                <h3>{D.groom.name}</h3>
                <p>{D.groom.parents}</p>
              </div>
            </div>
            <blockquote className={s.quoteBox}>“{D.quote}”</blockquote>
          </div>
        </section>

        <section className={`${s.card} ${s.cardPortrait}`} data-fold>
          <Image src={couple} alt={`${D.bride.name} and ${D.groom.name}`} fill sizes="500px" style={{ objectFit: "cover" }} />
          {/* the depth map belongs to the built-in photo, so a replaced photo stays flat */}
          {can3D && couple.startsWith("/designs/") && <DepthPhoto src={couple} depth={m("couple-depth.webp")} className={s.fill} />}
          <p className={s.portraitName}>
            {D.bride.name} <i>&amp;</i> {D.groom.name}
          </p>
        </section>

        {/* 3 · muhurtham + countdown */}
        <section id="muhurtham" className={`${s.card} ${s.cardPlain} ${s.cardMuh}`} data-fold>
          <div className={s.inner}>
            <p className={s.kicker}>
              <span className={s.lamp}>🪔</span> Auspicious Muhurtham <span className={s.lamp}>🪔</span>
            </p>
            <h2 className={s.dateH}>{D.date.display}</h2>
            <p className={s.small}>
              {D.date.day} · {D.date.time}
            </p>
            <Orn />
            {can3D && <Rings className={s.rings} />}
            <p className={s.kicker}>Solemnized with divine blessings</p>
            <Countdown />
            <div className={s.calBtns}>
              <a className={s.outBtn} href={googleCalendarUrl()} target="_blank" rel="noopener noreferrer">
                <IconCal /> Add to Calendar
              </a>
              <button type="button" className={s.outBtn} onClick={downloadIcs}>
                <IconCal /> Apple Calendar
              </button>
            </div>
            <span className={s.baskets} style={bg("mangalyam-marigold-baskets.webp")} aria-hidden="true" />
          </div>
        </section>

        {/* 4 · wedding rituals */}
        <section id="rituals" className={`${s.card} ${s.cardRituals}`} data-fold style={bg("mangalyam-rituals-timeline.webp")}>
          <div className={s.inner}>
            <p className={s.kicker}>Sacred Vivaha ceremonies</p>
            <h2 className={s.h2}>Wedding Rituals</h2>
            <ul className={s.rituals} data-rituals>
              {D.ceremonies.map((c) => {
                const { m, d } = chip(c.date);
                return (
                  <li key={c.id}>
                    <span className={s.dateChip}>
                      <small>{m}</small>
                      <b>{d}</b>
                    </span>
                    <div>
                      <strong>{c.title}</strong>
                      <span>
                        <IconClock /> {c.time}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* 5 · venue */}
        <section id="venue" className={`${s.card} ${s.cardVenue}`} data-fold style={bg("mangalyam-venue-mandapam.webp")}>
          <div className={s.venueBox}>
            <p className={s.kicker}>
              <IconPin /> The Venue
            </p>
            <h2 className={s.venueName}>{D.venue.name}</h2>
            <p className={s.venueAddr}>{D.venue.address}</p>
            <Orn />
            <a className={s.maroonBtn} href={D.venue.directionsUrl} target="_blank" rel="noopener noreferrer">
              Get Directions <IconExt />
            </a>
          </div>
        </section>

        {/* 6 · blessings form + list */}
        <PhotoShowcase variant="flow" />
        <Blessings />

        {/* 7 · vedic union */}
        <section id="union" className={`${s.card} ${s.cardUnion}`} data-fold style={bg("mangalyam-joint-family.webp")}>
          <div className={s.inner}>
            <div className={s.whiteBox}>
              <p className={s.kicker}>Sacred Vedic Union</p>
              <p className={s.malMantra}>
                {D.mantra.malayalam[0]}
                <br />
                {D.mantra.malayalam[1]}
              </p>
              <p className={s.translit}>
                {D.mantra.transliteration[0]}
                <br />
                {D.mantra.transliteration[1]}
              </p>
              <i className={s.rule} aria-hidden="true" />
              <p className={s.translation}>“{D.mantra.translation}”</p>
              <p className={s.source}>— {D.mantra.source}</p>
            </div>
            <div className={`${s.whiteBox} ${s.closing}`}>
              <p className={s.small}>
                As two families unite in sacred harmony, your gracious presence and heartfelt āśīrvādam mean the world to us.
              </p>
              <p className={s.mangalam}>Mangalam Bhavatu · Shubham</p>
              <p className={s.small}>Your gracious presence and heartfelt blessings will make our sacred celebration complete.</p>
              <p className={s.hashtag}>{D.hashtag}</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

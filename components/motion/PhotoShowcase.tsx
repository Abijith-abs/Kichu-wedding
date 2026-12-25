"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMedia } from "@/components/MediaProvider";
import s from "./photoShowcase.module.css";

/** Built-in photos. Photos added in /admin come first; these fill the gallery up to MIN_PHOTOS. */
type Shot = { id: string; url: string; caption?: string; card?: string };
const DEFAULTS: Shot[] = Array.from({ length: 10 }, (_, i) => {
  const n = String(i + 1).padStart(2, "0");
  // card-NN is the same photo framed for the 3:4 cards; photo-NN opens full size
  return { id: `default-${n}`, url: `/gallery/web/photo-${n}.webp`, card: `/gallery/web/card-${n}.webp` };
});

/** Enough different photos that the gallery never has to show the same one twice. */
const MIN_PHOTOS = 8;

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** 3D gallery: "ring" is a turning carousel, "flow" is a coverflow. Drag, swipe or use the arrows. */
export default function PhotoShowcase({ variant, title = "Our Moments" }: { variant: "ring" | "flow"; title?: string }) {
  const { photos } = useMedia();
  const list = useMemo<Shot[]>(() => {
    if (!photos.length) return DEFAULTS;
    return [...photos, ...DEFAULTS.slice(0, Math.max(0, MIN_PHOTOS - photos.length))];
  }, [photos]);
  const items = useMemo(() => {
    if (variant === "flow") {
      const half = Math.floor(list.length / 2);
      return list.map((_, k) => {
        const i = mod(k - half, list.length);
        return { ...list[i], i };
      });
    }
    return list.map((p, i) => ({ ...p, i }));
  }, [list, variant]);
  const n = items.length;

  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const st = useRef({ pos: 0, target: 0, vel: 0, drag: false, moved: 0, x: 0, hold: 0 });
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (variant === "flow") st.current.pos = st.current.target = Math.floor(n / 2);
    let raf = 0;
    let last = 0;
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const c = st.current;
      if (variant === "ring") {
        if (!c.drag) {
          c.target += c.vel;
          c.vel *= 0.94;
          if (!calm && now > c.hold) c.target += dt * 0.32;
        }
      } else {
        c.target = Math.min(n - 1, Math.max(0, c.target));
      }
      c.pos += (c.target - c.pos) * (calm ? 1 : 0.12);
      const w = cards.current[0]?.offsetWidth ?? 180;
      const R = (w / 2 / Math.tan(Math.PI / n)) * 1.14;
      cards.current.forEach((card, i) => {
        if (!card) return;
        if (variant === "ring") {
          const a = ((i - c.pos) / n) * 360;
          const f = Math.cos((a * Math.PI) / 180);
          card.style.transform = `translate(-50%,-50%) translateZ(${-R}px) rotateY(${a}deg) translateZ(${R}px)`;
          card.style.filter = `brightness(${0.62 + 0.38 * Math.max(0, f)})`;
          card.style.opacity = `${f > -0.2 ? 1 : 0.55}`;
          card.style.pointerEvents = f > 0.5 ? "auto" : "none";
        } else {
          const d = i - c.pos;
          const k = Math.max(-1, Math.min(1, d));
          card.style.transform = `translate(-50%,-50%) translateX(${k * w * 0.62 + (d - k) * w * 0.3}px) translateZ(${-Math.abs(k) * 150 - Math.abs(d - k) * 45}px) rotateY(${-k * 52}deg)`;
          card.style.zIndex = `${100 - Math.round(Math.abs(d) * 10)}`;
          card.style.opacity = `${Math.max(0, 1.25 - Math.max(0, Math.abs(d) - 1.6) * 0.8)}`;
          card.style.pointerEvents = Math.abs(d) < 3 ? "auto" : "none";
        }
      });
      raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [variant, n]);

  const step = useCallback((d: number) => {
    const c = st.current;
    c.target = Math.round(c.target) + d;
    c.vel = 0;
    c.hold = performance.now() + 4000;
  }, []);

  const down = (e: React.PointerEvent) => {
    const c = st.current;
    c.drag = true;
    c.moved = 0;
    c.vel = 0;
    c.x = e.clientX;
  };
  const move = (e: React.PointerEvent) => {
    const c = st.current;
    if (!c.drag) return;
    const d = (e.clientX - c.x) / 170;
    c.x = e.clientX;
    c.moved += Math.abs(d);
    c.target -= d;
    c.vel = -d * 0.5;
  };
  const up = () => {
    const c = st.current;
    if (!c.drag) return;
    c.drag = false;
    c.hold = performance.now() + 2500;
    if (variant === "flow") c.target = Math.round(c.target + c.vel * 3);
  };
  const pick = (i: number, photo: number) => {
    const c = st.current;
    if (c.moved > 0.06) return;
    if (variant === "flow" && Math.round(c.target) !== i) {
      c.target = i;
      return;
    }
    setOpen(photo);
  };

  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((v) => (v === null ? v : mod(v + 1, list.length)));
      if (e.key === "ArrowLeft") setOpen((v) => (v === null ? v : mod(v - 1, list.length)));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, list.length]);

  const cur = open === null ? null : list[open];

  return (
    <section id="gallery" className={`${s.wrap} ${s[variant]}`} aria-label={title}>
      <h2 className={s.title}>{title}</h2>
      <div ref={stage} className={s.stage} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}>
        {items.map((p, i) => (
          <button
            key={`${p.id}-${i}`}
            ref={(el) => {
              cards.current[i] = el;
            }}
            type="button"
            className={s.card}
            onClick={() => pick(i, p.i)}
            aria-label={p.caption || `Open photo ${p.i + 1}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.card ?? p.url} alt={p.caption ?? ""} loading="lazy" draggable={false} />
          </button>
        ))}
      </div>
      <div className={s.nav}>
        <button type="button" onClick={() => step(-1)} aria-label="Previous photo">‹</button>
        <span>Swipe to explore</span>
        <button type="button" onClick={() => step(1)} aria-label="Next photo">›</button>
      </div>
      {cur &&
        createPortal(
          <div className={s.lb} onClick={() => setOpen(null)} role="dialog" aria-modal="true" aria-label="Photo">
            <button type="button" className={s.close} aria-label="Close">✕</button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={cur.id} src={cur.url} alt={cur.caption ?? ""} onClick={(e) => e.stopPropagation()} />
            {cur.caption && <p>{cur.caption}</p>}
          </div>,
          document.body
        )}
    </section>
  );
}

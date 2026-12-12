"use client";

import { useEffect, useState } from "react";
import { useMedia } from "@/components/MediaProvider";
import s from "./photoGallery.module.css";

/** Renders the admin-managed gallery for a design. Renders nothing until a photo is added. */
export default function PhotoGallery({ title = "Our Moments", id = "gallery" }: { title?: string; id?: string }) {
  const { photos } = useMedia();
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % photos.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + photos.length) % photos.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, photos.length]);

  if (!photos.length) return null;
  const cur = open !== null ? photos[open] : null;

  return (
    <section id={id} className={s.wrap} aria-label={title}>
      <h2 className={s.title}>{title}</h2>
      <div className={s.grid}>
        {photos.map((p, i) => (
          <button key={p.id} className={s.item} onClick={() => setOpen(i)} aria-label={p.caption || `Open photo ${i + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={p.caption ?? ""} loading="lazy" />
            {p.caption && <span>{p.caption}</span>}
          </button>
        ))}
      </div>
      {cur && (
        <div className={s.lb} onClick={() => setOpen(null)} role="dialog" aria-modal="true">
          <button className={s.close} aria-label="Close">✕</button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cur.url} alt={cur.caption ?? ""} onClick={(e) => e.stopPropagation()} />
          {cur.caption && <p>{cur.caption}</p>}
        </div>
      )}
    </section>
  );
}

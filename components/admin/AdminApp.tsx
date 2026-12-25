"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DESIGNS } from "@/lib/media/slots";
import type { DesignId, GalleryPhoto, MediaConfig } from "@/lib/media/types";
import WishesAdmin from "./WishesAdmin";
import s from "./admin.module.css";

type Storage = "blob" | "local" | "none";

async function uploadFile(file: File, storage: Storage): Promise<string> {
  if (storage === "local") {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const j = await res.json();
    if (!res.ok) throw new Error(j.error ?? "Upload failed");
    return j.url as string;
  }
  const { upload } = await import("@vercel/blob/client");
  const blob = await upload(`images/${file.name.replace(/[^\w.-]/g, "_")}`, file, {
    access: "public",
    handleUploadUrl: "/api/admin/upload",
  });
  return blob.url;
}

export default function AdminApp() {
  const router = useRouter();
  const [cfg, setCfg] = useState<MediaConfig | null>(null);
  const [storage, setStorage] = useState<Storage>("none");
  const [tab, setTab] = useState<DesignId>("d1");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; text: string } | null>(null);
  const dragId = useRef<string | null>(null);

  const flash = (t: "ok" | "err", text: string) => {
    setMsg({ t, text });
    setTimeout(() => setMsg(null), 4000);
  };

  useEffect(() => {
    let live = true;
    fetch("/api/admin/state", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) return router.refresh();
        const j = await res.json();
        if (!live) return;
        setCfg(j.config);
        setStorage(j.storage);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [router]);

  async function act(body: object, key: string, ok?: string) {
    setBusy(key);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Save failed");
      setCfg(j.config);
      if (ok) flash("ok", ok);
    } catch (e) {
      flash("err", (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function replace(slot: string, file: File) {
    setBusy(slot);
    try {
      const url = await uploadFile(file, storage);
      await act({ type: "setSlot", slot, url }, slot, "Image replaced. Live site updates in a few seconds.");
    } catch (e) {
      flash("err", (e as Error).message);
      setBusy(null);
    }
  }

  async function addPhotos(g: DesignId, files: FileList) {
    setBusy(`add-${g}`);
    try {
      for (const f of Array.from(files)) {
        const url = await uploadFile(f, storage);
        await act({ type: "galleryAdd", gallery: g, url }, `add-${g}`);
      }
      flash("ok", "Photos added.");
    } catch (e) {
      flash("err", (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function move(g: DesignId, list: GalleryPhoto[], from: number, to: number) {
    if (to < 0 || to >= list.length || from === to) return;
    const ids = list.map((p) => p.id);
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    setCfg((c) => c && { ...c, galleries: { ...c.galleries, [g]: ids.map((id) => list.find((p) => p.id === id)!) } });
    act({ type: "galleryReorder", gallery: g, ids }, `ord-${g}`);
  }

  const design = DESIGNS.find((d) => d.id === tab)!;
  const photos = cfg?.galleries[tab] ?? [];

  return (
    <main className={s.page}>
      <header className={s.top}>
        <div>
          <h1>Wedding admin</h1>
          <p className={s.sub}>Replace, reset or reorder images for each design. Changes go live without redeploying.</p>
        </div>
        <button
          className={s.ghost}
          onClick={async () => {
            await fetch("/api/admin/logout", { method: "POST" });
            router.refresh();
          }}
        >
          Sign out
        </button>
      </header>

      {storage === "none" && cfg && (
        <p className={s.warn}>
          Image storage isn&apos;t connected yet. Add a Vercel Blob store to this project (it sets{" "}
          <code>BLOB_READ_WRITE_TOKEN</code>), then redeploy.
        </p>
      )}
      {storage === "local" && (
        <p className={s.note}>Local development mode: uploads are saved in this project&apos;s folder, not Vercel Blob.</p>
      )}
      {msg && <p className={msg.t === "ok" ? s.toastOk : s.toastErr}>{msg.text}</p>}

      <nav className={s.tabs}>
        {DESIGNS.map((d) => (
          <button key={d.id} className={d.id === tab ? s.tabOn : s.tab} onClick={() => setTab(d.id)}>
            {d.name}
          </button>
        ))}
        <a className={s.view} href={design.route} target="_blank" rel="noreferrer">
          View {design.route} ↗
        </a>
      </nav>

      {!cfg ? (
        <p className={s.sub}>Loading…</p>
      ) : (
        <>
          {design.slots.length > 0 && (
            <section>
              <h2>Design images</h2>
              <p className={s.sub}>Each image has one fixed place in the design. Use a similar shape to the current one for the best fit.</p>
              <div className={s.grid}>
                {design.slots.map((slot) => {
                  const over = cfg.overrides[slot.id];
                  return (
                    <div key={slot.id} className={s.card}>
                      <div className={s.thumb}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={over ?? `${design.base}/${slot.file}`} alt={slot.label} loading="lazy" />
                        {over && <span className={s.badge}>Custom</span>}
                      </div>
                      <strong>{slot.label}</strong>
                      {slot.note && <small>{slot.note}</small>}
                      <div className={s.row}>
                        <label className={s.btn} aria-disabled={busy === slot.id}>
                          {busy === slot.id ? "Working…" : "Replace"}
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            disabled={storage === "none" || busy === slot.id}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = "";
                              if (f) replace(slot.id, f);
                            }}
                          />
                        </label>
                        {over && (
                          <button
                            className={s.ghost}
                            disabled={busy === slot.id}
                            onClick={() => act({ type: "resetSlot", slot: slot.id }, slot.id, "Reset to the original image.")}
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section>
            <h2>Photo gallery · {design.route}</h2>
            <p className={s.sub}>
              {tab === "d2"
                ? "Shown in the “A Few Frames” section. With no photos it keeps the placeholders."
                : "Your photos come first in “Our Moments”. Built-in photos fill the remaining places until you have added 8."}{" "}
              Drag to reorder, or use the arrows.
            </p>
            <label className={s.btn}>
              {busy === `add-${tab}` ? "Uploading…" : "+ Add photos"}
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                disabled={storage === "none" || busy === `add-${tab}`}
                onChange={(e) => {
                  const f = e.target.files;
                  if (f?.length) addPhotos(tab, f);
                  e.target.value = "";
                }}
              />
            </label>
            {photos.length === 0 ? (
              <p className={s.empty}>No photos yet.</p>
            ) : (
              <ol className={s.photos}>
                {photos.map((p, i) => (
                  <li
                    key={p.id}
                    className={s.photo}
                    draggable
                    onDragStart={() => (dragId.current = p.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      const from = photos.findIndex((x) => x.id === dragId.current);
                      if (from >= 0) move(tab, photos, from, i);
                      dragId.current = null;
                    }}
                  >
                    <span className={s.num}>{i + 1}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.caption ?? `Photo ${i + 1}`} loading="lazy" />
                    <input
                      className={s.cap}
                      defaultValue={p.caption ?? ""}
                      placeholder="Caption (optional)"
                      maxLength={120}
                      onBlur={(e) =>
                        e.target.value !== (p.caption ?? "") &&
                        act({ type: "galleryCaption", gallery: tab, id: p.id, caption: e.target.value }, `cap-${p.id}`)
                      }
                    />
                    <div className={s.row}>
                      <button className={s.ghost} onClick={() => move(tab, photos, i, i - 1)} disabled={i === 0} aria-label="Move earlier">←</button>
                      <button className={s.ghost} onClick={() => move(tab, photos, i, i + 1)} disabled={i === photos.length - 1} aria-label="Move later">→</button>
                      <button
                        className={s.danger}
                        onClick={() => confirm("Remove this photo?") && act({ type: "galleryRemove", gallery: tab, id: p.id }, `rm-${p.id}`, "Photo removed.")}
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}

      <WishesAdmin />
    </main>
  );
}

import { put, list, del } from "@vercel/blob";
import { promises as fs } from "fs";
import path from "path";
import { EMPTY_CONFIG, type MediaConfig } from "./types";

export const hasBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
/** Without Blob, uploads fall back to local disk — development only. */
export const localMode = () => !hasBlob() && process.env.NODE_ENV !== "production";
export const storageReady = () => hasBlob() || localMode();

const LOCAL_CFG = path.join(process.cwd(), ".data", "media-config.json");
const CFG_PREFIX = "media/config-";

function normalize(raw: unknown): MediaConfig {
  const r = (raw ?? {}) as Partial<MediaConfig>;
  return { overrides: r.overrides ?? {}, galleries: r.galleries ?? {} };
}

export async function readConfig(): Promise<MediaConfig> {
  try {
    if (hasBlob()) {
      const { blobs } = await list({ prefix: CFG_PREFIX });
      if (!blobs.length) return EMPTY_CONFIG;
      const latest = [...blobs].sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt))[0];
      const res = await fetch(latest.url, { cache: "no-store" });
      return normalize(await res.json());
    }
    if (localMode()) return normalize(JSON.parse(await fs.readFile(LOCAL_CFG, "utf8")));
  } catch {
    /* no config yet */
  }
  return EMPTY_CONFIG;
}

export async function writeConfig(cfg: MediaConfig) {
  const body = JSON.stringify(cfg);
  if (hasBlob()) {
    // A fresh, uniquely named file each save avoids CDN staleness; older ones are pruned.
    await put(`${CFG_PREFIX}${Date.now()}.json`, body, {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
    });
    const { blobs } = await list({ prefix: CFG_PREFIX });
    const sorted = [...blobs].sort((a, b) => +new Date(b.uploadedAt) - +new Date(a.uploadedAt));
    const stale = sorted.slice(3).map((b) => b.url);
    if (stale.length) await del(stale);
    return;
  }
  if (localMode()) {
    await fs.mkdir(path.dirname(LOCAL_CFG), { recursive: true });
    await fs.writeFile(LOCAL_CFG, body);
    return;
  }
  throw new Error("Storage is not configured");
}

/** Removes an uploaded file. Built-in /designs assets are never touched. */
export async function deleteUpload(url: string | undefined) {
  if (!url) return;
  try {
    if (/^https:\/\/[^/]+\.blob\.vercel-storage\.com\//.test(url) && hasBlob()) await del(url);
    else if (url.startsWith("/uploads/") && localMode())
      await fs.rm(path.join(process.cwd(), "public", url), { force: true });
  } catch {
    /* already gone */
  }
}

export async function saveLocalUpload(file: File) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}

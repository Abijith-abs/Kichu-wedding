import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/media/auth";
import { isKnownSlot } from "@/lib/media/slots";
import { deleteUpload, readConfig, storageReady, writeConfig } from "@/lib/media/store";
import { DESIGN_IDS, type DesignId } from "@/lib/media/types";

type Action =
  | { type: "setSlot"; slot: string; url: string }
  | { type: "resetSlot"; slot: string }
  | { type: "galleryAdd"; gallery: DesignId; url: string; caption?: string }
  | { type: "galleryRemove"; gallery: DesignId; id: string }
  | { type: "galleryReorder"; gallery: DesignId; ids: string[] }
  | { type: "galleryCaption"; gallery: DesignId; id: string; caption: string };

const okUrl = (u: unknown): u is string =>
  typeof u === "string" && (/^https:\/\/[^/]+\.blob\.vercel-storage\.com\//.test(u) || /^\/uploads\/[\w.-]+$/.test(u));

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!storageReady()) return NextResponse.json({ error: "Storage is not configured." }, { status: 503 });

  const a = (await req.json().catch(() => null)) as Action | null;
  if (!a) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const cfg = await readConfig();
  const gal = (g: DesignId) => (cfg.galleries[g] ??= []);
  if ("gallery" in a && !DESIGN_IDS.includes(a.gallery)) return NextResponse.json({ error: "Bad gallery" }, { status: 400 });

  if (a.type === "setSlot") {
    if (!isKnownSlot(a.slot) || !okUrl(a.url)) return NextResponse.json({ error: "Bad slot or url" }, { status: 400 });
    const old = cfg.overrides[a.slot];
    cfg.overrides[a.slot] = a.url;
    if (old && old !== a.url) await deleteUpload(old);
  } else if (a.type === "resetSlot") {
    if (!isKnownSlot(a.slot)) return NextResponse.json({ error: "Bad slot" }, { status: 400 });
    await deleteUpload(cfg.overrides[a.slot]);
    delete cfg.overrides[a.slot];
  } else if (a.type === "galleryAdd") {
    if (!okUrl(a.url)) return NextResponse.json({ error: "Bad url" }, { status: 400 });
    gal(a.gallery).push({ id: crypto.randomUUID(), url: a.url, caption: a.caption?.slice(0, 120) });
  } else if (a.type === "galleryRemove") {
    const list = gal(a.gallery);
    await deleteUpload(list.find((p) => p.id === a.id)?.url);
    cfg.galleries[a.gallery] = list.filter((p) => p.id !== a.id);
  } else if (a.type === "galleryReorder") {
    const list = gal(a.gallery);
    const byId = new Map(list.map((p) => [p.id, p]));
    const next = a.ids.map((id) => byId.get(id)).filter((p): p is NonNullable<typeof p> => !!p);
    // keep anything the client didn't know about at the end
    list.forEach((p) => { if (!a.ids.includes(p.id)) next.push(p); });
    cfg.galleries[a.gallery] = next;
  } else if (a.type === "galleryCaption") {
    const p = gal(a.gallery).find((x) => x.id === a.id);
    if (p) p.caption = a.caption.slice(0, 120);
  } else {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  await writeConfig(cfg);
  ["/1", "/2", "/3"].forEach((p) => revalidatePath(p));
  return NextResponse.json({ config: cfg });
}

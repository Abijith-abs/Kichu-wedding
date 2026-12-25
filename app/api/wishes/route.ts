import { NextResponse } from "next/server";
import { addWish, listWishes, wishesConfigured } from "@/lib/wishes/store";
import { MESSAGE_MAX, NAME_MAX } from "@/lib/wishes/types";

export const dynamic = "force-dynamic";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET() {
  try {
    const wishes = await listWishes();
    // The CDN answers most polls, so a busy day does not hammer the database.
    return NextResponse.json({ wishes }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=3, stale-while-revalidate=5" } });
  } catch (e) {
    console.error("Could not load wishes:", e);
    return fail("Could not load blessings.", 503);
  }
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== req.headers.get("host")) return fail("Not allowed.", 403);
  if (!wishesConfigured()) return fail("Blessings can't be sent right now. Please try again later.", 503);

  const body = ((await req.json().catch(() => null)) ?? {}) as { name?: unknown; message?: unknown };
  const name = typeof body.name === "string" ? body.name.replace(/\s+/g, " ").trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!name || !message) return fail("Please add your name and a message.", 400);
  if (name.length > NAME_MAX || message.length > MESSAGE_MAX) return fail("That is a little too long. Please shorten it.", 400);
  if (/https?:\/\/|www\./i.test(`${name} ${message}`)) return fail("Please send your blessing without links.", 400);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  try {
    return NextResponse.json({ wish: await addWish(name, message, ip) }, { status: 201 });
  } catch (e) {
    if (String(e).includes("rate_limited")) return fail("Too many blessings at once. Please try again in a few minutes.", 429);
    console.error("Could not save wish:", e);
    return fail("Your blessing wasn't sent. Please try again.", 503);
  }
}

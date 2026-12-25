import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/media/auth";
import { deleteWish, listAllWishes, setWishHidden, wishesConfigured } from "@/lib/wishes/store";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function handle(change?: () => Promise<void>) {
  if (!wishesConfigured()) return NextResponse.json({ error: "SUPABASE_SECRET_KEY is not set on the server." }, { status: 503 });
  try {
    await change?.();
    return NextResponse.json({ wishes: await listAllWishes() });
  } catch (e) {
    console.error("Admin wishes failed:", e);
    return NextResponse.json({ error: "Could not reach the blessings database." }, { status: 503 });
  }
}

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });
const badRequest = () => NextResponse.json({ error: "Bad request" }, { status: 400 });

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  return handle();
}

export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const b = (await req.json().catch(() => null)) as { id?: string; hidden?: boolean } | null;
  const { id, hidden } = b ?? {};
  if (!id || !UUID.test(id) || typeof hidden !== "boolean") return badRequest();
  return handle(() => setWishHidden(id, hidden));
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const b = (await req.json().catch(() => null)) as { id?: string } | null;
  const id = b?.id;
  if (!id || !UUID.test(id)) return badRequest();
  return handle(() => deleteWish(id));
}

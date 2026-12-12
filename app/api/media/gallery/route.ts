import { NextResponse } from "next/server";
import { readConfig } from "@/lib/media/store";
import { DESIGN_IDS, type DesignId } from "@/lib/media/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const g = new URL(req.url).searchParams.get("g") as DesignId;
  if (!DESIGN_IDS.includes(g)) return NextResponse.json({ photos: [] });
  const cfg = await readConfig();
  return NextResponse.json({ photos: cfg.galleries[g] ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

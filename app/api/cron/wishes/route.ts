import { NextResponse } from "next/server";
import { forgetOldSenders } from "@/lib/wishes/store";

export const dynamic = "force-dynamic";

// Runs daily (vercel.json). Clears old sender fingerprints, and the regular activity keeps
// the free Supabase project from being paused. Safe to call at any time, by anyone.
export async function GET() {
  try {
    await forgetOldSenders();
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Daily wishes job failed:", e);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}

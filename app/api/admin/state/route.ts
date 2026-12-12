import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/media/auth";
import { hasBlob, localMode, readConfig } from "@/lib/media/store";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({
    config: await readConfig(),
    storage: hasBlob() ? "blob" : localMode() ? "local" : "none",
  });
}

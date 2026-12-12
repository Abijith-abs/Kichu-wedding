import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isAdmin } from "@/lib/media/auth";
import { hasBlob, localMode, saveLocalUpload } from "@/lib/media/store";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const MAX = 15 * 1024 * 1024;

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Local development fallback: plain multipart upload to /public/uploads
  if (req.headers.get("content-type")?.startsWith("multipart/form-data")) {
    if (!localMode()) return NextResponse.json({ error: "Not available" }, { status: 400 });
    const file = (await req.formData()).get("file");
    if (!(file instanceof File) || !TYPES.includes(file.type) || file.size > MAX)
      return NextResponse.json({ error: "Use a JPG, PNG, WebP or AVIF under 15 MB." }, { status: 400 });
    return NextResponse.json({ url: await saveLocalUpload(file) });
  }

  if (!hasBlob()) return NextResponse.json({ error: "Storage is not configured." }, { status: 503 });
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: TYPES,
        maximumSizeInBytes: MAX,
        addRandomSuffix: true,
      }),
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

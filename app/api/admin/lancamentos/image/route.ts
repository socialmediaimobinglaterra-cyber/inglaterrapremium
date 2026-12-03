import { NextResponse } from "next/server";
import { getCurrentAdminUser } from "@/lib/admin/auth";
import { putProductionBlob } from "@/lib/blob-access";
import { productionEffectsAllowed } from "@/lib/runtime-policy";

export async function POST(request: Request) {
  if (!await getCurrentAdminUser()) return new Response(null, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return new Response(null, { status: 403 });
  if (!productionEffectsAllowed()) return NextResponse.json({ error: "Upload indisponível neste ambiente." }, { status: 503 });
  try {
    const reader = request.body?.getReader(); if (!reader) return new Response(null, { status: 400 });
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.length;
      if (size > 3 * 1024 * 1024) { await reader.cancel(); return new Response(null, { status: 413 }); }
      chunks.push(value);
    }
    const bytes = Buffer.concat(chunks);
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return new Response(null, { status: 415 });
    const blob = await putProductionBlob(`lancamentos/books/${crypto.randomUUID()}.jpg`, bytes, { access: "private", contentType: "image/jpeg", addRandomSuffix: true });
    return NextResponse.json({ url: `/api/blob-image?url=${encodeURIComponent(blob.url)}` });
  } catch {
    return NextResponse.json({ error: "Falha ao armazenar a imagem. Tente novamente." }, { status: 502 });
  }
}

import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { povolitZmenuSpravce, overitStejnyPuvod } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return NextResponse.json({ error: "Požadavek se nepodařilo ověřit." }, { status: 403 });
  const pristupAktualni = await povolitZmenuSpravce(pozadavekAktualni, { scope: "fotky-nabidek", limit: 40, windowMs: 60 * 1000 });
  if (pristupAktualni.status !== 200) return NextResponse.json({ error: "Nahrávání fotografií je povolené jen správci." }, { status: pristupAktualni.status });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: "K projektu připojte Vercel Blob Storage." }, { status: 503 });

  let teloPozadavku: HandleUploadBody;
  try {
    teloPozadavku = await pozadavekAktualni.json() as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: "Požadavek na nahrání fotografie není platný." }, { status: 400 });
  }

  try {
    const vysledekAktualni = await handleUpload({
      body: teloPozadavku,
      request: pozadavekAktualni,
      onBeforeGenerateToken: async (cestaAktualni) => {
        if (!/^nabidky\/[a-f0-9-]+\.webp$/i.test(cestaAktualni)) throw new Error("Cesta k fotografii není platná.");
        return {
          allowedContentTypes: ["image/webp"],
          maximumSizeInBytes: 5 * 1024 * 1024,
          addRandomSuffix: true,
          validUntil: Date.now() + 5 * 60 * 1000
        };
      }
    });
    return NextResponse.json(vysledekAktualni);
  } catch {
    return NextResponse.json({ error: "Fotografii se nepodařilo bezpečně nahrát." }, { status: 400 });
  }
}

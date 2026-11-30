import { NextResponse } from "next/server";
import { povolitZmenuSpravce, chybaJson, precistJson, overitStejnyPuvod } from "@/lib/http";
import { smazatKategoriiNabidky, vytvoritKategoriiNabidky } from "@/lib/offers";
import { z } from "zod";

export const runtime = "nodejs";

const vstupKategorie = z.object({
  category: z.string().trim().min(2).max(50)
});

export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const access = await povolitZmenuSpravce(pozadavekAktualni, { scope: "kategorie", limit: 20, windowMs: 60 * 1000 });
  if (access.status !== 200) {
    return chybaJson(access.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", access.status);
  }
  const parsed = vstupKategorie.safeParse(await precistJson(pozadavekAktualni));
  if (!parsed.success) return chybaJson("Název kategorie musí mít 2 až 50 znaků.");
  const created = await vytvoritKategoriiNabidky(parsed.data.category);
  return NextResponse.json({
    message: created ? "Kategorie byla vytvořena." : "Tato kategorie už existuje."
  }, { status: created ? 201 : 200 });
}

export async function DELETE(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const access = await povolitZmenuSpravce(pozadavekAktualni, { scope: "kategorie", limit: 20, windowMs: 60 * 1000 });
  if (access.status !== 200) {
    return chybaJson(access.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", access.status);
  }
  const parsed = vstupKategorie.safeParse(await precistJson(pozadavekAktualni));
  if (!parsed.success) return chybaJson("Kategorie nebyla nalezena.", 404);
  const smazano = await smazatKategoriiNabidky(parsed.data.category);
  if (smazano === "in-use") return chybaJson("Kategorii nelze smazat, protože jsou v ní nabídky.", 409);
  if (smazano === "missing") return chybaJson("Kategorie už neexistuje.", 404);
  return NextResponse.json({ message: "Kategorie byla smazána." });
}

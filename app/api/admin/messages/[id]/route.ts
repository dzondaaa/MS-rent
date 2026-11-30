import { NextResponse } from "next/server";
import { povolitZmenuSpravce, overitStejnyPuvod, chybaJson } from "@/lib/http";
import { smazatPoptavku } from "@/lib/reservations";

export async function DELETE(pozadavekAktualni: Request, context: { params: Promise<{ id: string }> }) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const access = await povolitZmenuSpravce(pozadavekAktualni);
  if (access.status !== 200) return chybaJson(access.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", access.status);
  const { id: identifikatorAktualni } = await context.params;
  if (!(await smazatPoptavku(identifikatorAktualni))) return chybaJson("Poptávka už neexistuje.", 404);
  return NextResponse.json({ message: "Poptávka byla smazána." });
}

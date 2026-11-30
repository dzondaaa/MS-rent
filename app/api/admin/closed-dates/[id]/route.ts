import { NextResponse } from "next/server";
import { povolitZmenuSpravce, overitStejnyPuvod, chybaJson } from "@/lib/http";
import { smazatUzavirku } from "@/lib/reservations";

export const runtime = "nodejs";

export async function DELETE(pozadavekAktualni: Request, context: { params: Promise<{ id: string }> }) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const access = await povolitZmenuSpravce(pozadavekAktualni);
  if (access.status !== 200) return chybaJson(access.status === 429 ? "Správcovské požadavky jsou příliš časté." : "Přístup je povolený jen správci.", access.status);
  const { id: identifikatorAktualni } = await context.params;
  if (!(await smazatUzavirku(identifikatorAktualni))) return chybaJson("Uzavřený den už neexistuje.", 404);
  return NextResponse.json({ message: "Den je znovu dostupný." });
}

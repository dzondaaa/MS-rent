import { NextResponse } from "next/server";
import { ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { chybaJson, overitStejnyPuvod, precistJson, omezitPokusyUctu } from "@/lib/http";
import { smazatAdresuUzivatele, upravitAdresuUzivatele } from "@/lib/profile";
import { udajeAdresy } from "@/lib/validation";

export async function PUT(pozadavekAktualni: Request, context: { params: Promise<{ id: string }> }) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  if (!uzivatelAktualni || uzivatelAktualni.role !== "customer") return chybaJson("Nejdřív se přihlaste.", 401);
  if (!(await omezitPokusyUctu(uzivatelAktualni.id, "addresses", 20, 60 * 60 * 1000))) return chybaJson("Adresy měníš příliš často. Zkus to později.", 429);
  const { id: identifikatorAktualni } = await context.params;
  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeAdresy.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zkontrolujte jméno, adresu a telefon.");
  if (!(await upravitAdresuUzivatele(uzivatelAktualni.id, identifikatorAktualni, parsed.data))) return chybaJson("Adresa už neexistuje.", 404);
  return NextResponse.json({ message: "Adresa byla upravena." });
}

export async function DELETE(pozadavekAktualni: Request, context: { params: Promise<{ id: string }> }) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  if (!uzivatelAktualni || uzivatelAktualni.role !== "customer") return chybaJson("Nejdřív se přihlaste.", 401);
  if (!(await omezitPokusyUctu(uzivatelAktualni.id, "addresses", 20, 60 * 60 * 1000))) return chybaJson("Adresy měníš příliš často. Zkus to později.", 429);
  const { id: identifikatorAktualni } = await context.params;
  if (!(await smazatAdresuUzivatele(uzivatelAktualni.id, identifikatorAktualni))) return chybaJson("Adresa už neexistuje.", 404);
  return NextResponse.json({ message: "Adresa byla smazána." });
}

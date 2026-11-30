import { NextResponse } from "next/server";
import { ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { chybaJson, overitStejnyPuvod, precistJson, omezitPokusyUctu } from "@/lib/http";
import { pridatAdresuUzivatele } from "@/lib/profile";
import { udajeAdresy } from "@/lib/validation";

export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  if (!uzivatelAktualni || uzivatelAktualni.role !== "customer") return chybaJson("Nejdřív se přihlaste.", 401);
  if (!(await omezitPokusyUctu(uzivatelAktualni.id, "addresses", 20, 60 * 60 * 1000))) return chybaJson("Adresy měníš příliš často. Zkus to později.", 429);
  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeAdresy.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zkontrolujte označení a adresu.");
  const { label: stitAktualni, street, city, postalCode: psc, isDefault: jeVychozi } = parsed.data;
  const created = await pridatAdresuUzivatele({
    userId: uzivatelAktualni.id,
    label: stitAktualni,
    street,
    city,
    postalCode: psc,
    isDefault: jeVychozi
  });
  if (!created) return chybaJson("Můžete uložit nejvýše 10 adres.", 409);
  return NextResponse.json({ message: "Adresa byla uložena." }, { status: 201 });
}

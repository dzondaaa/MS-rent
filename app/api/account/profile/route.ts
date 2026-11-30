import { NextResponse } from "next/server";
import { ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { chybaJson, overitStejnyPuvod, precistJson, omezitPokusyUctu } from "@/lib/http";
import { spustitDotaz } from "@/lib/db";
import { udajeProfilu } from "@/lib/validation";

export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  if (!uzivatelAktualni || uzivatelAktualni.role !== "customer") return chybaJson("Nejdřív se přihlaste.", 401);
  if (!(await omezitPokusyUctu(uzivatelAktualni.id, "profile", 20, 60 * 60 * 1000))) return chybaJson("Změny ukládáš příliš často. Zkus to později.", 429);
  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeProfilu.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zkontrolujte jméno a telefon.");
  const { firstName: krestniJmeno, lastName: prijmeni, phone: telefonAktualni } = parsed.data;
  await spustitDotaz("UPDATE users SET first_name = ?, last_name = ?, name = ?, phone = ? WHERE id = ?",
    [krestniJmeno, prijmeni, krestniJmeno + " " + prijmeni, telefonAktualni, uzivatelAktualni.id]);
  return NextResponse.json({ message: "Kontaktní údaje byly uloženy." });
}

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { spustitDotaz } from "@/lib/db";
import { odeslatOverovaciEmail } from "@/lib/email-verification";
import { klicKlienta, chybaJson, omezitPokusy, overitStejnyPuvod, precistJson } from "@/lib/http";
import { zahashovatHeslo, vytvoritToken, sjednotitEmail } from "@/lib/security";
import { udajeRegistrace } from "@/lib/validation";

export const runtime = "nodejs";

// Implementováno Codexem: ověří údaje, zahashuje heslo a vyžaduje potvrzení e-mailu.
export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  if (!(await omezitPokusy("register:" + klicKlienta(pozadavekAktualni), 6, 60 * 60 * 1000))) {
    return chybaJson("Zkuste registraci znovu později.", 429);
  }

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeRegistrace.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zkontrolujte jméno, e-mail, telefon a heslo.");

  const { firstName: krestniJmeno, lastName: prijmeni, phone: telefonAktualni, password: hesloAktualni, notifyNewOffers: upozorneniAktualni } = parsed.data;
  const jmenoAktualni = krestniJmeno + " " + prijmeni;
  const emailAktualni = sjednotitEmail(parsed.data.email);
  if (emailAktualni === sjednotitEmail(process.env.MS_RENT_ADMIN_EMAIL || "")) {
    return chybaJson("Tuto adresu nelze zaregistrovat jako zákaznický účet.", 409);
  }

  const identifikatorAktualni = randomUUID();
  try {
    await spustitDotaz(
      "INSERT INTO users (id, name, first_name, last_name, email, phone, password_hash, notify_new_offers, notify_new_offers_at, unsubscribe_token) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [identifikatorAktualni, jmenoAktualni, krestniJmeno, prijmeni, emailAktualni, telefonAktualni, await zahashovatHeslo(hesloAktualni), Number(upozorneniAktualni), upozorneniAktualni ? new Date() : null, vytvoritToken()]
    );
  } catch {
    return chybaJson("Účet s tímto e-mailem už existuje.", 409);
  }

  const sent = await odeslatOverovaciEmail(identifikatorAktualni, emailAktualni);
  return NextResponse.json({
    message: sent
      ? "Účet je založený. Pro přihlášení potvrďte e-mail odkazem, který jsme vám poslali."
      : "Účet je založený, ale potvrzovací e-mail se nepodařilo odeslat. Zkontrolujte nastavení e-mailu nebo zkuste odeslání znovu.",
    emailSent: sent
  }, { status: 201 });
}

import { NextResponse } from "next/server";
import { ziskatPrihlasenehoUzivatele } from "@/lib/auth";
import { nacistRadek } from "@/lib/db";
import { odeslatOverovaciEmail } from "@/lib/email-verification";
import { klicKlienta, chybaJson, omezitPokusy, overitStejnyPuvod, precistJson } from "@/lib/http";
import { sjednotitEmail, overitHeslo } from "@/lib/security";
import { udajeZmenyEmailu } from "@/lib/validation";

export const runtime = "nodejs";

// Implementováno Codexem: změní e-mail až po potvrzení nové adresy.
export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  const uzivatelAktualni = await ziskatPrihlasenehoUzivatele();
  if (!uzivatelAktualni || uzivatelAktualni.role !== "customer") return chybaJson("Nejdřív se přihlaste.", 401);
  if (!(await omezitPokusy("change-email:" + uzivatelAktualni.id + ":" + klicKlienta(pozadavekAktualni), 4, 60 * 60 * 1000))) {
    return chybaJson("Změnu e-mailu zkuste znovu později.", 429);
  }

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = udajeZmenyEmailu.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zkontrolujte novou e-mailovou adresu a heslo.");
  const emailAktualni = sjednotitEmail(parsed.data.email);
  if (emailAktualni === uzivatelAktualni.email.toLowerCase()) return chybaJson("Tuto adresu už máte u účtu nastavenou.");

  const radekAktualni = await nacistRadek<{ passwordHash: string }>(
    "SELECT password_hash AS passwordHash FROM users WHERE id = ? AND deleted_at IS NULL", [uzivatelAktualni.id]
  );
  if (!radekAktualni || !(await overitHeslo(parsed.data.password, radekAktualni.passwordHash))) {
    return chybaJson("Heslo nesouhlasí.", 401);
  }
  const existing = await nacistRadek<{ id: string }>("SELECT id FROM users WHERE email = ? AND deleted_at IS NULL", [emailAktualni]);
  if (existing) return chybaJson("Tento e-mail už používá jiný účet.", 409);
  const sent = await odeslatOverovaciEmail(uzivatelAktualni.id, emailAktualni, true);
  if (!sent) return chybaJson("Potvrzovací e-mail se nepodařilo odeslat. Zkontrolujte nastavení pošty.", 503);
  return NextResponse.json({ message: "Na novou adresu jsme poslali potvrzovací odkaz. Změna se dokončí po jeho otevření." });
}

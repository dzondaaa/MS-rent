import { NextResponse } from "next/server";
import { nacistRadek } from "@/lib/db";
import { odeslatOverovaciEmail } from "@/lib/email-verification";
import { klicKlienta, chybaJson, omezitPokusy, otiskLimitu, overitStejnyPuvod, precistJson } from "@/lib/http";
import { sjednotitEmail } from "@/lib/security";
import { zadostONoveHeslo } from "@/lib/validation";

export const runtime = "nodejs";

const obecnaZprava = "Pokud je účet potřeba ověřit, poslali jsme nový potvrzovací odkaz.";

// Implementováno Codexem: posílá nový potvrzovací odkaz bez prozrazení existence účtu.
export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  if (!(await omezitPokusy("verify-email-ip:" + klicKlienta(pozadavekAktualni), 6, 60 * 60 * 1000))) {
    return chybaJson("Zkuste to prosím znovu později.", 429);
  }

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = zadostONoveHeslo.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zadejte platný e-mail.");
  const emailAktualni = sjednotitEmail(parsed.data.email);
  if (!(await omezitPokusy("verify-email:" + otiskLimitu(emailAktualni), 3, 60 * 60 * 1000))) {
    return NextResponse.json({ message: obecnaZprava });
  }

  const uzivatelAktualni = await nacistRadek<{ id: string; email: string }>(
    "SELECT id, email FROM users WHERE email = ? AND email_verified_at IS NULL AND deleted_at IS NULL", [emailAktualni]
  );
  if (uzivatelAktualni) await odeslatOverovaciEmail(uzivatelAktualni.id, uzivatelAktualni.email);
  return NextResponse.json({ message: obecnaZprava });
}

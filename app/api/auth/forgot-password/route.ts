import { NextResponse } from "next/server";
import { spustitDotaz, nacistRadek } from "@/lib/db";
import { klicKlienta, chybaJson, omezitPokusy, otiskLimitu, overitStejnyPuvod, precistJson } from "@/lib/http";
import { jeEmailNastaven, poslatEmail } from "@/lib/mailer";
import { vytvoritToken, sjednotitEmail, vytvoritOtiskTokenu } from "@/lib/security";
import { firemniNastaveni } from "@/lib/site";
import { zadostONoveHeslo } from "@/lib/validation";

export const runtime = "nodejs";

const obecnaZprava = "Pokud účet s tímto e-mailem existuje, pošleme na něj odkaz pro nastavení nového hesla.";

// Implementováno Codexem: vytváří jednorázový reset odkaz a do databáze ukládá jen jeho hash.
export async function POST(pozadavekAktualni: Request) {
  if (!overitStejnyPuvod(pozadavekAktualni)) return chybaJson("Požadavek se nepodařilo ověřit.", 403);
  if (!(await omezitPokusy("forgot-ip:" + klicKlienta(pozadavekAktualni), 6, 60 * 60 * 1000))) {
    return chybaJson("Zkuste to prosím znovu později.", 429);
  }

  const teloPozadavku = await precistJson(pozadavekAktualni);
  const parsed = zadostONoveHeslo.safeParse(teloPozadavku);
  if (!parsed.success) return chybaJson("Zadejte platný e-mail.");
  const emailAktualni = sjednotitEmail(parsed.data.email);
  if (!(await omezitPokusy("forgot-email:" + otiskLimitu(emailAktualni), 3, 60 * 60 * 1000))) {
    return NextResponse.json({ message: obecnaZprava });
  }
  if (!jeEmailNastaven()) return chybaJson("Odesílání e-mailů není nastavené. Obraťte se na správce webu.", 503);

  const uzivatelAktualni = await nacistRadek<{ id: string; email: string }>(
    "SELECT id, email FROM users WHERE email = ? AND email_verified_at IS NOT NULL AND deleted_at IS NULL", [emailAktualni]
  );
  if (!uzivatelAktualni) return NextResponse.json({ message: obecnaZprava });

  const tokenAktualni = vytvoritToken();
  const otiskTokenu = vytvoritOtiskTokenu(tokenAktualni);
  const platnostDo = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  await spustitDotaz("DELETE FROM password_reset_tokens WHERE user_id = ?", [uzivatelAktualni.id]);
  await spustitDotaz("INSERT INTO password_reset_tokens (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
    [otiskTokenu, uzivatelAktualni.id, platnostDo]);

  const adresaObnoveni = new URL("/obnovit-heslo", process.env.SITE_URL || firemniNastaveni.url);
  adresaObnoveni.searchParams.set("token", tokenAktualni);
  try {
    const sent = await poslatEmail({
      to: uzivatelAktualni.email,
      subject: "Nastavení nového hesla | MS-rent",
      text: [
        "Dostali jsme žádost o nastavení nového hesla k účtu MS-rent.",
        "",
        "Odkaz platí 30 minut a lze ho použít jen jednou:",
        adresaObnoveni.toString(),
        "",
        "Pokud jste o změnu nežádali, tento e-mail ignorujte."
      ].join("\n")
    });
    if (!sent) await spustitDotaz("DELETE FROM password_reset_tokens WHERE token_hash = ?", [otiskTokenu]);
  } catch {
    await spustitDotaz("DELETE FROM password_reset_tokens WHERE token_hash = ?", [otiskTokenu]);
  }

  return NextResponse.json({ message: obecnaZprava });
}
